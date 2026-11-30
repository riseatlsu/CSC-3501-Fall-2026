import { HostError, type Instruction, type Opcode, type Operand, type Program } from './isa.ts'

export class AssemblyError extends HostError {
  constructor(message: string, line = 0) {
    super(message, line)
    this.name = 'AssemblyError'
  }
}

const ALU_OPS = new Set<Opcode>(['add', 'sub', 'and', 'or', 'xor', 'mul', 'div', 'mod', 'shl', 'shr'])
const BRANCH_OPS = new Set<Opcode>(['beq', 'bne', 'blt', 'ble', 'bgt', 'bge', 'blo', 'bls', 'bhi', 'bhs'])
const MNEMONICS = new Set<Opcode>([
  'mov',
  'cmp',
  'ld',
  'ldb',
  'st',
  'stb',
  'lea',
  'jmp',
  'call',
  'ret',
  'push',
  'pop',
  'hlt',
  ...ALU_OPS,
  ...BRANCH_OPS,
])

const COUNT_WORDS = ['no', 'one', 'two', 'three']

function stripComment(line: string): string {
  let quoted = false
  for (let index = 0; index < line.length; index++) {
    const character = line[index]
    if (character === "'") quoted = !quoted
    if (character === ';' && !quoted) return line.slice(0, index)
  }
  return line
}

function splitOperands(text: string): string[] {
  const parts: string[] = []
  let current = ''
  let depth = 0
  let quoted = false

  for (const character of text) {
    if (character === "'") quoted = !quoted
    else if (!quoted && character === '[') depth++
    else if (!quoted && character === ']') depth--

    if (!quoted && depth === 0 && character === ',') {
      if (current.trim()) parts.push(current.trim())
      current = ''
    } else {
      current += character
    }
  }

  if (current.trim()) parts.push(current.trim())
  return parts
}

function parseInteger(text: string, line: number): number {
  let raw = text.trim()
  if (raw.startsWith('#')) raw = raw.slice(1).trim()

  const negative = raw.startsWith('-')
  const body = negative ? raw.slice(1) : raw

  let value: number | undefined
  if (/^\d+$/.test(body)) value = Number(body)
  else if (/^0x[0-9a-f]+$/i.test(body)) value = Number.parseInt(body.slice(2), 16)
  else if (/^'.'$/s.test(body)) value = body.charCodeAt(1)

  if (value === undefined || !Number.isFinite(value)) {
    throw new AssemblyError(`"${text}" is not a number, register or memory operand.`, line)
  }
  return negative ? -value : value
}

function parseImmediate(text: string, line: number): number {
  const value = parseInteger(text, line)
  if (value < -2147483648 || value > 0xffffffff) {
    throw new AssemblyError(`Value ${text} does not fit in 32 bits.`, line)
  }
  return value >>> 0
}

function parseMemory(token: string, line: number): Operand {
  if (!token.endsWith(']')) {
    throw new AssemblyError(`Memory operand "${token}" is missing its closing bracket.`, line)
  }

  const inner = token.slice(1, -1).trim()
  if (!inner) throw new AssemblyError('Memory operand is empty.', line)

  const match = /^(r[0-7])\s*(?:([+-])\s*(.+))?$/i.exec(inner)
  if (!match) {
    throw new AssemblyError(`Memory operand "${token}" must look like [r1 + 4].`, line)
  }

  const base = Number(match[1].slice(1))
  if (match[3] === undefined) return { kind: 'mem', base, offset: 0 }

  if (/^r\d+$/i.test(match[3].trim())) {
    throw new AssemblyError(`Memory operand "${token}" must look like [r1 + 4].`, line)
  }

  const magnitude = parseInteger(match[3], line)
  if (magnitude < 0) {
    throw new AssemblyError(`Memory operand "${token}" must add or subtract a positive offset.`, line)
  }

  return { kind: 'mem', base, offset: match[2] === '-' ? -magnitude : magnitude }
}

function parseOperand(text: string, line: number): Operand {
  const token = text.trim()
  if (!token) throw new AssemblyError('Missing operand.', line)
  if (token.startsWith('[')) return parseMemory(token, line)

  const register = /^r([0-7])$/i.exec(token)
  if (register) return { kind: 'reg', index: Number(register[1]) }
  if (/^r\d+$/i.test(token)) {
    throw new AssemblyError(`There is no register ${token}. The ship computer has r0..r7.`, line)
  }

  return { kind: 'imm', value: parseImmediate(token, line) }
}

function expectOperands(op: Opcode, operands: Operand[], count: number, line: number): void {
  if (operands.length === count) return
  throw new AssemblyError(
    `${op.toUpperCase()} takes ${COUNT_WORDS[count]} operand${count === 1 ? '' : 's'}.`,
    line,
  )
}

function expectRegister(op: Opcode, operand: Operand, role: string, line: number): void {
  if (operand.kind !== 'reg') {
    throw new AssemblyError(`The ${role} of ${op.toUpperCase()} must be a register.`, line)
  }
}

function expectMemory(op: Opcode, operand: Operand, role: string, line: number): void {
  if (operand.kind !== 'mem') {
    throw new AssemblyError(`The ${role} of ${op.toUpperCase()} must be a memory operand like [r1 + 4].`, line)
  }
}

function expectValue(op: Opcode, operand: Operand, role: string, line: number): void {
  if (operand.kind === 'mem') {
    throw new AssemblyError(`The ${role} of ${op.toUpperCase()} must be a register or an immediate.`, line)
  }
}

function validate(op: Opcode, operands: Operand[], line: number): void {
  if (op === 'mov') {
    expectOperands(op, operands, 2, line)
    expectRegister(op, operands[0], 'destination', line)
    expectValue(op, operands[1], 'source', line)
    return
  }

  if (op === 'cmp') {
    expectOperands(op, operands, 2, line)
    expectRegister(op, operands[0], 'first operand', line)
    expectValue(op, operands[1], 'second operand', line)
    return
  }

  if (ALU_OPS.has(op)) {
    expectOperands(op, operands, 3, line)
    expectRegister(op, operands[0], 'destination', line)
    expectValue(op, operands[1], 'left source', line)
    expectValue(op, operands[2], 'right source', line)
    return
  }

  if (op === 'ld' || op === 'ldb') {
    expectOperands(op, operands, 2, line)
    expectRegister(op, operands[0], 'destination', line)
    expectMemory(op, operands[1], 'source', line)
    return
  }

  if (op === 'st' || op === 'stb') {
    expectOperands(op, operands, 2, line)
    expectMemory(op, operands[0], 'destination', line)
    expectRegister(op, operands[1], 'source', line)
    return
  }

  if (op === 'lea') {
    expectOperands(op, operands, 2, line)
    expectRegister(op, operands[0], 'destination', line)
    expectMemory(op, operands[1], 'source', line)
    return
  }

  if (op === 'push' || op === 'pop') {
    expectOperands(op, operands, 1, line)
    expectRegister(op, operands[0], 'operand', line)
  }
}

export function assemble(source: string): Program {
  const instructions: Instruction[] = []
  const labels: Record<string, number> = {}

  source.split(/\r?\n/).forEach((rawLine, index) => {
    const line = index + 1
    let text = stripComment(rawLine).trim()
    if (!text) return

    const labelMatch = text.match(/^([A-Za-z_.][A-Za-z0-9_.]*):\s*(.*)$/)
    if (labelMatch) {
      const name = labelMatch[1].toLowerCase()
      if (labels[name] !== undefined) {
        throw new AssemblyError(`Label "${labelMatch[1]}" is already defined.`, line)
      }
      labels[name] = instructions.length
      text = labelMatch[2].trim()
      if (!text) return
    }

    const [head, ...restWords] = text.split(/\s+/)
    const op = head.toLowerCase()

    if (!MNEMONICS.has(op as Opcode)) {
      throw new AssemblyError(`Unknown instruction "${head}".`, line)
    }

    const argumentText = restWords.join(' ').trim()

    if (op === 'jmp' || op === 'call' || BRANCH_OPS.has(op as Opcode)) {
      if (!argumentText || argumentText.includes(',')) {
        throw new AssemblyError(`${op.toUpperCase()} needs a single label.`, line)
      }
      instructions.push({
        op: op as Opcode,
        operands: [],
        line,
        target: argumentText.toLowerCase(),
      })
      return
    }

    if (op === 'hlt' || op === 'ret') {
      if (argumentText) throw new AssemblyError(`${op.toUpperCase()} takes no operands.`, line)
      instructions.push({ op: op as Opcode, operands: [], line })
      return
    }

    const operands = argumentText
      ? splitOperands(argumentText).map((operand) => parseOperand(operand, line))
      : []

    validate(op as Opcode, operands, line)
    instructions.push({ op: op as Opcode, operands, line })
  })

  for (const instruction of instructions) {
    if (instruction.target !== undefined && labels[instruction.target] === undefined) {
      throw new AssemblyError(`Unknown label "${instruction.target}".`, instruction.line)
    }
  }

  return { instructions, labels }
}


export const REGISTER_COUNT = 8
export const REGISTER_NAMES = ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'] as const
export type RegisterName = (typeof REGISTER_NAMES)[number]

export const MEMORY_BYTES = 0x10000

export const STACK_TOP = 0xe000

export const DEFAULT_STEP_LIMIT = 100_000

export const WINDOW_BASE = 0xe000
export const WINDOW_WORDS = 0x100
export const WINDOW_LAST = WINDOW_BASE + WINDOW_WORDS - 1

export const WINDOW_WRITABLE_FIRST = 0x20
export const WINDOW_WRITABLE_LAST = 0x9f

export const WORD_MASK = 0xffff
export const DWORD_MASK = 0xffffffff

export const RAM_ACCESS_CYCLES = 2
export const WINDOW_ACCESS_CYCLES = 6

export type AluOpcode = 'add' | 'sub' | 'and' | 'or' | 'xor' | 'mul' | 'div' | 'mod' | 'shl' | 'shr'
export type BranchOpcode = 'beq' | 'bne' | 'blt' | 'ble' | 'bgt' | 'bge' | 'blo' | 'bls' | 'bhi' | 'bhs'

export type Opcode =
  | 'mov'
  | 'cmp'
  | AluOpcode
  | 'ld'
  | 'ldb'
  | 'st'
  | 'stb'
  | 'lea'
  | 'jmp'
  | BranchOpcode
  | 'call'
  | 'ret'
  | 'push'
  | 'pop'
  | 'hlt'

export type Operand =
  | { kind: 'reg'; index: number }
  | { kind: 'imm'; value: number }
  | { kind: 'mem'; base: number; offset: number }

export interface Instruction {
  op: Opcode
  operands: Operand[]
  line: number
  target?: string
}

export interface Program {
  instructions: Instruction[]
  labels: Record<string, number>
}

export interface Flags {
  zero: boolean
  sign: boolean
  carry: boolean
  overflow: boolean
}

export class HostError extends Error {
  line: number

  constructor(message: string, line = 0) {
    super(line > 0 ? `Line ${line}: ${message}` : message)
    this.name = 'HostError'
    this.line = line
  }
}

export const isWindowAddress = (address: number): boolean =>
  address >= WINDOW_BASE && address <= WINDOW_LAST

export const windowIndex = (address: number): number => address - WINDOW_BASE

export const hex = (value: number, width = 2): string =>
  value.toString(16).toUpperCase().padStart(width, '0')

const MEMORY_OPS = new Set<Opcode>(['ld', 'ldb', 'st', 'stb', 'push', 'pop'])
const SLOW_OPS: Partial<Record<Opcode, number>> = { mul: 3, div: 12, mod: 12 }

export const cycleCost = (op: Opcode): number => (MEMORY_OPS.has(op) ? 0 : (SLOW_OPS[op] ?? 1))

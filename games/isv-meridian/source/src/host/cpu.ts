import {
  DEFAULT_STEP_LIMIT,
  HostError,
  REGISTER_COUNT,
  STACK_TOP,
  cycleCost,
  type Flags,
  type Instruction,
  type Operand,
  type Program,
} from './isa.ts'
import { HostBus } from './bus.ts'

export interface HostState {
  regs: number[]
  flags: Flags
  sp: number
  pc: number
  steps: number
  halted: boolean
  cycles: number
}

export interface HostOptions {
  controller?: Uint16Array
  stepLimit?: number
}

function flagsFor(result: number, carry: boolean, overflow: boolean): Flags {
  return {
    zero: (result >>> 0) === 0,
    sign: (result & 0x80000000) !== 0,
    carry,
    overflow,
  }
}

function addFlags(left: number, right: number, result: number): Flags {
  return flagsFor(
    result,
    left + right > 0xffffffff,
    ((left ^ result) & (right ^ result) & 0x80000000) !== 0,
  )
}

function subtractFlags(left: number, right: number, result: number): Flags {
  return flagsFor(
    result,
    left < right,
    ((left ^ right) & (left ^ result) & 0x80000000) !== 0,
  )
}

function branchTaken(op: Instruction['op'], flags: Flags): boolean {
  switch (op) {
    case 'beq':
      return flags.zero
    case 'bne':
      return !flags.zero
    case 'blt':
      return flags.sign !== flags.overflow
    case 'ble':
      return flags.zero || flags.sign !== flags.overflow
    case 'bgt':
      return !flags.zero && flags.sign === flags.overflow
    case 'bge':
      return flags.sign === flags.overflow
    case 'blo':
      return flags.carry
    case 'bls':
      return flags.carry || flags.zero
    case 'bhi':
      return !flags.carry && !flags.zero
    case 'bhs':
      return !flags.carry
    default:
      return false
  }
}

export class HostMachine {
  readonly bus: HostBus
  readonly regs: number[]
  flags: Flags = { zero: false, sign: false, carry: false, overflow: false }
  sp = STACK_TOP
  pc = 0
  steps = 0
  halted = false

  private readonly program: Program
  private readonly stepLimit: number
  private executionCycles = 0

  constructor(program: Program, options: HostOptions = {}) {
    this.program = program
    this.bus = new HostBus(options.controller)
    this.stepLimit = options.stepLimit ?? DEFAULT_STEP_LIMIT
    this.regs = Array.from({ length: REGISTER_COUNT }, () => 0)
  }

  get cycles(): number {
    return this.executionCycles + this.bus.cycles
  }

  step(): void {
    if (this.halted) throw new HostError('The ship computer has halted.')

    if (this.pc < 0 || this.pc >= this.program.instructions.length) {
      this.halted = true
      return
    }

    const instruction = this.program.instructions[this.pc]
    this.pc += 1
    this.steps += 1
    this.executionCycles += cycleCost(instruction.op)
    this.execute(instruction)
  }

  run(options: { stepLimit?: number } = {}): HostState {
    const limit = options.stepLimit ?? this.stepLimit

    while (!this.halted) {
      if (this.pc >= this.program.instructions.length) {
        this.halted = true
        break
      }
      if (this.steps >= limit) {
        throw new HostError(`Program ran past ${limit} instructions without halting.`)
      }
      this.step()
    }

    return this.state()
  }

  state(): HostState {
    return {
      regs: [...this.regs],
      flags: { ...this.flags },
      sp: this.sp,
      pc: this.pc,
      steps: this.steps,
      halted: this.halted,
      cycles: this.cycles,
    }
  }

  private execute(instruction: Instruction): void {
    const { op, operands } = instruction

    switch (op) {
      case 'mov':
        this.setRegister(operands[0], this.readValue(operands[1]))
        return

      case 'cmp': {
        const left = this.readValue(operands[0])
        const right = this.readValue(operands[1])
        this.flags = subtractFlags(left, right, (left - right) >>> 0)
        return
      }

      case 'add': {
        const left = this.readValue(operands[1])
        const right = this.readValue(operands[2])
        const result = (left + right) >>> 0
        this.setRegister(operands[0], result)
        this.flags = addFlags(left, right, result)
        return
      }

      case 'sub': {
        const left = this.readValue(operands[1])
        const right = this.readValue(operands[2])
        const result = (left - right) >>> 0
        this.setRegister(operands[0], result)
        this.flags = subtractFlags(left, right, result)
        return
      }

      case 'and': {
        const result = this.readValue(operands[1]) & this.readValue(operands[2])
        this.setRegister(operands[0], result)
        this.flags = flagsFor(result, false, false)
        return
      }

      case 'or': {
        const result = this.readValue(operands[1]) | this.readValue(operands[2])
        this.setRegister(operands[0], result)
        this.flags = flagsFor(result, false, false)
        return
      }

      case 'xor': {
        const result = this.readValue(operands[1]) ^ this.readValue(operands[2])
        this.setRegister(operands[0], result)
        this.flags = flagsFor(result, false, false)
        return
      }

      case 'mul': {
        const result = Math.imul(this.readValue(operands[1]), this.readValue(operands[2]))
        this.setRegister(operands[0], result)
        this.flags = flagsFor(result, false, false)
        return
      }

      case 'div': {
        const left = this.readValue(operands[1]) | 0
        const right = this.readValue(operands[2]) | 0
        if (right === 0) throw new HostError('Division by zero.', instruction.line)
        const result = Math.trunc(left / right)
        this.setRegister(operands[0], result)
        this.flags = flagsFor(result, false, false)
        return
      }

      case 'mod': {
        const left = this.readValue(operands[1]) | 0
        const right = this.readValue(operands[2]) | 0
        if (right === 0) throw new HostError('Division by zero.', instruction.line)
        const result = left % right
        this.setRegister(operands[0], result)
        this.flags = flagsFor(result, false, false)
        return
      }

      case 'shl': {
        const result = this.readValue(operands[1]) << (this.readValue(operands[2]) & 31)
        this.setRegister(operands[0], result)
        this.flags = flagsFor(result, false, false)
        return
      }

      case 'shr': {
        const result = this.readValue(operands[1]) >>> (this.readValue(operands[2]) & 31)
        this.setRegister(operands[0], result)
        this.flags = flagsFor(result, false, false)
        return
      }

      case 'ld':
        this.setRegister(operands[0], this.bus.read32(this.memoryAddress(operands[1])))
        return

      case 'ldb':
        this.setRegister(operands[0], this.bus.read8(this.memoryAddress(operands[1])))
        return

      case 'st':
        this.bus.write32(this.memoryAddress(operands[0]), this.readValue(operands[1]))
        return

      case 'stb':
        this.bus.write8(this.memoryAddress(operands[0]), this.readValue(operands[1]))
        return

      case 'lea':
        this.setRegister(operands[0], this.memoryAddress(operands[1]))
        return

      case 'push':
        this.sp = (this.sp - 4) >>> 0
        this.bus.write32(this.sp, this.readValue(operands[0]))
        return

      case 'pop': {
        const value = this.bus.read32(this.sp)
        this.sp = (this.sp + 4) >>> 0
        this.setRegister(operands[0], value)
        return
      }

      case 'call':
        this.sp = (this.sp - 4) >>> 0
        this.bus.write32(this.sp, this.pc)
        this.jump(instruction)
        return

      case 'ret':
        this.pc = this.bus.read32(this.sp)
        this.sp = (this.sp + 4) >>> 0
        return

      case 'hlt':
        this.halted = true
        return

      case 'jmp':
      case 'beq':
      case 'bne':
      case 'blt':
      case 'ble':
      case 'bgt':
      case 'bge':
      case 'blo':
      case 'bls':
      case 'bhi':
      case 'bhs':
        if (op === 'jmp' || branchTaken(op, this.flags)) this.jump(instruction)
        return
    }
  }

  private jump(instruction: Instruction): void {
    const target = instruction.target
    if (target === undefined) throw new HostError('Branch is missing its target.', instruction.line)
    const address = this.program.labels[target]
    if (address === undefined) throw new HostError(`Unknown label "${target}".`, instruction.line)
    this.pc = address
  }

  private readValue(operand: Operand): number {
    if (operand.kind === 'reg') return this.regs[operand.index]
    if (operand.kind === 'imm') return operand.value
    throw new HostError('The assembler produced a memory operand where a value was expected.')
  }

  private setRegister(operand: Operand, value: number): void {
    if (operand.kind !== 'reg') {
      throw new HostError('The assembler produced a non-register destination.')
    }
    this.regs[operand.index] = value >>> 0
  }

  private memoryAddress(operand: Operand): number {
    if (operand.kind !== 'mem') {
      throw new HostError('The assembler produced a non-memory operand.')
    }
    return (this.regs[operand.base] + operand.offset) >>> 0
  }
}

export function createHost(program: Program, options: HostOptions = {}): HostMachine {
  return new HostMachine(program, options)
}

export function run(program: Program, options: HostOptions = {}): HostState {
  return new HostMachine(program, options).run()
}

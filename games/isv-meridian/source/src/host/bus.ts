import {
  HostError,
  MEMORY_BYTES,
  RAM_ACCESS_CYCLES,
  WINDOW_ACCESS_CYCLES,
  WINDOW_BASE,
  WINDOW_WORDS,
  WINDOW_WRITABLE_FIRST,
  WINDOW_WRITABLE_LAST,
  WORD_MASK,
  hex,
  isWindowAddress,
  windowIndex,
} from './isa.ts'

export const TRACE_LIMIT = 200

export interface BusTraceEntry {
  direction: 'read' | 'write'
  address: number
  index: number
  value: number
  cycles: number
}

export class HostBus {
  readonly ram = new Uint8Array(MEMORY_BYTES)
  readonly controller: Uint16Array
  readonly trace: BusTraceEntry[] = []
  cycles = 0

  constructor(controller?: Uint16Array) {
    this.controller = controller ?? new Uint16Array(WINDOW_WORDS)
    if (this.controller.length !== WINDOW_WORDS) {
      throw new HostError(
        `The controller needs exactly ${WINDOW_WORDS} words; got ${this.controller.length}.`,
      )
    }
  }

  read8(address: number): number {
    this.assertAddress(address)
    if (isWindowAddress(address)) {
      throw new HostError('The device window is word-addressed. Use ld or st.')
    }
    this.assertRamSpan(address, 1)
    this.cycles += RAM_ACCESS_CYCLES
    return this.ram[address]
  }

  read16(address: number): number {
    this.assertAddress(address)
    if (isWindowAddress(address)) {
      const value = this.controller[windowIndex(address)]
      this.cycles += WINDOW_ACCESS_CYCLES
      this.record('read', address, value)
      return value
    }

    this.assertRamSpan(address, 2)
    this.cycles += RAM_ACCESS_CYCLES
    return this.ram[address] | (this.ram[address + 1] << 8)
  }

  read32(address: number): number {
    this.assertAddress(address)
    if (isWindowAddress(address)) {
      const value = this.controller[windowIndex(address)]
      this.cycles += WINDOW_ACCESS_CYCLES
      this.record('read', address, value)
      return value
    }

    this.assertRamSpan(address, 4)
    this.cycles += RAM_ACCESS_CYCLES
    return (
      (this.ram[address] |
        (this.ram[address + 1] << 8) |
        (this.ram[address + 2] << 16) |
        (this.ram[address + 3] << 24)) >>>
      0
    )
  }

  write8(address: number, value: number): void {
    this.assertAddress(address)
    if (isWindowAddress(address)) {
      throw new HostError('The device window is word-addressed. Use ld or st.')
    }
    this.assertRamSpan(address, 1)
    this.cycles += RAM_ACCESS_CYCLES
    this.ram[address] = value & 0xff
  }

  write16(address: number, value: number): void {
    this.assertAddress(address)
    if (isWindowAddress(address)) {
      this.storeWord(address, value)
      return
    }

    this.assertRamSpan(address, 2)
    this.cycles += RAM_ACCESS_CYCLES
    this.ram[address] = value & 0xff
    this.ram[address + 1] = (value >>> 8) & 0xff
  }

  write32(address: number, value: number): void {
    this.assertAddress(address)
    if (isWindowAddress(address)) {
      this.storeWord(address, value)
      return
    }

    this.assertRamSpan(address, 4)
    this.cycles += RAM_ACCESS_CYCLES
    this.ram[address] = value & 0xff
    this.ram[address + 1] = (value >>> 8) & 0xff
    this.ram[address + 2] = (value >>> 16) & 0xff
    this.ram[address + 3] = (value >>> 24) & 0xff
  }

  private storeWord(address: number, value: number): void {
    const index = windowIndex(address)
    if (index < WINDOW_WRITABLE_FIRST || index > WINDOW_WRITABLE_LAST) {
      throw new HostError(
        `The ship computer may only write 0x${hex(WINDOW_WRITABLE_FIRST)}-0x${hex(WINDOW_WRITABLE_LAST)} of the device window; 0x${hex(index)} is read-only.`,
      )
    }

    const word = value & WORD_MASK
    this.controller[index] = word
    this.cycles += WINDOW_ACCESS_CYCLES
    this.record('write', address, word)
  }

  private record(direction: 'read' | 'write', address: number, value: number): void {
    this.trace.push({
      direction,
      address,
      index: windowIndex(address),
      value,
      cycles: this.cycles,
    })
    if (this.trace.length > TRACE_LIMIT) this.trace.shift()
  }

  private assertAddress(address: number): void {
    if (!Number.isInteger(address) || address < 0 || address > 0xffff) {
      throw new HostError(`Address ${address} is outside the ship computer's memory.`)
    }
  }

  private assertRamSpan(address: number, size: number): void {
    this.assertAddress(address)
    if (address >= WINDOW_BASE) {
      throw new HostError(`Address 0x${hex(address, 4)} is outside the device window.`)
    }
    if (address + size > WINDOW_BASE) {
      throw new HostError(`Access to 0x${hex(address, 4)} would cross into the device window.`)
    }
  }
}

import type { CircuitGoal } from '../game/behavior.ts'

export function multiLogicGoal(
  inputs: string[],
  rules: Record<string, (...values: boolean[]) => boolean>,
): CircuitGoal {
  const outputs = Object.keys(rules)
  const cases = Array.from({ length: 2 ** inputs.length }, (_, mask) => {
    const values = inputs.map((_, index) => {
      const position = inputs.length - index - 1
      return (mask & (1 << position)) !== 0
    })
    return {
      name: values.map((value) => (value ? '1' : '0')).join(''),
      inputs: Object.fromEntries(inputs.map((name, index) => [name, values[index]])),
      outputs: Object.fromEntries(outputs.map((name) => [name, rules[name](...values)])),
    }
  })

  return { inputs, outputs, cases }
}

export function logicGoal(
  inputs: string[],
  output: string,
  rule: (...values: boolean[]) => boolean,
): CircuitGoal {
  return multiLogicGoal(inputs, { [output]: rule })
}

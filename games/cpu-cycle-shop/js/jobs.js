export const TOPICS = [
  { key: "pointers", label: "Pointers / Memory Addressing", tier: "main" },
  { key: "twos", label: "Two's Complement / Signed Integers", tier: "main" },
  { key: "float", label: "IEEE 754 / Floating Point", tier: "main" },
  { key: "boolean", label: "Boolean Logic / Circuits", tier: "main" },
  { key: "branching", label: "Branching / Control Flow", tier: "main" },
  { key: "registers", label: "x86 Registers", tier: "main" },
  { key: "cycle", label: "Fetch-Decode-Execute Cycle", tier: "main" },
  { key: "clock", label: "Clock Speed / CPU Performance", tier: "main" },
  { key: "endian", label: "Endianness", tier: "overtime" },
  { key: "threads", label: "Multithreading / Race Conditions", tier: "overtime" },
  { key: "parallel", label: "GPU / Parallelism", tier: "overtime" },
  { key: "hierarchy", label: "Memory Hierarchy / Cache", tier: "overtime" },
  { key: "pipeline", label: "Pipelining / Hazards", tier: "overtime" },
  { key: "isa", label: "ISA / RISC vs CISC", tier: "overtime" }
];

const step = (name, short, prompt, choices, correct, explanation, hint = "") => ({
  name, short, prompt, choices, correct, explanation, hint
});

export const JOBS = [
  {
    id: "PTR-101", tier: "main", topic: "pointers", priority: "Normal", pay: 28,
    symptom: "My program reads the first score correctly, but after I move to the next item it starts pulling garbage values.",
    instruction: "Pointer arithmetic is landing on the wrong address.",
    description: "Trace how the pointer advances, correct the address calculation, and verify the next element.",
    stages: [
      step("Trace address", "Follow the pointer", "An int pointer starts at address 0x1000. On a 4-byte int system, where should p + 1 point?", ["0x1001", "0x1002", "0x1004"], 2, "Pointer arithmetic advances by the size of the pointed-to type, so an int pointer moves 4 bytes.", "Think in elements, not raw bytes."),
      step("Repair pointer", "Fix the offset", "The code manually adds 1 byte to reach the next int. What is the best repair?", ["Advance by sizeof(int) bytes or use p + 1", "Add 2 bytes instead", "Change the int to a char"], 0, "Using p + 1 lets C scale the address by sizeof(int), avoiding a misaligned element address."),
      step("Verify read", "Confirm the value", "After the fix, what should be verified?", ["That the pointer now lands on the next valid int element", "That the pointer never changes", "That every value becomes zero"], 0, "The repair is successful when the pointer advances to the next intended element and reads valid data.")
    ]
  },
  {
    id: "PTR-118", tier: "main", topic: "pointers", priority: "High", pay: 34,
    symptom: "A function says it changed my variable, but when it returns the original value is exactly the same.",
    instruction: "The function is changing a copy instead of the caller's value.",
    description: "Identify the missing address handoff, repair the parameter, and verify the caller changes.",
    stages: [
      step("Inspect call", "Check the argument", "Which call gives a function access to the original integer x?", ["repair(x)", "repair(&x)", "repair(*x)"], 1, "Passing &x sends the address of x so the function can modify the caller's variable."),
      step("Dereference", "Write through pointer", "Inside void repair(int *p), which statement changes the original value?", ["p = 10;", "&p = 10;", "*p = 10;"], 2, "Dereferencing p with *p writes to the memory location that p points to."),
      step("Verify caller", "Confirm persistence", "What proves the repair worked?", ["x has the new value after repair returns", "The pointer variable p has a new address", "The function uses no parameters"], 0, "A pointer-based update is successful when the caller's original variable reflects the change.")
    ]
  },
  {
    id: "INT-204", tier: "main", topic: "twos", priority: "High", pay: 32,
    symptom: "An 8-bit signed counter was at 127. I added one and it suddenly became -128.",
    instruction: "Signed overflow wrapped the two's-complement bit pattern.",
    description: "Interpret the sign bit, recognize the signed range, and choose a safe repair.",
    stages: [
      step("Read bits", "Interpret signed data", "In 8-bit two's complement, what value does 10000000 represent?", ["128", "-128", "-127"], 1, "For 8-bit two's complement, 10000000 is the minimum representable value: -128."),
      step("Check range", "Find the limit", "What is the valid range of an 8-bit signed two's-complement integer?", ["-128 to 127", "-127 to 128", "0 to 255"], 0, "An 8-bit signed value reserves the top bit for sign, giving a range from -128 through 127."),
      step("Repair storage", "Prevent overflow", "What is the safest fix if the counter must exceed 127?", ["Use a wider signed integer type", "Keep adding and ignore the wrap", "Flip the sign bit manually"], 0, "A wider type increases the representable range and avoids the 8-bit overflow.")
    ]
  },
  {
    id: "INT-221", tier: "main", topic: "twos", priority: "Normal", pay: 27,
    symptom: "The bits 11111110 are showing up as 254 in one place, but this field is supposed to be signed.",
    instruction: "The same bit pattern is being interpreted with the wrong signedness.",
    description: "Decode the bit pattern as two's complement and verify the signed interpretation.",
    stages: [
      step("Inspect sign", "Check the high bit", "For an 8-bit signed value, what does a leading 1 usually indicate?", ["A negative number", "A floating-point number", "An ASCII letter"], 0, "In two's complement, the most significant bit participates in the negative-value encoding."),
      step("Decode value", "Convert the bits", "What signed 8-bit value is 11111110?", ["254", "-2", "-126"], 1, "11111110 is -2 in 8-bit two's-complement representation."),
      step("Verify type", "Match interpretation", "What should the program check next?", ["That the field is read using a signed 8-bit type", "That every byte is treated as text", "That the value is multiplied by 2"], 0, "Using the intended signed type makes the bit pattern decode consistently as -2.")
    ]
  },
  {
    id: "FLT-305", tier: "main", topic: "float", priority: "Normal", pay: 30,
    symptom: "My code adds 0.1 and 0.2, but an exact comparison against 0.3 sometimes says they are different.",
    instruction: "Binary floating-point cannot represent every decimal fraction exactly.",
    description: "Recognize representation error, choose a tolerant comparison, and verify the result.",
    stages: [
      step("Inspect precision", "Spot approximation", "Why can 0.1 be slightly imprecise in binary floating point?", ["Its binary fraction repeats and must be rounded", "The CPU stores decimals as text", "0.1 is outside the float range"], 0, "Many decimal fractions repeat in base 2, so IEEE 754 stores a rounded approximation."),
      step("Repair compare", "Use tolerance", "Which comparison is best for values expected to be approximately equal?", ["a == b always", "abs(a - b) < epsilon", "a > b && a < b"], 1, "A small tolerance accounts for expected floating-point rounding error."),
      step("Verify result", "Check acceptable error", "What should verification focus on?", ["Whether the difference is within the application's tolerance", "Whether the values print with no decimal places", "Whether both values are integers"], 0, "Floating-point correctness is often about acceptable numerical error rather than exact bit-for-bit equality.")
    ]
  },
  {
    id: "FLT-319", tier: "main", topic: "float", priority: "High", pay: 36,
    symptom: "A very tiny change disappears when I add it to a much larger floating-point number.",
    instruction: "The smaller value is below the available precision at that magnitude.",
    description: "Identify precision loss, choose a safer numerical approach, and verify the scale.",
    stages: [
      step("Inspect scale", "Compare magnitudes", "What can happen when adding a tiny float to a much larger float?", ["The tiny change can be rounded away", "The large number always becomes zero", "The CPU switches to two's complement"], 0, "Floating-point has finite precision, so a tiny increment can fall below the spacing between representable values."),
      step("Repair math", "Protect precision", "Which change can help when precision matters?", ["Use a higher-precision type such as double", "Convert every value to a pointer", "Force all exponents to zero"], 0, "A higher-precision representation can preserve smaller differences over a wider range."),
      step("Verify scale", "Test edge cases", "What should the technician test after the change?", ["Values with very different magnitudes", "Only the number 1.0", "Only negative integers"], 0, "Testing large and small magnitudes confirms whether the precision issue is actually resolved.")
    ]
  },
  {
    id: "LOG-402", tier: "main", topic: "boolean", priority: "Normal", pay: 29,
    symptom: "An alarm should turn on when sensor A OR sensor B is active, but right now it only turns on when both are active.",
    instruction: "The circuit is using AND where the requirement calls for OR.",
    description: "Read the truth behavior, replace the incorrect gate, and verify all input combinations.",
    stages: [
      step("Read behavior", "Match truth table", "Which gate outputs 1 when either input is 1?", ["AND", "OR", "XOR only"], 1, "OR outputs 1 when A, B, or both inputs are 1."),
      step("Repair gate", "Swap the logic", "What repair matches the customer requirement?", ["Replace AND with OR", "Replace AND with NOT", "Add a second AND gate"], 0, "The requested behavior is directly described by an OR gate."),
      step("Verify table", "Test all inputs", "Which input set should also produce 1 after the repair?", ["A=1, B=0", "A=0, B=0", "Only A=1, B=1"], 0, "With OR logic, either single active input should trigger the output.")
    ]
  },
  {
    id: "LOG-417", tier: "main", topic: "boolean", priority: "High", pay: 35,
    symptom: "A status light should turn on only when two inputs are different, but it also turns on when both inputs are 1.",
    instruction: "The circuit needs XOR behavior instead of OR.",
    description: "Identify the truth-table mismatch, choose XOR, and verify the equal-input cases.",
    stages: [
      step("Inspect table", "Find the pattern", "Which gate outputs 1 only when its two inputs differ?", ["AND", "OR", "XOR"], 2, "XOR is true when exactly one of the two inputs is true."),
      step("Repair logic", "Choose the gate", "What should replace the current OR gate?", ["XOR", "AND", "NOR"], 0, "XOR matches the 'different inputs only' requirement."),
      step("Verify equal", "Test matching inputs", "After the repair, what should XOR output for A=1, B=1?", ["1", "0", "Undefined"], 1, "Equal inputs produce 0 with XOR.")
    ]
  },
  {
    id: "BR-508", tier: "main", topic: "branching", priority: "High", pay: 38,
    symptom: "The program compares two equal values, but instead of jumping to the success block it keeps falling through.",
    instruction: "The conditional branch is not matching the equality condition.",
    description: "Inspect the comparison flags, select the correct branch condition, and verify control flow.",
    stages: [
      step("Inspect flags", "Check comparison", "After CMP finds two values equal, which condition is expected?", ["Zero flag set", "Carry flag must always clear", "No flags change"], 0, "Equality after CMP is represented by the zero condition being true."),
      step("Repair branch", "Choose the jump", "Which x86-style branch matches equality?", ["JNE", "JE/JZ", "JMP only if negative"], 1, "JE or JZ branches when the comparison indicates equality."),
      step("Verify flow", "Follow the target", "What proves the repair worked?", ["Equal values transfer control to the success target", "Every comparison jumps", "The program counter never changes"], 0, "The correct branch should alter control flow only when the equality condition is satisfied.")
    ]
  },
  {
    id: "BR-526", tier: "main", topic: "branching", priority: "Normal", pay: 31,
    symptom: "A loop is supposed to stop when the counter reaches zero, but it keeps repeating forever.",
    instruction: "The loop's exit condition is inverted or testing the wrong branch.",
    description: "Trace the condition, repair the branch decision, and verify termination.",
    stages: [
      step("Trace loop", "Check the exit", "If the loop should stop when count == 0, what must be tested each iteration?", ["Whether count is zero", "Whether count is a pointer", "Whether count is floating point"], 0, "The control-flow decision must directly test the intended termination condition."),
      step("Repair condition", "Fix the branch", "Which structure matches 'repeat while count is not zero'?", ["Branch back while count != 0", "Branch back while count == 0", "Always branch back"], 0, "The loop continues only while the counter remains nonzero."),
      step("Verify stop", "Confirm termination", "What is the key test case?", ["A run where count eventually becomes 0 and exits", "A run with no counter update", "A run that branches unconditionally forever"], 0, "The repaired loop must demonstrate that reaching zero transfers control out of the loop.")
    ]
  },
  {
    id: "REG-603", tier: "main", topic: "registers", priority: "Normal", pay: 30,
    symptom: "The calculation is correct in one register, but the next instruction reads a different register and gets the wrong answer.",
    instruction: "The result is stored in the wrong x86 register for the next operation.",
    description: "Trace the source and destination registers, move the result correctly, and verify the handoff.",
    stages: [
      step("Trace registers", "Follow the value", "If the next instruction expects the result in RAX, what must be true?", ["The result must be placed in RAX before it is used", "The result can stay in any random register", "RAX must always contain zero"], 0, "Register-based code depends on values being in the exact registers expected by later instructions."),
      step("Repair move", "Fix destination", "The result is currently in RBX but the next step reads RAX. What repair is appropriate?", ["MOV RAX, RBX", "MOV RBX, RAX if RBX must stay unchanged", "JMP RBX"], 0, "Moving the value from RBX into RAX places it where the next instruction expects it."),
      step("Verify handoff", "Check the next use", "What should be checked immediately after the move?", ["That the next instruction reads the intended result from RAX", "That every register has the same value", "That memory is never accessed"], 0, "Verification should confirm the consumer instruction sees the correct register value.")
    ]
  },
  {
    id: "REG-619", tier: "main", topic: "registers", priority: "High", pay: 37,
    symptom: "The loop counter changes correctly, but the branch checks a different register so the loop behaves randomly.",
    instruction: "The update and the branch are using different registers.",
    description: "Identify the counter register, align the branch operand, and verify the loop.",
    stages: [
      step("Find counter", "Identify the owner", "If DEC RCX updates the loop counter, which register contains the new counter value?", ["RAX", "RCX", "RDX"], 1, "DEC RCX modifies RCX, so that is the register the branch logic should evaluate."),
      step("Repair check", "Use same register", "What is the cleanest repair if the branch currently compares RDX to zero?", ["Compare RCX to zero instead", "Increment RDX forever", "Move the stack pointer"], 0, "The branch should test the same register that the loop updates."),
      step("Verify loop", "Confirm consistency", "What should the technician verify?", ["Each decrement of RCX affects the branch decision", "The branch ignores RCX", "RCX never changes"], 0, "A correct loop uses a consistent counter register from update through branch decision.")
    ]
  },

  {
    id: "OT-701", tier: "overtime", topic: "endian", priority: "Overtime", pay: 48,
    symptom: "A four-byte value looks completely reversed when I inspect the raw memory on this machine.",
    instruction: "The bytes are being interpreted with the wrong endianness.",
    description: "Identify byte order, reconstruct the value, and verify the representation.",
    stages: [
      step("Inspect bytes", "Read memory order", "On a little-endian machine, which byte of 0x12345678 appears at the lowest address?", ["0x12", "0x34", "0x78"], 2, "Little-endian stores the least significant byte at the lowest memory address."),
      step("Rebuild value", "Apply byte order", "Memory shows 78 56 34 12 from low to high addresses. What 32-bit value is represented?", ["0x78563412", "0x12345678", "0x34127856"], 1, "Reading little-endian byte order reconstructs the value as 0x12345678."),
      step("Verify format", "Match both ends", "What must both systems agree on when exchanging raw multi-byte values?", ["Byte order or a defined conversion", "CPU clock speed", "Register count"], 0, "Consistent byte order or explicit conversion prevents reversed multi-byte values.")
    ]
  },
  {
    id: "OT-718", tier: "overtime", topic: "endian", priority: "Overtime", pay: 52,
    symptom: "Numbers sent over the network arrive with their bytes swapped on one machine.",
    instruction: "Host byte order is being sent without converting to the agreed network order.",
    description: "Identify the byte-order boundary, convert the value, and verify both endpoints.",
    stages: [
      step("Find boundary", "Locate conversion", "Where should byte-order conversion happen?", ["When serializing/deserializing the multi-byte value", "Only when printing text", "Inside the keyboard driver"], 0, "The conversion belongs where host data crosses into a defined external byte order."),
      step("Repair transfer", "Normalize order", "What is the goal of a host-to-network conversion?", ["Put multi-byte values into the agreed network byte order", "Compress every integer", "Turn all bytes into ASCII"], 0, "Normalization ensures different host architectures interpret the transmitted bytes consistently."),
      step("Verify endpoints", "Round-trip test", "What is the best verification?", ["Send a known multi-byte value and confirm both endpoints reconstruct it identically", "Check only one byte", "Ignore values larger than 255"], 0, "A known round-trip value exposes any remaining byte-order mismatch.")
    ]
  },
  {
    id: "OT-803", tier: "overtime", topic: "threads", priority: "Overtime", pay: 55,
    symptom: "Four threads increment the same counter, but the final total is sometimes smaller than expected.",
    instruction: "Concurrent read-modify-write operations are racing.",
    description: "Identify the critical section, protect the shared update, and verify repeatability.",
    stages: [
      step("Find race", "Locate shared state", "Which operation is unsafe when multiple threads perform it on the same counter without synchronization?", ["counter++", "Reading a constant string", "Creating separate local variables"], 0, "counter++ is a read-modify-write sequence that can lose updates when operations overlap."),
      step("Repair critical section", "Synchronize update", "Which repair can protect the shared increment?", ["Use a mutex/lock or an atomic increment", "Add more threads", "Make the counter a float"], 0, "Synchronization makes the shared update atomic with respect to competing threads."),
      step("Verify repeatability", "Stress the fix", "What should repeated test runs show?", ["The expected final count every time", "A different count every run", "Only one thread ever runs"], 0, "A properly synchronized update should produce a stable correct total.")
    ]
  },
  {
    id: "OT-821", tier: "overtime", topic: "threads", priority: "Overtime", pay: 60,
    symptom: "Two worker threads freeze forever: each one is waiting for a lock held by the other.",
    instruction: "The threads have entered a deadlock.",
    description: "Recognize circular lock waiting, choose a consistent lock order, and verify progress.",
    stages: [
      step("Diagnose wait", "Trace locks", "What pattern describes two threads each holding one lock while waiting for the other's lock?", ["Deadlock", "Cache hit", "Floating-point overflow"], 0, "Circular waiting on locks is a classic deadlock condition."),
      step("Repair order", "Break the cycle", "Which strategy helps prevent this deadlock?", ["Acquire shared locks in one consistent global order", "Randomize lock order every time", "Hold every lock forever"], 0, "Consistent lock ordering prevents the circular wait from forming."),
      step("Verify progress", "Run contention test", "What should a stress test confirm?", ["Both threads continue making progress without freezing", "Only one thread can ever start", "The locks are never released"], 0, "The repair is successful when contention no longer produces circular waiting.")
    ]
  },
  {
    id: "OT-906", tier: "overtime", topic: "parallel", priority: "Overtime", pay: 50,
    symptom: "I moved a tiny one-step task to the GPU and somehow made it slower instead of faster.",
    instruction: "Parallel overhead is larger than the useful work.",
    description: "Estimate parallel work, account for transfer/launch overhead, and choose the right processor.",
    stages: [
      step("Inspect workload", "Measure parallel work", "Which workload is most likely to benefit from a GPU?", ["Thousands of independent similar operations", "One tiny serial operation", "A single branch with no data"], 0, "GPUs excel when many similar operations can run in parallel."),
      step("Account overhead", "Include transfer cost", "Why can a tiny GPU job be slower?", ["Launch and data-transfer overhead can dominate", "GPUs cannot do arithmetic", "The CPU has no registers"], 0, "For small workloads, setup and transfer costs can exceed the time saved by parallel execution."),
      step("Choose device", "Match hardware", "What is the best repair for this tiny serial task?", ["Keep it on the CPU", "Force more GPU threads regardless of work", "Convert the task to floating point"], 0, "A CPU is often the better choice when the job is too small or too serial to amortize GPU overhead.")
    ]
  },
  {
    id: "OT-919", tier: "overtime", topic: "parallel", priority: "Overtime", pay: 58,
    symptom: "We split a calculation across many workers, but every step needs the result from the step before it.",
    instruction: "The workload has a strong serial dependency.",
    description: "Find the dependency chain, isolate parallel sections, and verify useful concurrency.",
    stages: [
      step("Trace dependency", "Find serial work", "If step B cannot start until step A finishes, what does that indicate?", ["A dependency that limits parallelism", "A cache hit", "A pointer alias is impossible"], 0, "Dependent steps cannot execute simultaneously without changing the algorithm."),
      step("Repair schedule", "Parallelize safe work", "What is the right strategy?", ["Parallelize only independent portions and keep dependent steps ordered", "Run dependent steps in random order", "Duplicate every result"], 0, "Correct parallelization respects data dependencies while exploiting independent work."),
      step("Verify speedup", "Measure real gain", "What should be measured after the change?", ["Whether independent work overlaps and total runtime improves", "Only the number of threads created", "Only CPU clock frequency"], 0, "Useful parallelism is demonstrated by correct overlapping work and a measurable runtime improvement.")
    ]
  },
  {
    id: "OT-1002", tier: "overtime", topic: "hierarchy", priority: "Overtime", pay: 53,
    symptom: "Walking through an array in order is fast, but jumping around randomly through the same data is much slower.",
    instruction: "The random access pattern has poor cache locality.",
    description: "Identify locality, choose a cache-friendly access pattern, and verify hit behavior.",
    stages: [
      step("Inspect locality", "Compare access patterns", "Why is sequential array access often faster?", ["Nearby data is likely to arrive in the same cache line", "RAM becomes faster when addresses increase", "Sequential code disables the cache"], 0, "Spatial locality lets one cache-line fetch serve multiple nearby accesses."),
      step("Repair pattern", "Improve locality", "Which change is most likely to help?", ["Process nearby elements together", "Randomize every index", "Flush the cache after each read"], 0, "Grouping nearby accesses improves the chance that needed data is already in cache."),
      step("Verify cache", "Measure behavior", "What result supports the diagnosis?", ["Fewer costly misses and faster repeated access", "More random jumps", "A lower source-code line count"], 0, "Improved cache behavior should reduce expensive misses and improve observed runtime.")
    ]
  },
  {
    id: "OT-1025", tier: "overtime", topic: "hierarchy", priority: "Overtime", pay: 57,
    symptom: "A program repeatedly scans a data set that is much larger than the cache and keeps stalling on memory.",
    instruction: "The working set is overflowing the useful cache capacity.",
    description: "Identify the working-set problem, improve blocking/locality, and verify memory stalls.",
    stages: [
      step("Inspect working set", "Compare size to cache", "What happens when the actively reused data is much larger than cache capacity?", ["Useful cache lines are evicted before reuse", "Every access becomes a guaranteed hit", "Registers move to disk"], 0, "A working set larger than cache capacity can cause frequent eviction and misses."),
      step("Repair access", "Use blocking", "Which technique can improve locality for large data sets?", ["Process the data in smaller cache-friendly blocks", "Access every element in random order", "Disable all reuse"], 0, "Blocking keeps a smaller working subset hot in cache long enough to be reused."),
      step("Verify stalls", "Measure improvement", "What should improve after effective blocking?", ["Cache hit behavior and memory-stall time", "The number of source comments", "The endianness of every integer"], 0, "Better locality should reduce memory stalls and improve cache effectiveness.")
    ]
  },

  // ===================== CPU CYCLE ADDITIONS (main pool) =====================

  // --- Fetch-Decode-Execute Cycle ---
  {
    id: "CYC-1101", tier: "main", topic: "cycle", priority: "Normal", pay: 30,
    symptom: "My homemade CPU runs the first instruction over and over and never moves on to the next one.",
    instruction: "The program counter is not advancing after each fetch.",
    description: "Find the register that tracks the next instruction, repair how it advances, and verify the fetch sequence.",
    stages: [
      step("Find tracker", "Locate the next address", "Which register holds the address of the next instruction to fetch?", ["Program counter (PC)", "Stack pointer (SP)", "Accumulator register"], 0, "The fetch step uses the program counter to know where the next instruction is in memory.", "It's the register that 'counts' its way through the program."),
      step("Repair advance", "Step to the next instruction", "Instructions are 4 bytes long. The PC is at 0x0400. Where should it point next?", ["0x0401", "0x0404", "0x0400"], 1, "After a fetch, the PC moves forward by one instruction, so 4 bytes: 0x0400 becomes 0x0404.", "Move one whole instruction, not one byte."),
      step("Verify sequence", "Watch the PC", "Which PC trace shows the repaired CPU working?", ["0x0400, 0x0404, 0x0408", "0x0400, 0x0400, 0x0400", "0x0400, 0x0401, 0x0402"], 0, "Each fetch should leave the PC one 4-byte instruction further along, until a jump or branch changes it.", "With no branches, the gaps should be equal and instruction-sized.")
    ]
  },
  {
    id: "CYC-1114", tier: "main", topic: "cycle", priority: "High", pay: 34,
    symptom: "My program says subtract, but the CPU keeps adding. The numbers going in are right.",
    instruction: "The decode step is misreading the instruction's opcode.",
    description: "Pinpoint the cycle step that picks the operation, inspect the opcode, and verify the ALU gets the right signal.",
    stages: [
      step("Find step", "Match symptom to step", "The right instruction was fetched, but the wrong operation runs. Which step picks the operation?", ["Fetch", "Decode", "Write-back"], 1, "In the decode step, the control unit interprets the instruction's bits and works out which operation to perform.", "Which step 'reads' the instruction to work out what it means?"),
      step("Inspect opcode", "Read the instruction bits", "Which part of the instruction says 'subtract'?", ["The opcode field", "The operand fields", "The program counter value"], 0, "Decoding splits an instruction into its operation code (opcode) and operands. The opcode picks the operation.", "Operands say what to use, not what to do."),
      step("Verify signal", "Check the control lines", "After the fix, what should a SUB instruction do?", ["Send the ALU a subtract signal", "Get fetched twice in a row", "Swap its operands before adding"], 0, "The decoder turns the opcode into the internal signals that tell the ALU which operation to run.", "The ALU only does what the decoder tells it to do.")
    ]
  },
  {
    id: "CYC-1127", tier: "main", topic: "cycle", priority: "Normal", pay: 31,
    symptom: "My CPU does the math right, but the answer never gets saved. The register keeps its old value.",
    instruction: "The cycle is skipping the write-back step.",
    description: "Identify the missing step, put the cycle back in order, and verify the result is stored.",
    stages: [
      step("Find missing step", "Spot the skipped step", "The answer is computed but never saved. Which step is being skipped?", ["Instruction fetch", "Decode", "Write-back"], 2, "After execute, the write-back step stores the result in a register or memory.", "The math is done. What should happen to the answer next?"),
      step("Repair order", "Rebuild the cycle", "What is the correct order of steps for each instruction?", ["Decode, fetch, execute, write-back", "Fetch, decode, execute, write-back", "Fetch, execute, decode, write-back"], 1, "The CPU fetches an instruction, decodes it, executes it, and then writes the result back.", "You can't decode an instruction you haven't fetched yet."),
      step("Verify storage", "Check the next instruction", "What proves the fix worked?", ["The next instruction reads the new result", "The debug lights stay on an extra cycle", "The program counter stops after execute"], 0, "Write-back is working when later instructions see the stored result instead of the old value.", "The real test is whether the next instruction can use the answer.")
    ]
  },

  // --- Clock Speed / CPU Performance ---
  {
    id: "CLK-1201", tier: "main", topic: "clock", priority: "High", pay: 36,
    symptom: "My friend's 3 GHz laptop runs my program faster than my 4 GHz desktop. How?",
    instruction: "Clock rate alone does not set performance. Cycles per instruction (CPI) matter too.",
    description: "Apply the CPU time formula, time the desktop, and explain why the laptop wins.",
    stages: [
      step("Recall formula", "Set up the math", "Which formula gives CPU run time?", ["Instruction count × CPI ÷ clock rate", "Clock rate × CPI ÷ instruction count", "Instruction count ÷ (CPI × clock rate)"], 0, "CPU time = instructions × cycles per instruction × seconds per cycle, and seconds per cycle is 1 ÷ clock rate.", "More instructions, or more cycles for each one, should make it take longer."),
      step("Time desktop", "Run the numbers", "The desktop needs 4 billion clock cycles at 4 GHz. How long does it take?", ["1 second", "4 seconds", "16 seconds"], 0, "Time = cycles ÷ clock rate = 4×10^9 ÷ 4×10^9 per second = 1 second.", "4 GHz means 4 billion cycles every second."),
      step("Explain result", "Compare the machines", "The laptop needs fewer cycles per instruction (a lower CPI). What does that show?", ["GHz alone doesn't decide speed; CPI matters too", "The higher clock rate always wins", "Clock speed has no effect on run time"], 0, "The laptop's lower CPI means it needs far fewer total cycles, which more than makes up for its slower clock.", "Look back at the formula: clock rate is only one part of it.")
    ]
  },
  {
    id: "CLK-1214", tier: "main", topic: "clock", priority: "Normal", pay: 30,
    symptom: "My CPU flies at the start of a long video render, then slows down partway through.",
    instruction: "The CPU can only hold its Max Turbo clock temporarily, under ideal conditions.",
    description: "Interpret the turbo spec, find what limits it, and verify the sustained clock speed.",
    stages: [
      step("Read spec", "Decode 'Max Turbo'", "What does the 'Max Turbo' speed on the spec sheet mean?", ["The top speed a core can reach briefly", "The speed every core holds at all times", "The speed the CPU drops to when hot"], 0, "Max Turbo is the highest clock speed a core can temporarily reach under ideal conditions. It is not guaranteed all the time.", "Notice the word 'max'. It is a ceiling, not a promise."),
      step("Find limit", "Check the conditions", "Why does the clock drop during a long render?", ["Heat and power limits kick in", "The program runs out of instructions", "The CPU switches from x86 to ARM"], 0, "Turbo depends on thermal and power headroom. Under a long, heavy load, the CPU lowers its clock to stay within those limits.", "'Ideal conditions' rarely last through a long render."),
      step("Verify fix", "Test sustained speed", "After cleaning the dusty cooler, how should you test it?", ["Run a long render and watch the clock", "Check the clock for the first few seconds", "Count the cores listed on the box"], 0, "Better cooling should let the CPU hold higher clocks for longer, so the test needs a long, sustained load.", "The problem only showed up under long loads, so test with one.")
    ]
  },
  {
    id: "CLK-1228", tier: "main", topic: "clock", priority: "High", pay: 33,
    symptom: "My game stutters, and Task Manager shows it on the 'efficient' cores while updates use the fast ones.",
    instruction: "The demanding task is scheduled on E-cores instead of P-cores.",
    description: "Tell the core types apart, move the work to the right cores, and verify the game runs smoothly.",
    stages: [
      step("Identify cores", "Compare core types", "What are Intel P-cores built for?", ["Demanding tasks like gaming", "Low-power background work", "Storing data when powered off"], 0, "P-cores are high-performance cores for demanding work. E-cores are energy-efficient cores for background tasks.", "The P stands for Performance."),
      step("Repair schedule", "Move the workload", "Which setup is right?", ["Game on P-cores, updates on E-cores", "Everything on E-cores to save power", "P-cores off so the game has fewer choices"], 0, "Demanding foreground work belongs on P-cores, while E-cores handle background tasks efficiently.", "Demanding work goes to the performance cores."),
      step("Verify", "Check the result", "What should you see after the fix?", ["The game stays on P-cores and stops stuttering", "The game jumps between core types every frame", "Background updates stop running entirely"], 0, "On P-cores, the game gets the high-performance cores it needs, while background work still runs on E-cores.", "Background work should still run. It just shouldn't take the fast cores.")
    ]
  },
  {
    id: "CLK-1240", tier: "main", topic: "clock", priority: "Normal", pay: 32,
    symptom: "The box says my CPU runs at 3 GHz, but a benchmark of 8 billion cycles takes 4 seconds.",
    instruction: "The CPU is running at a lower clock speed than advertised.",
    description: "Calculate the real clock speed, find why it is low, and predict what the fix will do.",
    stages: [
      step("Measure clock", "Compute actual speed", "8 billion cycles took 4 seconds. What clock speed is the CPU really running at?", ["2 GHz", "3 GHz", "32 GHz"], 0, "Clock speed = cycles ÷ seconds = 8 billion ÷ 4 = 2 billion cycles per second, or 2 GHz.", "Hertz means cycles per second."),
      step("Find cause", "Check the settings", "The CPU is cool and healthy. What most likely holds it below 3 GHz?", ["A power-saving mode capping the clock", "Too many registers in each core", "Using two's-complement integers"], 0, "Power-saving modes often cap the CPU's clock speed to save energy, which makes programs take longer.", "Look for something that limits speed on purpose."),
      step("Predict result", "Think it through", "After switching to a performance power plan, what should happen to the benchmark?", ["It finishes faster, since more cycles run each second", "It takes longer, since the clock is now faster", "It takes the same time, since the cycle count didn't change"], 0, "The benchmark still needs 8 billion cycles, but at 3 GHz more of them run each second, so it finishes sooner.", "Same number of cycles, more cycles per second.")
    ]
  },

  // --- IEEE 754 / Floating Point (new variant) ---
  {
    id: "FLT-333", tier: "main", topic: "float", priority: "Normal", pay: 31,
    symptom: "On my Arduino-style board, decimal math is painfully slow, but whole-number math is quick.",
    instruction: "The microcontroller has no floating-point unit, so float math is done in software.",
    description: "Find the hardware that handles real numbers, explain the extra cycles, and pick a faster approach.",
    stages: [
      step("Inspect hardware", "Find the missing unit", "Which CPU part handles decimal (floating-point) math?", ["Floating-Point Unit (FPU)", "Memory Management Unit (MMU)", "Bus Interface Unit (BIU)"], 0, "The FPU is a specialized unit for floating-point arithmetic. Many small microcontrollers don't have one.", "Its name says exactly what it handles."),
      step("Explain slowdown", "Count the cost", "Without it, why is float math so slow?", ["Software fakes it with many integer instructions", "Floats are stored on disk, not in RAM", "The chip restarts after each decimal"], 0, "Without an FPU, each float operation is done by a software routine that runs many integer instructions, costing many clock cycles.", "One float operation turns into a long list of simpler ones."),
      step("Repair math", "Speed it up", "What's the best fix on this tiny board?", ["Use scaled integers, like cents instead of dollars", "Add more decimal places to every number", "Turn every float into a pointer first"], 0, "Fixed-point (scaled-integer) math runs on the integer ALU in far fewer cycles. Switching to a chip with an FPU also works.", "The board is already fast at whole-number math.")
    ]
  },

  // =================== CPU CYCLE ADDITIONS (overtime pool) ===================

  // --- Pipelining / Hazards ---
  {
    id: "OT-1101", tier: "overtime", topic: "pipeline", priority: "Overtime", pay: 54,
    symptom: "My pipelined CPU gets wrong answers when an instruction uses the result of the one right before it.",
    instruction: "A data hazard: the next instruction reads a register before the earlier result is ready.",
    description: "Name the hazard, choose a pipeline fix, and verify the dependent instruction sees the new value.",
    stages: [
      step("Name hazard", "Classify the problem", "ADD R1, R2, R3 is followed by SUB R4, R1, R5. SUB reads R1 before ADD has written it. What kind of hazard is this?", ["Data hazard", "Control hazard", "Structural hazard"], 0, "A data hazard occurs when an instruction depends on a result that an earlier instruction in the pipeline hasn't finished producing.", "The problem is about a value, not a branch or a shared piece of hardware."),
      step("Repair pipeline", "Get the value there in time", "Which repair lets SUB get the new R1 without waiting for write-back?", ["Forward the ALU result straight to the next instruction", "Fetch the SUB instruction two cycles earlier", "Write R1 back to memory before it is computed"], 0, "Forwarding (bypassing) sends the ALU output directly to the next instruction's input. Stalling until write-back also works, but it costs cycles.", "Send the result down a shortcut instead of the long way around."),
      step("Verify", "Test the dependency", "What is the best test after the fix?", ["Back-to-back dependent instructions give correct results", "Run only instructions that share no registers", "Pad every instruction with two empty slots"], 0, "The fix must hold for the exact case that failed: a dependent instruction immediately after the one that produces the value.", "Retest the case that was broken.")
    ]
  },
  {
    id: "OT-1115", tier: "overtime", topic: "pipeline", priority: "Overtime", pay: 56,
    symptom: "Code full of if-statements runs much slower than straight-line code. The CPU seems to keep throwing away work it already started.",
    instruction: "Control hazards: the pipeline flushes instructions it fetched down the wrong branch path.",
    description: "Identify the branch hazard, count the wasted cycles, and use branch prediction to reduce them.",
    stages: [
      step("Classify hazard", "Find the cause", "Until a branch is resolved, the CPU doesn't know which instruction to fetch next. What is this called?", ["Control hazard", "Data hazard", "Cache hit"], 0, "A control hazard comes from branches: the pipeline must fetch ahead before it knows which path the program will take.", "It's about the flow of control, not the data."),
      step("Count penalty", "Measure lost cycles", "In a 5-stage pipeline, a branch's outcome is known at the end of stage 3. If the CPU fetched the wrong path, how many cycles of work get thrown away?", ["1", "2", "3"], 1, "The two instructions fetched behind the branch (now in stages 1 and 2) must be flushed, wasting 2 cycles.", "Count the instructions that entered the pipeline behind the branch."),
      step("Repair with BPU", "Guess smarter", "Which CPU component reduces these flushes?", ["Branch Prediction Unit", "Floating-Point Unit", "Bus Interface Unit"], 0, "The Branch Prediction Unit forecasts a branch's outcome and target before it's resolved, so the pipeline usually fetches the right path.", "You want something that predicts which way the branch will go.")
    ]
  },
  {
    id: "OT-1128", tier: "overtime", topic: "pipeline", priority: "Overtime", pay: 52,
    symptom: "We added a 5-stage pipeline to speed up our CPU, but a single instruction still takes just as long from start to finish. My boss says the upgrade is broken.",
    instruction: "Pipelining improves throughput, not the latency of one instruction.",
    description: "Work out single-instruction latency, compute the time for a whole program, and report the real gain.",
    stages: [
      step("Measure latency", "Time one instruction", "Each of the 5 stages takes 1 clock cycle. How many cycles does one instruction take from fetch to write-back?", ["1 cycle", "5 cycles", "10 cycles"], 1, "One instruction still passes through all 5 stages, so its latency stays at 5 cycles.", "A pipeline doesn't skip any stages."),
      step("Compute program", "Count total cycles", "With no hazards, how many cycles does the pipeline need to finish 100 instructions?", ["100 cycles", "104 cycles", "500 cycles"], 1, "The first instruction finishes after 5 cycles, then one more finishes every cycle: 5 + (100 − 1) = 104 cycles, versus 500 without pipelining.", "Fill the pipeline once, then one instruction completes every cycle."),
      step("Verify gain", "Report the right metric", "What should you show your boss?", ["Instructions finished per cycle rose to nearly 1", "One instruction now takes a single cycle", "The clock speed doubled after the change"], 0, "Pipelining overlaps instructions, so throughput approaches one instruction per cycle (about 4.8× faster here: 500 vs 104 cycles), even though latency is unchanged.", "Measure how many instructions finish per cycle, not how long one takes.")
    ]
  },
  {
    id: "OT-1142", tier: "overtime", topic: "pipeline", priority: "Overtime", pay: 58,
    symptom: "Our class CPU keeps code and data in one shared memory. Every time a load instruction reads data, the whole pipeline pauses for a cycle.",
    instruction: "A structural hazard: instruction fetch and data access compete for the same memory.",
    description: "Identify the shared-hardware conflict, separate the instruction and data paths, and verify the stalls disappear.",
    stages: [
      step("Classify hazard", "Find the conflict", "A load needs memory in the same cycle that a new instruction is being fetched from it. What type of hazard is this?", ["Structural hazard", "Data hazard", "Control hazard"], 0, "A structural hazard happens when two instructions need the same hardware resource in the same cycle.", "Two instructions are fighting over one piece of hardware."),
      step("Name design", "Spot the architecture", "Which design keeps instructions and data in the same memory?", ["von Neumann architecture", "Harvard architecture", "RISC-V architecture"], 0, "The von Neumann architecture stores instructions and data in the same memory. Harvard gives them separate memories and buses.", "Harvard is the design that separates them."),
      step("Repair", "Split the paths", "Which repair removes this stall?", ["Give instructions and data separate memories or caches", "Fetch two instructions at once from the shared memory", "Make every load instruction wait two extra cycles"], 0, "Separate instruction and data memories (Harvard-style, or split L1 instruction and data caches) let a fetch and a load happen in the same cycle.", "Remove the competition for one resource.")
    ]
  },

  // --- ISA / RISC vs CISC ---
  {
    id: "OT-1201", tier: "overtime", topic: "isa", priority: "Overtime", pay: 50,
    symptom: "I copied a program I compiled on my Windows desktop onto my Raspberry Pi, and it refuses to run at all.",
    instruction: "The binary was built for the x86 ISA, but the Pi's processor uses ARM.",
    description: "Identify what defines machine instructions, match each device to its ISA, and choose a working fix.",
    stages: [
      step("Inspect binary", "Find what must match", "What defines the set of machine instructions a processor can execute?", ["The Instruction Set Architecture (ISA)", "The clock speed and core count", "The cache size and memory bandwidth"], 0, "The ISA defines the machine instructions, registers, and addressing modes a processor supports. Machine code only runs on a matching ISA.", "It's the hardware/software 'contract'."),
      step("Match ISAs", "Compare the machines", "Which pairing is most likely?", ["Desktop: x86-64, Raspberry Pi: ARM", "Desktop: ARM, Raspberry Pi: x86-64", "Desktop: MIPS, Raspberry Pi: AVR"], 0, "Windows desktops typically use x86-64 (Intel/AMD), while the Raspberry Pi uses an ARM processor.", "Think about who makes PC chips and what powers small, low-power boards."),
      step("Repair", "Make it run", "What is the right fix?", ["Recompile the source code for the ARM ISA", "Copy the x86 file over again more carefully", "Raise the Pi's clock speed until it runs"], 0, "Machine code is specific to an ISA, so the program must be rebuilt for ARM (or run through an emulator).", "The file isn't damaged. It's written in the wrong instruction language.")
    ]
  },
  {
    id: "OT-1215", tier: "overtime", topic: "isa", priority: "Overtime", pay: 57,
    symptom: "Same algorithm, two builds: the ARM version has 50% more instructions than the x86 version, so my teammate says the ARM chip must be slower.",
    instruction: "RISC uses more, simpler instructions. Instruction count alone doesn't decide speed.",
    description: "Explain the instruction-count gap, compare total cycles, and pick a fair benchmark.",
    stages: [
      step("Explain gap", "Compare design styles", "Why does the RISC (ARM) build need more instructions?", ["RISC instructions are simpler and mostly work on registers", "RISC chips can't add numbers without help from the GPU", "RISC instructions are longer and do more work each"], 0, "RISC uses simple, fixed-length instructions that operate mainly on registers, so a task takes more of them. CISC instructions can do more each, including operating directly on memory.", "RISC stands for Reduced Instruction Set Computer."),
      step("Count cycles", "Run the numbers", "Both chips run at the same clock speed. ARM: 150 instructions at 1 cycle each. x86: 100 instructions averaging 2 cycles each. Which finishes first?", ["ARM, at 150 cycles vs 200", "x86, at 100 cycles vs 150", "They tie at 150 cycles each"], 0, "ARM: 150 × 1 = 150 cycles. x86: 100 × 2 = 200 cycles. At the same clock speed, fewer total cycles means less time.", "Total cycles = instructions × cycles per instruction."),
      step("Verify", "Benchmark fairly", "What is the fair way to settle the argument?", ["Time the same task on both chips", "Count each build's instructions", "Compare the size of each binary"], 0, "Execution time on the same task is the real measure. Instruction count and code size are different between RISC and CISC by design.", "What the user cares about is how long it takes.")
    ]
  },
  {
    id: "OT-1228", tier: "overtime", topic: "isa", priority: "Overtime", pay: 59,
    symptom: "Our homemade disassembler works perfectly on ARM code, but on x86 code it gets lost and starts reading instructions from the middle.",
    instruction: "x86 (CISC) instructions are variable-length, unlike fixed-length RISC instructions.",
    description: "Compare instruction formats, find where instructions start, and repair the decoder's stepping.",
    stages: [
      step("Compare formats", "Check instruction length", "Which statement about instruction length is correct?", ["x86 is variable-length; ARM is fixed-length", "x86 is fixed-length; ARM is variable-length", "Both always use exactly 4-byte instructions"], 0, "x86 is a CISC design with variable-length instructions. ARM is a RISC design with fixed-length instructions.", "The disassembler only breaks on one of them."),
      step("Find start", "Locate an instruction", "In fixed 4-byte ARM code starting at address 0x100, where does the 4th instruction begin?", ["0x104", "0x10C", "0x110"], 1, "Instructions start at 0x100, 0x104, 0x108, and 0x10C. The 4th one begins 3 × 4 = 12 bytes in.", "The 1st instruction starts at 0x100, not 0x104."),
      step("Repair decoder", "Step through x86 correctly", "How must the decoder find the next x86 instruction?", ["Decode each instruction's length, then skip that many bytes", "Always skip ahead exactly 4 bytes per instruction", "Always skip ahead exactly 1 byte per instruction"], 0, "With variable-length instructions, the decoder has to work out each instruction's length before it can know where the next one starts.", "A fixed step size is exactly what broke it.")
    ]
  },

  // --- GPU / Parallelism (new variants) ---
  {
    id: "OT-933", tier: "overtime", topic: "parallel", priority: "Overtime", pay: 51,
    symptom: "I upgraded from a 4-core CPU to an 8-core CPU, but my old program runs at exactly the same speed. Only one core ever looks busy.",
    instruction: "The program is single-threaded, so the extra cores sit idle.",
    description: "Check how the work is split, divide independent work across threads, and size the thread count.",
    stages: [
      step("Inspect usage", "Count useful cores", "A program with only one thread can keep how many cores busy at once?", ["One core", "Four cores", "All eight cores"], 0, "A single instruction stream runs on one core at a time, so the other cores have nothing to do.", "One thread is one stream of instructions."),
      step("Repair work", "Spread the load", "Which change lets the new cores help?", ["Split independent work across multiple threads", "Raise the program's priority on its one core", "Add more instructions to the single thread"], 0, "More cores only help parallel workloads. The program has to divide independent work into multiple threads.", "The cores need separate work to do."),
      step("Size threads", "Match the hardware", "The CPU has 8 cores with Hyper-Threading. How many threads can it run at the same time?", ["8 threads", "16 threads", "4 threads"], 1, "Hyper-Threading lets each physical core act as two logical cores, so 8 cores × 2 = 16 hardware threads.", "Each physical core shows up as two logical cores.")
    ]
  },
  {
    id: "OT-947", tier: "overtime", topic: "parallel", priority: "Overtime", pay: 54,
    symptom: "Running our AI voice assistant on the laptop's CPU drains the battery in an hour, even though the laptop has a built-in NPU sitting idle.",
    instruction: "The neural-network workload belongs on the NPU, which is built for parallel, reduced-precision math.",
    description: "Identify the workload type, move it to the right accelerator, and verify the efficiency gain.",
    stages: [
      step("Inspect workload", "Name the math", "What kind of operations dominate neural-network inference?", ["Large matrix and tensor operations", "Long chains of unpredictable branches", "Single scalar operations done one at a time"], 0, "Neural networks are mostly huge batches of matrix and tensor math, which is highly data-parallel.", "Think of neural networks as giant grids of multiply-and-add."),
      step("Choose device", "Match the hardware", "Why is the NPU a better fit than the CPU for this job?", ["It runs many low-precision math operations in parallel", "It has a higher clock speed than every CPU core", "It stores the model when the laptop is powered off"], 0, "NPUs exploit data-level parallelism and reduced-precision arithmetic for high-throughput matrix and tensor work, using far less power than a general-purpose CPU.", "The advantage is how many operations it does at once, not raw clock speed."),
      step("Verify", "Measure the gain", "What result confirms the repair?", ["Same assistant output with lower power and CPU load", "The CPU runs at max turbo for the whole session", "The model's answers change every time it runs"], 0, "The assistant should behave the same while drawing less power and freeing the CPU for other work.", "The goal was the same results with less battery drain.")
    ]
  },

  // --- Memory Hierarchy / Cache (new variant) ---
  {
    id: "OT-1038", tier: "overtime", topic: "hierarchy", priority: "Overtime", pay: 55,
    symptom: "A lookup loop is lightning fast on a small table, but as I make the table bigger, it slows down in sudden jumps instead of smoothly.",
    instruction: "Each jump happens when the table outgrows another cache level (L1 → L2 → L3 → RAM).",
    description: "Order the memory levels, match the table size to a level, and find the last cache stop before RAM.",
    stages: [
      step("Order levels", "Rank by speed", "Which list goes from fastest to slowest?", ["Registers, L1, L2, L3, RAM", "L3, L2, L1, Registers, RAM", "RAM, L1, L2, L3, Registers"], 0, "Registers are fastest, then L1, L2, and L3 cache, then RAM. Each level is larger but slower than the one above it.", "Smaller and closer to the core means faster."),
      step("Match level", "Find where the data lives", "The table grows from 32 KB to 1 MB on a CPU with a 48 KB L1 and a 2 MB L2 per core. Where is it now mostly served from?", ["L2 cache", "L1 cache", "The SSD"], 0, "At 1 MB, the table no longer fits in the 48 KB L1, but it still fits in the 2 MB L2, so accesses now pay L2 latency.", "Compare 1 MB to each cache size."),
      step("Find last stop", "Check the shared level", "Which cache level is typically shared across all cores and is the last stop before RAM?", ["L3 cache", "L1 cache", "Registers"], 0, "L3 is the largest, slowest cache (roughly 4–128 MB) and is shared across cores. Once the table outgrows it, misses go all the way to RAM.", "It's the biggest cache level.")
    ]
  }
];

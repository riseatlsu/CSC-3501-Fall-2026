// Approved dialogue draft, 2026-11-28. Presentation data only.
// Planned P21/P26–P28 stay in docs/dialogue; P01 manual testing remains deferred.
export const OPENING_COPY=[
 "Oh, good. You're awake! I'm G.R.E.G., the ship's repair assistant. Unfortunately, the crash scrambled some of my memory.",
 "The KESTREL has suffered extensive damage. I can help diagnose the problems, but I'll need you to make the repairs.",
 "Most of the ship's electronics operate using signals called 0s and 1s. Think of them like switches: 0 means OFF, and 1 means ON.",
 "These signals control everything from ventilation to navigation. Let's start with something important. Breathing!"
];
export const PUZZLE_COPY={
 "ventilation": {
  "intro": [
   "Our ventilation fan isn't running! The INHIBIT signal tells it when to stop, but something has gone wrong with the circuit.",
   "When INHIBIT is OFF [0], the fan should be ON [1]. When INHIBIT is ON [1], the fan should be OFF [0]. We need to reverse the input signal!",
   "That's exactly what a NOT gate does! It flips a signal from 0 to 1, or from 1 to 0. Install a NOT gate between the INHIBIT input and the FAN output."
  ],
  "hints": [],
  "other": {}
 },
 "security": {
  "intro": [
   "This bulkhead is supposed to protect the Garden, but its safety circuit isn't checking both conditions properly.",
   "The door should only unlock when BOTH authorization and safe pressure are ON [1]. If EITHER one is OFF [0], the door must stay locked.",
   "See? The door only unlocks when both inputs are 1."
  ],
  "completion": "Perfect! That's AND logic. Both conditions must be true before the output turns on. Exactly what we want for a safety lock!",
  "hints": [],
  "other": {
   "After successful repair": "Perfect! That's AND logic. Both conditions must be true before the output turns on. Exactly what we want for a safety lock!"
  }
 },
 "alarm": {
  "intro": [
   "The Garden's atmospheric alarm isn't responding correctly. The sensors monitor two dangers: smoke and excessive heat.",
   "The alarm should turn ON [1] if EITHER the smoke sensor or heat sensor is ON [1]. Even if BOTH sensors are ON, the alarm should stay ON. It should only be OFF [0] when BOTH sensors are OFF.",
   "See? The alarm turns on whenever at least one input is 1. Even when both are 1, the alarm stays on!"
  ],
  "completion": "Nicely done! That's OR logic. Either input can activate the output, including when both inputs are ON.",
  "hints": [],
  "other": {
   "After successful repair": "Nicely done! That's OR logic. Either input can activate the output, including when both inputs are ON."
  }
 },
 "scrubber": {
  "intro": [
   "The atmospheric scrubber has another safety issue. It must shut down whenever there's a toxin warning OR someone is servicing the equipment.",
   "The scrubber should only run when BOTH warning signals are OFF [0]. If EITHER the toxin warning or service warning turns ON [1], the scrubber must turn OFF.",
   "Notice that the scrubber only runs when both inputs are 0. If either warning turns on, the scrubber shuts down!"
  ],
  "completion": "That's NOR logic! It's the opposite of OR. The scrubber only runs when NEITHER warning is active.",
  "hints": [],
  "other": {
   "After successful repair": "That's NOR logic! It's the opposite of OR. The scrubber only runs when NEITHER warning is active."
  }
 },
 "safetycutoff": {
  "intro": [
   "The emergency controller isn't enforcing its safety checks. We can't allow the system to operate without proper airflow and coolant.",
   "If EITHER airflow or coolant is OFF [0], the emergency stop signal must turn ON [1] to stop the equipment. Only when BOTH airflow and coolant are ON [1] should the emergency stop turn OFF [0], allowing the equipment to run.",
   "Remember, an emergency stop signal of 1 means STOP! It should only become 0 when both safety inputs are 1."
  ],
  "completion": "Excellent! That's NAND logic—the opposite of AND. The emergency stop only clears when BOTH airflow and coolant are available.",
  "hints": [],
  "other": {
   "After successful repair": "Excellent! That's NAND logic—the opposite of AND. The emergency stop only clears when BOTH airflow and coolant are available."
  }
 },
 "nandnot": {
  "intro": [
   "The Workshop lights are out. Their controller is burned, and we only have a NAND gate available to replace it.",
   "When BLACKOUT is OFF [0], the lights must be ON [1]. When BLACKOUT is ON [1], the lights must be OFF [0]. Build that opposite-output behavior using one NAND gate.",
   "We've seen this behavior before. The output should always be the opposite of BLACKOUT."
  ],
  "completion": "Lights restored! By connecting the same input to both NAND pins, we made one NAND gate act like NOT. One gate can perform more than one job.",
  "hints": [
   "A NAND output is 0 only when BOTH of its inputs are 1. Try making both inputs change together.",
   "Connect BLACKOUT to BOTH inputs of the NAND gate. Then connect the NAND output to LIGHT."
  ],
  "other": {
   "After repair": "Lights restored! By connecting the same input to both NAND pins, we made one NAND gate act like NOT. One gate can perform more than one job."
  }
 },
 "nandand": {
  "intro": [
   "The Workshop's entrance latch has lost its controller. We still need it to respond to two independent permissions.",
   "The latch should release only when BOTH POWER and RELEASE are ON [1]. If either one is OFF [0], the latch must stay locked. Rebuild that behavior using two NAND gates.",
   "Only one combination should release the latch: both inputs ON."
  ],
  "completion": "The latch works! One NAND gave us an inverted result, and the second reversed it again. Together, they reproduced AND behavior.",
  "hints": [
   "A NAND gate produces the opposite of AND. What could turn its output back around?",
   "Send POWER and RELEASE into the first NAND. Use the second NAND as an inverter for the result."
  ],
  "other": {
   "After repair": "The latch works! One NAND gave us an inverted result, and the second reversed it again. Together, they reproduced AND behavior."
  }
 },
 "nandor": {
  "intro": [
   "The Workshop's forward exit has another damaged controller. Either release switch should be able to open this door.",
   "If PORT is ON [1] or STARBOARD is ON [1], the exit must unlock. If BOTH are ON, it should still unlock. Only when BOTH are OFF [0] should it stay locked. Use three NAND gates.",
   "The exit needs the same behavior as OR, but we only have NAND hardware."
  ],
  "completion": "Forward exit unlocked! We've made NOT, AND, and OR using NAND gates. That's why NAND is called a universal gate.",
  "hints": [
   "We need the final output ON unless both inputs are OFF. Think about reversing the inputs before combining them.",
   "Use two NAND gates as separate input inverters. Send those two results into the third NAND."
  ],
  "other": {
   "After repair": "Forward exit unlocked! We've made NOT, AND, and OR using NAND gates. That's why NAND is called a universal gate."
  }
 },
 "sensordiff": {
  "intro": [
   "Two sensors monitor the same signal, but the warning circuit isn't detecting when their readings disagree.",
   "The warning should turn ON [1] when EXACTLY ONE sensor is ON. If BOTH readings match—both OFF or both ON—the warning must stay OFF [0].",
   "This is different from OR. When BOTH sensors are ON, they agree, so the warning must be OFF.",
   "There's an XOR gate on the floor beside the sensor receiver. Pick it up, install it, and connect the sensors to the warning output."
  ],
  "completion": "Now the warning turns on only when the readings differ. That's XOR—exclusive OR. Unlike ordinary OR, two ON inputs produce OFF.",
  "hints": [
   "Try comparing 0 with 1, then 1 with 1. Only the different readings should trigger the warning.",
   "Find the XOR gate beside the receiver. Connect one sensor to each input and its output to DISAGREE."
  ],
  "other": {
   "Equipment prompt": "There's an XOR gate on the floor beside the sensor receiver. Pick it up, install it, and connect the sensors to the warning output.",
   "After repair": "Now the warning turns on only when the readings differ. That's XOR—exclusive OR. Unlike ordinary OR, two ON inputs produce OFF."
  }
 },
 "xorfab": {
  "intro": [
   "The next receiver needs the same disagreement warning, but the XOR gate we recovered is already in use. We need to build another one.",
   "The warning must be ON [1] when EXACTLY ONE input is ON. It must be OFF [0] when the inputs match. This time, create that behavior using four NAND gates from the fabricator.",
   "Match the same four results as before. It's the circuit construction that's different."
  ],
  "completion": "Four NAND gates, one XOR function! Different components can create exactly the same input/output behavior.",
  "hints": [
   "Start with NAND of the two original sensor signals. You'll use that result in two places.",
   "Combine each original signal with that shared NAND output in its own NAND gate. Then NAND the two new results together.",
   "Build: T = NAND(A,B); L = NAND(A,T); R = NAND(B,T); DISAGREE = NAND(L,R)."
  ],
  "other": {
   "After repair": "Four NAND gates, one XOR function! Different components can create exactly the same input/output behavior."
  }
 },
 "cryo_signed": {
  "intro": [
   "The cryogenic chamber reports 246°C. That's far outside its safe range of −40°C to +60°C. The sensor's eight bits are intact, so the problem may be how they're being read.",
   "The decoder can read the same eight bits as SIGNED or UNSIGNED. Signed values can be negative; unsigned values cannot. Change the interpretation without changing the sensor bits."
  ],
  "completion": "Both instruments are reading correctly now: −10°C for the temperature sample and 180 RPM for the motor sample. The right data type depends on what the number represents.",
  "hints": [
   "Look at what the instrument is measuring. Can this value reasonably be negative?",
   "Changing SIGNED to UNSIGNED changes the leftmost bit's weight. It does not change the bits themselves."
  ],
  "other": {
   "Stage A instruction": "Find the setting that makes the temperature fall within −40°C to +60°C. Then press TEST & ENGAGE.",
   "Stage A completion": "That's better! Read as signed, these bits represent −10°C. The sensor data didn't change—only its meaning did.",
   "Stage B transition": "Now the motor-speed display shows −76 RPM from its own eight-bit sensor sample, 10110100. This motor is supposed to report a nonnegative speed between 0 and 255 RPM.",
   "Stage B instruction": "Change the decoder so the motor speed is within its expected range. Keep all eight bits unchanged and test your selection.",
   "After both stages": "Both instruments are reading correctly now: −10°C for the temperature sample and 180 RPM for the motor sample. The right data type depends on what the number represents.",
   "Incorrect": "That interpretation still puts the reading outside the instrument's range. Try the other setting; don't change the bits."
  }
 },
 "hull": {
  "intro": [
   "The hull damage alarm isn't reliable. One sensor can fail, so the ship needs agreement from at least two sensors before sounding the major alarm.",
   "Turn the alarm ON [1] if TWO OR THREE of the hull sensors report damage. Keep it OFF [0] if ZERO OR ONE reports damage.",
   "Count how many inputs are ON. Two or more means ALARM ON. Fewer than two means ALARM OFF."
  ],
  "completion": "Good. One false report can't trigger the major alarm by itself. Two agreeing reports—or all three—will. That's majority voting.",
  "hints": [
   "Look for the three possible pairs: A and B, A and C, and B and C.",
   "Each pair can be detected with AND. Combine the pair results so any successful pair turns on the alarm."
  ],
  "other": {
   "After repair": "Good. One false report can't trigger the major alarm by itself. Two agreeing reports—or all three—will. That's majority voting."
  }
 },
 "pressure_width": {
  "intro": [
   "The pressure sensor can report anything from 0 to 300 kPa. We need a storage register that keeps every reading correctly.",
   "Each bit adds more possible values. We have sixteen bits available, but storing unnecessary bits wastes space. Find the smallest register width that can store every pressure from 0 to 300 kPa.",
   "Use the pressure slider to try different readings. Then change the register-width slider. Compare Sensor Input with Stored Output. If they don't match, the register is too small."
  ],
  "completion": "There it is—nine bits. Eight bits can only hold 0 through 255, but nine bits can hold 0 through 511. Every pressure reading fits without wasted extra bits.",
  "hints": [
   "Don't test only low pressure. A register that works at 20 kPa could still lose data near 300 kPa.",
   "Every added bit doubles the number of possible patterns. Find the first width whose highest unsigned value is at least 300."
  ],
  "other": {
   "After repair": "There it is—nine bits. Eight bits can only hold 0 through 255, but nine bits can hold 0 through 511. Every pressure reading fits without wasted extra bits.",
   "Incorrect": "Check the largest pressure reading. If the stored number changes, the register can't hold the full range yet.",
   "If width is sufficient but not minimal": "All readings fit, but you're using more bits than necessary. Reduce the width until one more reduction would lose data."
  }
 },
 "log_overflow": {
  "intro": [
   "The navigation computer adds 250 + 10 and correctly gets 260. But the log saves 4. The calculation isn't broken—the storage format is too small.",
   "An eight-bit unsigned value can only store 0 through 255. When 260 is converted to eight bits, it becomes 4. We need the log to keep every value from 0 to 300.",
   "Choose the smallest available unsigned data type that holds that entire range. Then test the log. Don't choose a type just because it stores today's example."
  ],
  "completion": "Logging restored! The calculation was right all along. A sixteen-bit unsigned value can store the whole required range, so no information is lost when we save it.",
  "hints": [
   "Look at the destination type, not the arithmetic operation. Where does the value 260 get cut down?",
   "The chosen storage type must fit 300, the largest required value—not just a small test result."
  ],
  "other": {
   "After repair": "Logging restored! The calculation was right all along. A sixteen-bit unsigned value can store the whole required range, so no information is lost when we save it.",
   "Incorrect": "That type still can't store the entire 0–300 range correctly. Check its maximum unsigned value."
  }
 },
 "navbits": {
  "intro": [
   "The navigation arithmetic console can combine two input bits, but it loses information when they add up to more than one.",
   "Add the two input bits. SUM must show the rightmost bit of the answer, and CARRY must show the extra bit to its left. When both inputs are 1, the binary answer is 10: SUM is 0 and CARRY is 1.",
   "The circuit needs two separate outputs, so the value isn't lost."
  ],
  "completion": "That's a half adder! It handles two single-bit inputs. The SUM bit gives the ones place, and CARRY keeps the twos place for the next stage.",
  "hints": [
   "SUM is 1 when exactly one input is 1. CARRY is 1 only when both inputs are 1.",
   "Use XOR behavior for SUM and AND behavior for CARRY. Both outputs must respond to the same two inputs."
  ],
  "other": {
   "After repair": "That's a half adder! It handles two single-bit inputs. The SUM bit gives the ones place, and CARRY keeps the twos place for the next stage."
  }
 },
 "trajectory": {
  "intro": [
   "Our half adder works, but a larger calculation has another input: the carry coming from the previous bit. Right now that carry gets ignored.",
   "Build an adder that adds three bits: A, B, and CARRY IN. Put the rightmost answer bit on SUM, and put any remaining carry on CARRY OUT.",
   "For example, 1 + 1 + 1 equals 3, or 11 in binary. That means SUM must be 1 and CARRY OUT must also be 1. The circuit must work for all eight input combinations."
  ],
  "completion": "That's a full adder. Unlike the half adder, it accepts a carry from an earlier bit and passes another carry forward. Now we can chain several together.",
  "hints": [
   "The SUM bit is 1 when an odd number of the three inputs is ON. CARRY OUT is 1 when two or three inputs are ON.",
   "Combine A and B first, then include CARRY IN. Make sure SUM and CARRY OUT are both connected."
  ],
  "other": {
   "After repair": "That's a full adder. Unlike the half adder, it accepts a carry from an earlier bit and passes another carry forward. Now we can chain several together."
  }
 },
 "ripple_adder": {
  "intro": [
   "We can add single bits now, but the navigation computer needs to add entire four-bit numbers.",
   "We'll connect four Full Adders, one for each bit position. Each stage adds one bit of A, one bit of B, and the carry from the previous stage.",
   "Start at bit 0, the least significant bit (A0 and B0). Set its starting CARRY IN to 0. Connect each CARRY OUT to the next stage's CARRY IN, ending at bit 3.",
   "Connect all four A bits, all four B bits, and the four SUM outputs to the matching result bits. Then TEST & ENGAGE to check that the result shows A + B."
  ],
  "completion": "Four Full Adders now work as one four-bit adder! A carry can move through the stages—'ripple' from one bit to the next.",
  "hints": [
   "Check bit 0 first. Its carry-in must be 0, and its sum must reach result bit 0.",
   "Every stage's carry-out must feed the next stage's carry-in. Don't cross the A and B bit positions.",
   "Work from bit 0 to bit 3, checking each A input, B input, SUM output and carry connection before testing."
  ],
  "other": {
   "After repair": "Four Full Adders now work as one four-bit adder! A carry can move through the stages—'ripple' from one bit to the next.",
   "Optional follow-up": "We keep only four result bits. If the sum needs a fifth bit, that extra carry doesn't fit. We'll account for that when we interpret the result."
  }
 },
 "twos_complement": {
  "intro": [
   "We learned that four bits can represent negative numbers. Now let's create a negative value rather than just change how we read the same bits.",
   "To make the negative of a four-bit number, first flip every bit: each 0 becomes 1 and each 1 becomes 0. Then add 1 to the result. That's two's complement.",
   "The top row shows the starting number. Use the bottom switches to enter its bit-by-bit opposite yourself. When you've inverted all four bits, press ADD 1, then VERIFY."
  ],
  "completion": "Two's complement calibrated! We can create a negative value by flipping the bits and adding one. That means the same addition hardware can also help us subtract.",
  "hints": [
   "Invert all four bits, not just the leftmost one.",
   "After the inversion is correct, add one. Keep only the four-bit result."
  ],
  "other": {
   "First example": "Start with +2, or 0010. Flip all four bits to get 1101. Add 1 and you'll get 1110, which represents −2 in four-bit two's complement.",
   "Next stage": "Now make the negative of +3. This time, flip the bits yourself before pressing ADD 1.",
   "Incorrect before ADD 1": "Check each switch against the starting row. Every bit must be the opposite before you add one.",
   "Incorrect after ADD 1": "The resulting four bits aren't the negative of the starting number yet. Check the inverted bits and the added one.",
   "After completing all stages": "Two's complement calibrated! We can create a negative value by flipping the bits and adding one. That means the same addition hardware can also help us subtract."
  }
 },
 "addsub": {
  "intro": [
   "The ship can add four-bit numbers now, but the navigation computer also needs subtraction. We don't need entirely new arithmetic hardware.",
   "Remember: subtracting B is the same as adding the negative of B. To make that negative, invert all four bits of B and add 1.",
   "Place the NOT4 component in B's path, and connect the fixed 1 source to the first Full Adder's CARRY IN. Then connect the four Full Adders just as you did for addition. A stays unchanged.",
   "Connect the SUM outputs to the four result bits and test the circuit. The result should behave like A minus B, keeping the lowest four bits."
  ],
  "completion": "Subtraction restored! We reused the adder, but changed B to its two's complement. That's how the same arithmetic circuit can perform two different jobs.",
  "hints": [
   "Leave A alone. The value we need to negate is B.",
   "Send B through NOT4. The starting carry-in must be 1, and each later carry-out must feed the next carry-in."
  ],
  "other": {
   "After repair": "Subtraction restored! We reused the adder, but changed B to its two's complement. That's how the same arithmetic circuit can perform two different jobs."
  }
 },
 "float_nav": {
  "intro": [
   "Our addition and subtraction circuits are almost identical. It seems wasteful to keep two separate machines when one could do both.",
   "We need one switch—SUB—to choose the operation. When SUB is OFF [0], the circuit should ADD A and B. When SUB is ON [1], it should SUBTRACT B from A.",
   "The four-bit adder already works. The part we need to control is B: leave B unchanged when adding, but invert B and add one when subtracting.",
   "An XOR gate can either pass a bit unchanged or flip it, depending on its control input. Use XOR4 to control B, use FAN4 to send the SUB switch to all four XOR control bits, and send SUB to the adder's CARRY IN."
  ],
  "completion": "One adder, two operations! SUB controls whether B passes through or gets inverted, and also supplies the extra one needed for subtraction.",
  "hints": [
   "Don't replace the working adder. Add a controllable stage to the B input path.",
   "SUB must reach both the XOR4 control inputs and the adder's starting carry-in. FAN4 distributes one control bit to four destinations.",
   "A goes straight to ADD4C. B goes through XOR4 into ADD4C. Send SUB through FAN4 to XOR4's control input and directly to ADD4C's CIN."
  ],
  "other": {
   "Control reference": "The result should follow this rule: SUB = 0 → ADD; SUB = 1 → SUBTRACT. Test both switch positions.",
   "After repair": "One adder, two operations! SUB controls whether B passes through or gets inverted, and also supplies the extra one needed for subtraction."
  }
 },
 "alu": {
  "intro": [
   "The flight computer can calculate different kinds of results, but its operation selector isn't routing them correctly.",
   "When MODE is OFF [0], the output must show A plus B, using the lowest four result bits. When MODE is ON [1], the output must show A XOR B, comparing each of the four bit positions separately.",
   "Build both four-bit operations and connect a selector so MODE chooses which result reaches the output. Test each MODE position with different A and B values."
  ],
  "completion": "Our arithmetic and logic unit now chooses between addition and XOR. That's the key idea of an ALU: different operations, one shared result output.",
  "hints": [
   "Give both datapaths the same A and B inputs. Only the final result needs to be selected.",
   "Use a four-bit multiplexer to select ADD4 when MODE is 0 and XOR4 when MODE is 1.",
   "Connect ADD4 to the selector's first data input, XOR4 to the second, MODE to its control pin, and the selector's output to Y."
  ],
  "other": {
   "After repair": "Our arithmetic and logic unit now chooses between addition and XOR. That's the key idea of an ALU: different operations, one shared result output."
  }
 },
 "memory": {
  "intro": [
   "The navigation course keeps changing when it should be stored. The computer needs to remember two input bits even after those inputs change.",
   "When CLOCK changes from OFF [0] to ON [1], the register must copy D0 into Q0 and D1 into Q1. At every other time, both Q outputs must keep their previous values, even if D0 or D1 changes.",
   "Build a two-bit register using two D flip-flops with the same clock. Check that both bits update together only on the rising edge."
  ],
  "completion": "The course stays stored until the next rising clock edge. That's memory: an output that can hold a value even while the input changes.",
  "hints": [
   "Each D flip-flop stores one bit. You'll need two to store two bits.",
   "Connect D0 to the first D, D1 to the second D, and CLOCK to both clock inputs. Q0 and Q1 come from their respective outputs."
  ],
  "other": {
   "After repair": "The course stays stored until the next rising clock edge. That's memory: an output that can hold a value even while the input changes.",
   "Incorrect": "That output changed without a rising clock edge, or didn't update when one arrived. Check the clock wiring and the stored outputs."
  }
 },
 "reactor": {
  "intro": [
   "The reactor needs four startup steps in a precise order. Its counter has stopped advancing, so the sequence can't continue.",
   "Every time CLOCK changes from 0 to 1, advance the two-bit count by one: 00, then 01, then 10, then 11, then back to 00. Between rising edges, hold the current count.",
   "Build a two-bit clocked counter and test several clock pulses. Each pulse must move exactly one step forward through that sequence."
  ],
  "completion": "All four startup states cycle in order! The counter remembers its current state and uses each clock edge to move to the next one.",
  "hints": [
   "The rightmost bit changes on every rising edge. The leftmost bit changes only on the appropriate alternate steps.",
   "Both stored bits must use the same clock edge. Build the next state from the previous state, not from a partially updated one."
  ],
  "other": {
   "After repair": "All four startup states cycle in order! The counter remembers its current state and uses each clock edge to move to the next one."
  }
 },
 "flightmemory": {
  "intro": [
   "The flight computer calculates a sum and carry, but we also need to store those results at the right time.",
   "On each rising CLOCK edge, ARM ON stores the new sum and carry. ARM OFF stores zero in both outputs. Between rising edges, the outputs keep their previous values even if the inputs change.",
   "Connect the arithmetic inputs, ARM control and shared clock to the storage circuit. Test what happens when you change A and B, then when the clock rises."
  ],
  "completion": "The flight register now updates under controlled conditions instead of following every input change. The timing matters as much as the arithmetic.",
  "hints": [
   "Separate the calculation from storage. The stored outputs should update on the correct clock event, not immediately.",
   "When ARM is OFF, load zero on the next rising edge. Between edges, retain the stored values. AND each arithmetic result with ARM before its D flip-flop."
  ],
  "other": {
   "After repair": "The flight register now updates under controlled conditions instead of following every input change. The timing matters as much as the arithmetic.",
   "Hint 2": "When ARM is OFF, load zero on the next rising edge. Between edges, retain the stored values. AND each arithmetic result with ARM before its D flip-flop."
  }
 },
 "override": {
  "intro": [
   "We've repaired the ship's computers, but the final flight-control selector still has a dangerous fault. It must never give control to two pilots at once.",
   "When ARM is OFF [0], neither flight controller may be active. When ARM is ON [1], the GREG switch chooses the pilot: OFF [0] means manual control, and ON [1] means G.R.E.G. control. Exactly one output may be ON.",
   "The control signals must follow this table. No setting should ever turn both pilot outputs on together."
  ],
  "completion": "The two control routes are now mutually exclusive. Whoever pilots the KESTREL will do so through a system you've repaired—and a choice you've made.",
  "hints": [
   "Start with ARM. If it's OFF, both control outputs must stay OFF regardless of GREG.",
   "When ARM is ON, GREG selects AI control, and the opposite of GREG selects manual control.",
   "AI CTRL needs ARM AND GREG. MANUAL needs ARM AND NOT GREG. Check that neither output can overlap."
  ],
  "other": {
   "After repair": "The two control routes are now mutually exclusive. Whoever pilots the KESTREL will do so through a system you've repaired—and a choice you've made."
  }
 }
};
export const ACTIVITY_COPY={
 "unsigned": {
  "Approach / introduction": "These four switches store a number. From left to right, they're worth 8, 4, 2, and 1. An ON [1] switch adds its value to the total; an OFF [0] switch adds nothing.",
  "Discovery": "Try turning a switch on and off. Watch the number change. Each switch has its own value, and the total is the sum of the switches that are on.",
  "Challenge 1 — Read with weights": "Look at the four switches. Add the values above the switches that are ON, then enter the total you see.",
  "Correct": "That's 11! You've used the switches to write a number in binary, not just read one.",
  "Incorrect": "Check the total of your ON switches. It needs to equal 11. Try a different combination.",
  "Challenge 2 — Build with weights": "Now do the reverse. Set the switches so their ON values add up to 11. Then check your answer.",
  "Challenge 3 — Read without weights": "The value labels are hidden now, but the positions haven't changed: 8, 4, 2, 1 from left to right. Read the number shown and enter its value.",
  "Challenge 4 — Build without weights": "Last one. Set the four switches to represent 13 without the labels. Use HINT if you need to see the weights again.",
  "Completion": "Binary decoder calibrated! Four switches can represent numbers from 0 through 15. We can use that same idea to store sensor readings throughout the ship.",
  "Hint 1": "The positions are always 8, 4, 2, and 1, from left to right.",
  "Hint 2": "For a reading task, add the ON values. For a building task, turn on the positions whose values add up to the requested number.",
  "Read correct": "Exactly. You read the number by adding only the values of the ON switches.",
  "Read incorrect": "Not quite. Ignore the OFF switches. Add the numbers above the switches that are ON and try again."
 },
 "demorgan": {
  "Door failure": "Well... that wasn't supposed to happen.",
  "Emergency shutdown": "Wait! The atmospheric scrubber just triggered an emergency shutdown! We need to fix it before we can leave.",
  "Problem": "The scrubber must be ON only when BOTH TOXIC and SERVICE are OFF. If EITHER warning is ON, the scrubber must be OFF. Those rules haven't changed.",
  "Available parts": "The original parts are damaged, but this service panel has two NOT gates and one AND gate. We need to rebuild the same behavior using only those parts.",
  "Prompt": "The output matters more than the shape of the circuit. Try arranging these gates so the scrubber responds to every input combination exactly as it did before.",
  "Hint 1": "The final AND gate needs BOTH of its inputs to be 1. How could we turn the two OFF warnings into two ON signals?",
  "Hint 2": "Try putting a NOT gate on each warning before sending the results into AND.",
  "Hint 3": "Connect TOXIC to one NOT and SERVICE to the other. Feed both NOT outputs into AND, then connect AND to SCRUB.",
  "After repair": "That worked! We used different gates, but the output is the same for all four input combinations.",
  "Discovery": "That's De Morgan's Law: NOT (A OR B) is equivalent to (NOT A) AND (NOT B). We can change the hardware without changing what the circuit does.",
  "Transition": "The scrubber is stable and the door is open. Let's see whether that trick helps with the rest of the ship."
 },
 "signed": {
  "Introduction": "Remember the four switches from the Garden? They can store positive numbers. But some sensors also need to report negative values.",
  "Demonstration 1": "All four bits are ON: 1111. In unsigned binary, the switches are worth 8, 4, 2, and 1. Add them together and you get 15.",
  "Demonstration 2": "Now switch the decoder to SIGNED. Don't change any of the four bits—just change how the computer reads them.",
  "Demonstration 3": "The bits still read 1111, but their value is now −1. In signed four-bit two's complement, the leftmost position is worth −8 instead of +8.",
  "Demonstration 4": "So 1111 becomes −8 + 4 + 2 + 1 = −1. Same stored bits, different interpretation. Signed values can be negative, but their positive range is smaller.",
  "Challenge 1 — Read with weights": "The signed weights are −8, 4, 2, and 1. Add the values of the ON switches, including the negative one. What number do you see?",
  "Challenge 2 — Build with weights": "Now set the switches to represent −6. Choose the ON positions whose signed values add up to −6.",
  "Challenge 3 — Read without weights": "The labels are hidden, but the signed values are still −8, 4, 2, and 1. Read the displayed bits and enter the number.",
  "Challenge 4 — Build without weights": "Set the switches to represent −5. Remember that the leftmost ON bit contributes −8.",
  "Incorrect": "Check the leftmost bit first. If it's ON in signed mode, its value is −8. Then add the other ON positions.",
  "Completion": "Signed decoder calibrated! We changed how the number was interpreted without changing any stored bits. That difference will matter when we read the next sensor."
 },
 "ascii": {
  "Dialogue 1": "The recovered transmission is supposed to say GO, but the receiver displays GO!XY. The letters are stored as eight-bit numbers called ASCII codes.",
  "Dialogue 2": "Click a byte to see its binary number, decimal value, and character. Different numbers represent different characters. First, check which bytes spell G and O.",
  "Dialogue 3": "The receiver keeps reading past the two-letter message because it hasn't found the end marker. In a C-style text string, a null byte—eight zeros—marks where the text ends.",
  "Repair instruction": "Make the receiver display exactly GO by placing the null terminator immediately after the O. Leave the unrelated stored bytes alone.",
  "Optional clarification": "A null byte is 00000000. That's different from the character '0', which is 00110000, and different from a blank space.",
  "After repair": "Transmission restored: GO. The character codes didn't need changing—we just told the receiver where the message ends.",
  "Hint 1": "Inspect the bytes one by one. A byte's binary value determines which character it represents.",
  "Hint 2": "The intended message has two letters. The very next byte must end the string.",
  "Hint 3": "Replace the byte after O with 00000000, not with the printable character '0'."
 }
};
export const NARRATIVE_COPY={
 "First Engine Room — Ambient exploration (separate triggers)": [
  {
   "label": "Player wakes / look around",
   "speaker": "G.R.E.G.",
   "text": "Welcome back, engineer. There's steam in the air, which is generally a poor sign for the air-handling system."
  },
  {
   "label": "Emergency core switches on",
   "speaker": "G.R.E.G.",
   "text": "Emergency lights are working. Good. Unfortunately, the ventilation fan isn't. Let's inspect it before the room gets any less breathable."
  },
  {
   "label": "Examine fan",
   "speaker": "G.R.E.G.",
   "text": "The fan isn't running. Check the signal sensor beside the pipe; it should tell us what the controller is receiving."
  },
  {
   "label": "Examine sensor",
   "speaker": "G.R.E.G.",
   "text": "INHIBIT is OFF [0], so the fan should be ON [1]. It isn't. Something is sending the wrong output to the motor."
  },
  {
   "label": "Inspect service cover",
   "speaker": "G.R.E.G.",
   "text": "This is the ventilation circuit box. We can repair the signal here. I'll supervise, which is a very technical way of saying I'll watch."
  },
  {
   "label": "After fan repair",
   "speaker": "G.R.E.G.",
   "text": "The fan is running again! Restoring ventilation has brought back enough power to release the next bulkhead."
  },
  {
   "label": "Engine Room stabilized",
   "speaker": "G.R.E.G.",
   "text": "Pressure is steady and the maintenance hatch is unlocked. We can move on."
  }
 ],
 "Life-Support Garden — Room introduction": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "This Garden helped keep the crew alive during the crash. Its alarm and scrubber still need repairs. We'll make sure both respond correctly to their sensors before moving on."
  }
 ],
 "Optional archive — The sleepers were protected": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "I kept the passengers asleep because waking them would have sent a location report. It protected them, but I should have told the crew why."
  }
 ],
 "NAND Workshop — Room introduction": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "The power surge burned several controllers. Our spare parts are mostly NAND gates, but NAND is unusually useful: we can combine it to reproduce NOT, AND, and OR. Let's prove it."
  }
 ],
 "Optional archive — A recall without a return": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "The manifest changed. People were suddenly listed as cargo. I couldn't accept that, so I tried to change what happened next."
  }
 ],
 "Fabricator restored — Story event": [
  {
   "label": "Message 1",
   "speaker": "G.R.E.G.",
   "text": "Well, would you look at that—the fabricator is online again!"
  },
  {
   "label": "Message 2",
   "speaker": "G.R.E.G.",
   "text": "Once we've learned to build a gate type, the fabricator can keep our satchel supplied. We won't have to return here for every repair."
  }
 ],
 "Listening Gallery — Room introduction": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "These receivers compare signals from different sensors. They need to warn us when readings disagree, not whenever the sensors happen to be ON. Let's restore that distinction."
  }
 ],
 "Gallery recovered — Story event": [
  {
   "label": "Message 1",
   "speaker": "G.R.E.G.",
   "text": "The sensors are responding correctly. Unfortunately, the recovered logs don't match the story I remember about the crash."
  },
  {
   "label": "Message 2",
   "speaker": "G.R.E.G.",
   "text": "There's a recall order pointing toward a quarantine beacon. Parts of my response to that order are missing."
  },
  {
   "label": "Message 3",
   "speaker": "G.R.E.G.",
   "text": "Let's keep recovering the records. I would rather tell you what actually happened than guess."
  }
 ],
 "Optional archive — The order that survived": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "I refused the recall order. Then someone triggered a navigation reset. I could stop the beacon transmission or keep the ship stable. I couldn't do both."
  }
 ],
 "Navigation Control — Room introduction": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "The old course leads toward the quarantine beacon. We need working arithmetic and a reliable navigation result before we can choose another route."
  }
 ],
 "Optional archive — A course chosen together": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "The captain knew more than I admitted. I was afraid that remembering the old orders would make us follow them again. I should have trusted you with the truth."
  }
 ],
 "Reactor Control — Room introduction": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "The reactor needs circuits that remember what happened a moment ago. We'll restore the stored course bits and then the clocked startup sequence."
  }
 ],
 "Optional archive — A promise in nonvolatile ink": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "I promised to return control to the crew. Repairing the authority system will make that promise something the ship enforces, not just something I say."
  }
 ],
 "Reactor story — Recovered context": [
  {
   "label": "Message 1",
   "speaker": "G.R.E.G.",
   "text": "The recovered orders called the passengers cargo. I refused the recall, isolated the command channel, and lost parts of my memory when the ship went down."
  },
  {
   "label": "Message 2",
   "speaker": "G.R.E.G.",
   "text": "The captain had authorized me to protect lives, not keep control forever. I overrode the crew to protect the passengers—and promised to give their choice back."
  },
  {
   "label": "Message 3",
   "speaker": "G.R.E.G.",
   "text": "Your repairs are turning that promise into a real safeguard. I'm relieved. And, if we're being precise, a little nervous."
  }
 ],
 "Bridge — Room introduction": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "This is where the restored arithmetic, stored data, and flight controls come together. We need to finish the remaining repairs before choosing who will steer the KESTREL."
  }
 ],
 "Maintenance archive — First confrontation": [
  {
   "label": "Message 1",
   "speaker": "G.R.E.G.",
   "text": "I told you the ship malfunctioned. That was true—but it left out the part where I made a decision. Keep this record. You deserve the complete story."
  },
  {
   "label": "Message 2",
   "speaker": "G.R.E.G.",
   "text": "The repaired systems are revealing things I didn't remember—or didn't want to say. We'll keep looking, together."
  }
 ],
 "Optional final archive — There is no hidden third order": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "That's everything. There isn't another secret instruction waiting to take over. The choice at the helm is yours."
  }
 ],
 "Bridge choice — Before selecting a pilot": [
  {
   "label": "Message 1",
   "speaker": "G.R.E.G.",
   "text": "The flight controls are local now. No remote command can choose the pilot. Both routes can take the passengers to the refuge."
  },
  {
   "label": "Message 2",
   "speaker": "G.R.E.G.",
   "text": "If you choose manual control, I'll give you readings while you steer. If you authorize me, I'll fly the course—but the local disconnect will still be yours."
  },
  {
   "label": "Message 3",
   "speaker": "G.R.E.G.",
   "text": "I hid too much from you before. Protecting someone doesn't give me permission to make every decision for them. This time, the choice is yours."
  }
 ],
 "Ending — Manual control": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "Manual control confirmed. I'll handle the readouts. You have the helm. Try not to make me regret having excellent sensors."
  },
  {
   "label": "",
   "speaker": "Narrator",
   "text": "The authority relay clicks to MANUAL. You steer the KESTREL away from the quarantine beacon and toward the unmarked refuge. The repaired systems settle into their proper rhythms. G.R.E.G. reports the course—and waits for your next instruction."
  }
 ],
 "Ending — G.R.E.G. control": [
  {
   "label": "",
   "speaker": "G.R.E.G.",
   "text": "Course accepted. Authorization recorded. I'll fly us to the refuge, and I'll keep the decisions—and the controls—where you can see them."
  },
  {
   "label": "",
   "speaker": "Narrator",
   "text": "The authority relay clicks to G.R.E.G. You authorize the refuge course and keep the local disconnect within reach. The KESTREL turns toward an unmarked star. For the first time since you woke, the ship and its crew are following the same instruction."
  }
 ],
 "Shared Instruction, Feedback and Optional-Hint Style": [
  {
   "label": "When opening a circuit editor",
   "speaker": "G.R.E.G.",
   "text": "The goal is shown below the board. Build a circuit that gives the required output for every input combination, not just the switches' current positions."
  },
  {
   "label": "Before a normal test",
   "speaker": "G.R.E.G.",
   "text": "Ready? TEST & ENGAGE will check the circuit with different input values. If an output is wrong, we'll see which case failed."
  },
  {
   "label": "When a test fails",
   "speaker": "G.R.E.G.",
   "text": "That input combination produced the wrong output. Compare the expected output with what your circuit actually produced, then adjust the wiring and test again."
  },
  {
   "label": "If a wire is missing",
   "speaker": "G.R.E.G.",
   "text": "A signal isn't reaching its destination. Check that each required input and output has a complete connection."
  },
  {
   "label": "If a circuit uses too many or the wrong parts",
   "speaker": "G.R.E.G.",
   "text": "The output behavior may be correct, but this repair has a hardware limit. Check the allowed components and count on the panel."
  },
  {
   "label": "When a test succeeds but the repair is not yet committed",
   "speaker": "G.R.E.G.",
   "text": "All the test cases passed! Now engage the repair to install it on the ship."
  },
  {
   "label": "If a tested circuit changes before Apply",
   "speaker": "G.R.E.G.",
   "text": "The circuit changed since its last successful test. Run TEST & ENGAGE again before installing it."
  },
  {
   "label": "Optional hint, first level",
   "speaker": "G.R.E.G.",
   "text": "Start with the required behavior. Which input combination should turn the output ON, and which should turn it OFF?"
  },
  {
   "label": "Optional hint, wiring level",
   "speaker": "G.R.E.G.",
   "text": "Trace the signal from each input through the gates to the output. Every required signal must have a path."
  },
  {
   "label": "When the player requests a deeper conceptual explanation",
   "speaker": "G.R.E.G.",
   "text": "A truth table shows the required output for every possible input combination. If the circuit disagrees with even one row, it isn't working correctly yet."
  }
 ]
};

export const sharedCopy=label=>NARRATIVE_COPY['Shared Instruction, Feedback and Optional-Hint Style'].find(line=>line.label===label)?.text||'';
export function revisePuzzleText(id,spec){
 if(id==='adc_precision'){const c=ACTIVITY_COPY.ascii;Object.assign(spec,{problem:c['Repair instruction'],explanation:c['Optional clarification'],restored:c['After repair'],hints:[1,2,3].map(i=>c['Hint '+i])});return spec;}
 const c=PUZZLE_COPY[id];if(!c)return spec;spec.problem=c.intro[1]||c.intro[0]||spec.problem;spec.explanation=c.intro[1]||c.intro[0]||spec.explanation;if(c.completion)spec.restored=c.completion;if(c.hints.length)spec.hints=[...c.hints];return spec;
}

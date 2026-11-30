window.LANES = [
    {
        name: "Lane 1 - Very Easy",
        sub: "Basic logic gates and half-adders",
        qs: [
            { t: "circuit", gate: "AND", initial: [0, 0], target: 1, q: "Set inputs A and B so the AND gate outputs 1 to open the lane signal barrier.", why: "An AND gate outputs 1 only when A = 1 and B = 1." },
            { t: "mc", q: "An AND gate receives two inputs: A = 1 and B = 0. What is the output?", o: ["1", "0", "2"], a: 1, why: "An AND gate outputs 1 only when both inputs are 1, so 1 · 0 = 0." },
            { t: "circuit", gate: "NOT", initial: [1], target: 1, q: "Toggle input A so the NOT gate outputs 1 to open the lane signal barrier.", why: "A NOT gate inverts its input, so NOT 0 = 1 (and NOT 1 = 0)." },
            { t: "adder", kind: "half", inputs: { A: 0, B: 1 }, labels: ["Sum", "Carry-out"], ans: [1, 0], q: "A half-adder receives A = 0 and B = 1. Set the Sum and Carry-out output latches to unlock the lane barrier.", why: "Sum = A ⊕ B = 1, and Carry-out = A · B = 0." }
        ]
    },
    {
        name: "Lane 2 - Easy",
        sub: "Bitwise XOR, truth tables, and half-adders",
        qs: [
            { t: "fill", q: "A 6-bit XOR gate receives A = 101001 and B = 100101. Click each blank to compute every output bit of A ⊕ B.", table: { h: ["Signal", "B5", "B4", "B3", "B2", "B1", "B0"], r: [["A", 1, 0, 1, 0, 0, 1], ["B", 1, 0, 0, 1, 0, 1], ["A ⊕ B", "?", "?", "?", "?", "?", "?"]] }, ans: [0, 0, 1, 1, 0, 0], why: "Applying XOR bit by bit gives 101001 ⊕ 100101 = 001100." },
            { t: "mc", q: "Which logic gate is represented by the following truth table?", table: { h: ["A", "B", "Output"], r: [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]] }, o: ["AND", "XOR", "OR", "XNOR"], a: 2, why: "An OR gate outputs 1 whenever at least one input is 1 (only 0, 0 produces 0)." },
            { t: "circuit", gate: "OR", initial: [0, 0], target: 1, q: "Set inputs A and B so the OR gate outputs 1 to open the lane signal barrier.", why: "An OR gate outputs 1 when at least one input is 1." },
            { t: "adder", kind: "half", inputs: { A: 1, B: 1 }, labels: ["Sum", "Carry-out"], ans: [0, 1], q: "A half-adder receives A = 1 and B = 1. Set the Sum and Carry-out output latches to unlock the lane barrier.", why: "In binary, 1 + 1 = 10, so Sum = 0 and Carry-out = 1." }
        ]
    },
    {
        name: "Lane 3 - Medium",
        sub: "Multi-gate circuits, truth tables, and full adders",
        qs: [
            { t: "fill", q: "Complete the truth table below for an XNOR gate. Click each blank to set it to 0 or 1.", table: { h: ["A", "B", "Output"], r: [[0, 0, "?"], [0, "?", 0], [1, 0, "?"], ["?", 1, 1]] }, ans: [1, 1, 0, 1], why: "An XNOR gate outputs 1 when both inputs match." },
            { t: "adder", kind: "full", inputs: { A: 1, B: 0, Cin: 1 }, labels: ["Sum", "Carry-out"], ans: [0, 1], q: "A full-adder receives A = 1, B = 0, and Cin = 1. Set the Sum and Carry-out output latches to unlock the lane barrier.", why: "In binary, 1 + 0 + 1 = 10, so Sum = 0 and Carry-out = 1." },
            { t: "mc", q: "Evaluate the Boolean expression (A · B) + C when A = 1, B = 0, and C = 1.", o: ["0", "2", "1"], a: 2, why: "(1 · 0) + 1 = 0 + 1 = 1." },
            { t: "circuit", gate: "XNOR", initial: [0, 1], target: 1, q: "Set inputs A and B so the XNOR gate outputs 1 to open the lane signal barrier.", why: "An XNOR gate outputs 1 when both inputs are equal." }
        ]
    },
    {
        name: "Lane 4 - Hard",
        sub: "Full adders and Boolean expressions",
        qs: [
            { t: "mc", q: "According to De Morgan's Law, which Boolean expression is equivalent to (A + B)'?", o: ["A' + B'", "A' · B'", "A · B'", "A' · B"], a: 1, why: "By De Morgan's Law, (A + B)' = A' · B'." },
            { t: "adder", kind: "full", inputs: { A: 1, B: 1, Cin: 1 }, labels: ["Sum", "Carry-out"], ans: [1, 1], q: "A full-adder receives A = 1, B = 1, and Cin = 1. Set the Sum and Carry-out output latches to unlock the lane barrier.", why: "In binary, 1 + 1 + 1 = 11, so Sum = 1 and Carry-out = 1." },
            { t: "mc", q: "Evaluate the Boolean expression (A + B') · (B + C) when A = 0, B = 1, and C = 1.", o: ["0", "1", "2"], a: 0, why: "(0 + 0) · (1 + 1) = 0 · 1 = 0." },
            { t: "circuit", gate: "NAND", initial: [1, 1], target: 1, q: "Set inputs A and B so the NAND gate outputs 1 to open the lane signal barrier.", why: "A NAND gate outputs 0 only when both inputs are 1." }
        ]
    },
    {
        name: "Lane 5 - Very Hard",
        sub: "Multi-step circuit analysis and combined adders",
        qs: [
            { t: "adder", kind: "adder2", inputs: { A: "11", B: "11" }, labels: ["Cout (Bit 2)", "S1 (Bit 1)", "S0 (Bit 0)"], ans: [1, 1, 0], q: "A 2-bit ripple-carry adder (half-adder + full-adder) adds A = 11 and B = 11. Set the 3-bit output latches (Cout, S1, S0) to open the lane barrier.", why: "In decimal, 3 + 3 = 6, which is 110 in binary (Cout = 1, S1 = 1, S0 = 0)." },
            { t: "mc", q: "Evaluate the Boolean expression (A + B)' + (A · C) when A = 0, B = 0, and C = 1.", o: ["0", "1", "2"], a: 1, why: "(0 + 0)' + (0 · 1) = 1 + 0 = 1." },
            { t: "circuit", gate: "NOR", initial: [1, 1], target: 1, q: "Set inputs A and B so the NOR gate outputs 1 to open the lane signal barrier.", why: "A NOR gate outputs 1 only when both inputs are 0." },
            { t: "mc", q: "A full-adder has inputs A, B, and Carry-in (Cin). Which Boolean expression represents its Carry-out (Cout)?", o: ["A ⊕ B ⊕ Cin", "A · B · Cin", "(A · B) + (Cin · (A ⊕ B))"], a: 2, why: "A full-adder produces a carry-out when Cout = (A · B) + (Cin · (A ⊕ B))." }
        ]
    }
];

window.REDEMPTION = {
    t: "mc",
    q: "REDEMPTION: Let A = 1000000 and B = 0000011 in binary. What is the sum of A and B in base 10?",
    o: ["6006", "69", "67", "3501"],
    a: 2,
    why: "In base 10, 1000000 = 64 and 0000011 = 3, so 64 + 3 = 67."
};
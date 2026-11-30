'use strict';
// Question variants preserve each item's C operator and learning objective.
// A new attempt gets fresh operands; the result, prompt, and explanation agree.
// Safe integer arithmetic only: we do not evaluate arbitrary C or JavaScript.
const ChuckQuestions = (() => {
    const randint = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const pick = values => values[randint(0, values.length - 1)];
    const numberWords = new Set([
        'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven',
        'eight', 'nine', 'ten', 'eleven', 'twelve', 'true', 'false'
    ]);
    function variant(item) {
        const id = item.id;
        let a, b, q, r, result, prompt, code, teach;
        const n = (min = 2, max = 15) => randint(min, max);
        switch (id) {
            case 'a1':
                a = n();
                b = n();
                result = a + b;
                prompt = `An assembly machine has ${a} units of power and receives ${b} more. Choose the operator that calculates the total.`;
                code = `int power = ${a} ? ${b};`;
                teach = `Addition (+) combines ${a} and ${b}, producing ${result}.`;
                break;
            case 'a2':
                a = n(2, 9);
                b = n(2, 8);
                result = a * b;
                prompt = `Chuck builds ${a} batches containing ${b} gears each. Which operator calculates the total gear count?`;
                code = `int gears = ${a} ? ${b};`;
                teach = `Multiplication (*) combines ${a} groups of ${b} to make ${result} gears.`;
                break;
            case 'a3':
                b = n(2, 8);
                q = n(2, 10);
                a = b * q;
                result = q;
                prompt = `Chuck divides ${a} parts evenly among ${b} bins. Which operator determines the parts per bin?`;
                code = `int eachBin = ${a} ? ${b};`;
                teach = `Integer division (/) splits ${a} into ${b} equal groups, giving ${result} per bin.`;
                break;
            case 'a4':
                a = n(11, 28);
                b = n(2, a - 3);
                result = a - b;
                prompt = `The machine has ${a} bolts and uses ${b}. Choose the operator that calculates the bolts remaining.`;
                code = `int remaining = ${a} ? ${b};`;
                teach = `Subtraction (-) removes ${b} from ${a}, leaving ${result}.`;
                break;
            case 'a5':
                b = n(3, 9);
                q = n(2, 6);
                r = n(1, b - 1);
                a = q * b + r;
                result = r;
                prompt = `Chuck packages ${a} gears into groups of ${b}. Choose the operator that finds the leftover gears.`;
                code = `int leftover = ${a} ? ${b};`;
                teach = `Remainder (%) finds what's left after integer division: ${a} % ${b} = ${result}.`;
                break;
            case 'b1':
                a = n(3, 16);
                b = n(2, 10);
                result = a + b;
                prompt = `Power starts at ${a}. Add ${b} and save the new total in the same variable.`;
                code = `int power = ${a};\npower ? ${b};`;
                teach = `The += operator adds ${b} to ${a} and stores ${result} back in power.`;
                break;
            case 'b2':
                a = n(10, 28);
                b = n(2, a - 2);
                result = a - b;
                prompt = `Chuck has ${a} coolant packs and uses ${b}. Update the stored count using compound assignment.`;
                code = `int packs = ${a};\npacks ? ${b};`;
                teach = `The -= operator subtracts ${b} from ${a} and stores the remaining ${result}.`;
                break;
            case 'b3':
                a = n(2, 9);
                b = n(2, 7);
                result = a * b;
                prompt = `Chuck has ${a} gear bundles. Multiply the stored total by ${b} using compound assignment.`;
                code = `int bundles = ${a};\nbundles ? ${b};`;
                teach = `The *= operator multiplies ${a} by ${b} and stores ${result} back into bundles.`;
                break;
            case 'b4':
                a = n(8, 22);
                b = n(1, 7);
                result = b;
                prompt = `Power currently equals ${a}. Replace that stored value with ${b}, without comparing or adding.`;
                code = `int power = ${a};\npower ? ${b};`;
                teach = `Simple assignment (=) replaces the old value ${a} with ${b}.`;
                break;
            case 'b5':
                b = n(2, 8);
                q = n(2, 10);
                r = n(1, b - 1);
                a = b * q + r;
                result = q;
                prompt = `Chuck stores ${a} supply packs. Divide that stored count by ${b} using compound assignment. Predict the integer result.`;
                code = `int packs = ${a};\npacks ? ${b};`;
                teach = `The /= operator saves the integer quotient of ${a} / ${b}, which truncates to ${result}.`;
                break;
            case 'b6':
                b = n(3, 9);
                q = n(2, 6);
                r = n(1, b - 1);
                a = b * q + r;
                result = r;
                prompt = `Chuck stores ${a} parts. Use compound assignment to keep only the remainder after dividing by ${b}.`;
                code = `int parts = ${a};\nparts ? ${b};`;
                teach = `The %= operator stores the remainder of ${a} divided by ${b}, which is ${result}.`;
                break;
            case 'c1':
                a = n(2, 20);
                result = a + 1;
                prompt = `Charge starts at ${a}. Use the single operator that increases this counter by exactly one.`;
                code = `int charge = ${a};\ncharge?;`;
                teach = `Postfix ++ increments charge from ${a} to ${result}.`;
                break;
            case 'c2':
                a = n(3, 20);
                result = a - 1;
                prompt = `Heat starts at ${a}. Use the single operator that decreases this counter by exactly one.`;
                code = `int heat = ${a};\nheat?;`;
                teach = `Postfix -- decrements heat from ${a} to ${result}.`;
                break;
            case 'c3':
            case 'c4':
                a = n(2, 20);
                result = a + 1;
                prompt = `Count starts at ${a}. Use PREFIX increment and predict snapshot, explaining that count updates before its value is stored.`;
                code = `int count = ${a};\nint snapshot = ?count;`;
                teach = `Prefix ++count first raises count to ${result}, then assigns ${result} to snapshot.`;
                break;
            case 'c5':
                a = n(2, 20);
                result = a;
                prompt = `Count starts at ${a}. Use POSTFIX increment and predict snapshot. Explain the final count too.`;
                code = `int count = ${a};\nint snapshot = count?;`;
                teach = `Postfix count++ assigns the original ${a} to snapshot, then raises count to ${a + 1}.`;
                break;
            case 'c6':
                a = n(3, 20);
                result = a - 1;
                prompt = `Count starts at ${a}. Use PREFIX decrement and predict snapshot, explaining the updated count.`;
                code = `int count = ${a};\nint snapshot = ?count;`;
                teach = `Prefix --count reduces count to ${result} before assigning ${result} to snapshot.`;
                break;
            case 'c7':
                a = n(3, 20);
                result = a;
                prompt = `Count starts at ${a}. Use POSTFIX decrement and predict snapshot, explaining the final count.`;
                code = `int count = ${a};\nint snapshot = count?;`;
                teach = `Postfix count-- assigns the original ${a} to snapshot, then lowers count to ${a - 1}.`;
                break;
            case 'd1':
                b = n(3, 12);
                a = b + pick([-3, -1, 0, 1, 3]);
                result = Number(a >= b);
                prompt = `A sensor passes when its reading is at least ${b}, INCLUDING equality. Its reading is ${a}. Select the correct test and predict ready (1 or 0).`;
                code = `int ready = ${a} ? ${b};`;
                teach = `>= includes equality. ${a} >= ${b} evaluates to ${result} (${result ? 'true' : 'false'}).`;
                break;
            case 'd2':
                b = n(2, 14);
                a = b + pick([-2, 0, 0, 2]);
                result = Number(a === b);
                prompt = `A scanner checks whether a measured bolt count of ${a} is exactly the target of ${b}, without modifying either value.`;
                code = `int bolts = ${a};\nint pass = bolts ? ${b};`;
                teach = `== tests equality without assignment. ${a} == ${b} evaluates to ${result}.`;
                break;
            case 'd3':
                b = n(4, 14);
                a = b + pick([-3, -1, 0, 1, 3]);
                result = Number(a > b);
                prompt = `A warning activates ONLY for readings strictly above ${b}, not when equal. The reading is ${a}. Predict tooHot.`;
                code = `int tooHot = ${a} ? ${b};`;
                teach = `> is strictly greater than. ${a} > ${b} evaluates to ${result}.`;
                break;
            case 'd4':
                b = n(3, 15);
                a = b + pick([-3, -1, 0, 0, 2]);
                result = Number(a !== b);
                prompt = `The scanner reads ${a} bolts while the target is ${b}. Flag a mismatch whenever the values are different.`;
                code = `int mismatch = ${a} ? ${b};`;
                teach = `!= tests inequality. ${a} != ${b} evaluates to ${result}.`;
                break;
            case 'd5':
                b = n(4, 14);
                a = b + pick([-3, -1, 0, 1, 3]);
                result = Number(a < b);
                prompt = `A low-pressure warning requires a reading strictly BELOW ${b}, excluding equality. The current reading is ${a}.`;
                code = `int low = ${a} ? ${b};`;
                teach = `< means strictly less than. ${a} < ${b} evaluates to ${result}.`;
                break;
            case 'd6':
                b = n(4, 14);
                a = b + pick([-3, -1, 0, 1, 3]);
                result = Number(a <= b);
                prompt = `A safety limit accepts values of ${b} or below, INCLUDING equality. The reading is ${a}.`;
                code = `int safe = ${a} ? ${b};`;
                teach = `<= includes equality. ${a} <= ${b} evaluates to ${result}.`;
                break;
            case 'e1':
            case 'e4':
                a = pick([0, 1, 2, 3]);
                b = pick([0, 1, 4]);
                result = Number(a !== 0 && b !== 0);
                prompt = `The reactor requires BOTH the key signal (${a}) and power signal (${b}) to be nonzero. Choose the logical operator and predict activate.`;
                code = `int hasKey = ${a}, power = ${b};\nint activate = hasKey ? power;`;
                teach = `Logical AND (&&) requires both signals to be nonzero. ${a} && ${b} evaluates to ${result}.`;
                break;
            case 'e2':
            case 'e5':
                a = pick([0, 1, 2, 3]);
                b = pick([0, 0, 1, 5]);
                result = Number(a !== 0 || b !== 0);
                prompt = `The relay starts if EITHER the main power (${a}) OR backup supply (${b}) is nonzero. Predict active.`;
                code = `int power = ${a}, backup = ${b};\nint active = power ? backup;`;
                teach = `Logical OR (||) needs at least one nonzero input. ${a} || ${b} evaluates to ${result}.`;
                break;
            case 'e3':
                a = pick([0, 0, 1, 2, 5]);
                result = Number(a === 0);
                prompt = `The alarm currently stores ${a}. Use logical NOT to invert its truth value and predict safe.`;
                code = `int alarm = ${a};\nint safe = ?alarm;`;
                teach = `Logical NOT (!) turns zero into 1 and any nonzero input into 0. !${a} is ${result}.`;
                break;
            case 'e6':
                a = pick([-5, -2, 3, 6, 9]);
                result = 0;
                prompt = `The alarm stores the nonzero value ${a}. Apply logical NOT and predict safe.`;
                code = `int alarm = ${a};\nint safe = ?alarm;`;
                teach = `Logical NOT (!) treats ${a} as true because it is nonzero, so !${a} is 0.`;
                break;
            default:
                // Unknown future challenge: preserve its original authored C example.
                return { ...item };
        }
        // The old fixed answers are not valid keywords for a randomized problem.
        // Retain only operation/mechanism keywords; the numeric result has its own field.
        const terms = item.terms.filter(term => !/^[-+]?\d+$/.test(term) && !numberWords.has(term.toLowerCase()));
        return {
        ...item,
        prompt,
        code,
        outcome: String(result),
        teach: `${teach} The expression result is ${result}.`,
        terms
    };
    }
    // Save only fields that vary, not the original item metadata or its coordinates.
    function snapshot(item) {
        return {
            prompt: item.prompt,
            code: item.code,
            outcome: item.outcome,
            teach: item.teach,
            terms: item.terms
        };
    }
    function validSnapshot(value) {
        return !!value && typeof value.prompt === 'string' &&
            typeof value.code === 'string' && /^-?\d+$/.test(String(value.outcome)) &&
            typeof value.teach === 'string' && Array.isArray(value.terms);
    }
    return { variant, snapshot, validSnapshot };
})();

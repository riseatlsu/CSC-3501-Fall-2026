/* Bitbound's untimed lessons. Classic-script API; no DOM or game-state dependencies. */
(function (root) {
  "use strict";

  const kinds = Object.freeze([
    "digits", "encodeSmall", "decodeSmall", "encode", "decode", "missing", "addition",
    "unsignedRange", "twos", "signedDecode", "signedPositive", "signedRange", "fraction",
    "normalize", "exponent", "fractionField", "sign", "ieee", "parity",
    "placeValue", "bitCount", "unsignedCompare", "signedCompare", "signedAdd", "fractionDecode"
  ]);

  const journal = Object.freeze([
    { id: "digits", title: "Two symbols, many possibilities", text: "Binary is base 2: its only digits are 0 and 1. Each place is worth twice the place to its right. In eight bits, the weights are 128, 64, 32, 16, 8, 4, 2, 1." },
    { id: "encodeSmall", title: "Your first eight bits", text: "To encode a nonnegative integer, choose place values that add to it. Put 1 in those places and 0 elsewhere. For example, 5 = 4 + 1, so its eight-bit representation is 00000101. Leading zeroes are required when a width is given." },
    { id: "decodeSmall", title: "Reading binary", text: "Add only the weights under the 1 bits. For example, 00001010 = 8 + 2 = 10. Leading zeroes do not change the value." },
    { id: "encode", title: "Unsigned encoding", text: "Eight unsigned bits hold 0 through 255. Work from 128 down to 1: take a weight if it fits in the remainder, then subtract it. Write all eight bits, including leading zeroes." },
    { id: "decode", title: "Unsigned place values", text: "Unsigned bits have weights 128, 64, 32, 16, 8, 4, 2, 1. Thus 10000001 is 129 when unsigned. The same bits may mean something different in a signed format: always read the question's interpretation." },
    { id: "missing", title: "Recovering a missing bit", text: "Add the weights of the visible 1 bits. Compare that subtotal with the required decimal value. The missing bit is 1 if its weight makes up the difference, otherwise 0." },
    { id: "addition", title: "Binary addition and carry", text: "Add from right to left. 0 + 0 = 0; 0 + 1 = 1; 1 + 1 = binary 10, so write 0 and carry 1. With a carry, 1 + 1 + 1 = binary 11. Two eight-bit unsigned numbers may need nine result bits. The requested width includes the carry: do not discard it." },
    { id: "unsignedRange", title: "Unsigned range", text: "With n bits there are 2^n patterns. Unsigned values start at 0 and end at 2^n − 1. Eight bits therefore represent 0 through 255, not 1 through 256." },
    { id: "twos", title: "Making a negative number", text: "For an eight-bit negative integer, write the positive magnitude in eight bits, flip every bit, then add 1, keeping eight bits. For −5: 00000101 → 11111010 → 11111011. For −128, the magnitude step is the unsigned pattern 10000000; 128 itself is not a positive signed eight-bit value. The magnitude and inversion steps each earn partial credit independently. A correct final encoding earns full credit even if the working fields are empty." },
    { id: "signedDecode", title: "Reading two's complement", text: "In eight-bit two's complement the leftmost bit has weight −128; the other weights stay 64, 32, 16, 8, 4, 2, 1. Alternatively, read the pattern as unsigned and subtract 256 if the first bit is 1. Thus 11111111 is −1, not −127." },
    { id: "signedPositive", title: "Positive signed integers", text: "Positive eight-bit two's-complement values use ordinary binary with a leading 0. For example, +9 is 00001001. Positive signed values cannot exceed 127 because the leftmost bit is the sign-weight bit." },
    { id: "signedRange", title: "Signed range", text: "An n-bit two's-complement integer ranges from −2^(n−1) through 2^(n−1) − 1. Eight bits hold −128 through 127. There is one zero; this is why the negative side has one extra value." },
    { id: "fraction", title: "Binary fractions", text: "After the binary point, weights are 1/2, 1/4, 1/8, 1/16, and so on. For example, 0.625 = 0.101₂ because 1/2 + 1/8 = 0.625. Leading integer zeroes and trailing fractional zeroes do not change a value: 00.1010 is equivalent to 0.101. Enter binary digits and a point, not a decimal fraction or a fraction slash." },
    { id: "normalize", title: "Normalize before storing", text: "A positive normal binary value is written 1.fraction × 2^e. Move the point until exactly one 1 is to its left. Moving left gives a positive exponent; moving right gives a negative exponent. For example, 101.01 = 1.0101 × 2^2. Both the significand and its matching decimal exponent must be correct; an equivalent but unnormalized pair is not accepted." },
    { id: "exponent", title: "The exponent's bias", text: "IEEE 754 binary32 stores a normal number's exponent as e + 127 in an eight-bit unsigned field. For 1.0101 × 2^2, store 129 = 10000001. This field is biased unsigned binary, not two's complement." },
    { id: "fractionField", title: "The hidden leading one", text: "Normal binary32 values always begin with a normalized 1, so that leading 1 is implicit, not stored. Store only the bits after the point, padding on the right to exactly 23 bits. For 1.0101, the fraction field is 01010000000000000000000." },
    { id: "sign", title: "IEEE sign bit", text: "The sign field is one bit: 0 for a positive value, 1 for a negative value. The exponent and fraction describe the magnitude. IEEE floating point is not a two's-complement encoding of the entire number." },
    { id: "ieee", title: "Assembling binary32", text: "IEEE 754 single precision has 1 sign bit, 8 biased-exponent bits, and 23 fraction bits, in that order. For −5.25: sign 1, exponent 10000001, fraction 01010000000000000000000. A normal value is (−1)^sign × (1.fraction) × 2^(storedExponent−127). These lessons use finite normal values with simple, exactly representable binary fractions; rounding, subnormals, infinity, and NaN are outside the campaign. Sign, exponent, and fraction earn 20%, 40%, and 40% credit independently." },
    { id: "parity", title: "Detection is not location", text: "Even parity adds a bit so the total number of 1 bits is even. An odd number of flipped bits makes the parity check fail; an even number of flips can pass undetected. A parity bit alone cannot identify which bit changed or repair it. These challenges provide a trusted backup and guarantee exactly one changed data bit, so compare the two packets to locate it. Number data bits 1 through 8 from left to right; the parity bit is separate." }
  ].map(function (entry) { return Object.freeze(entry); }));

  function bits(value, width) {
    return value.toString(2).padStart(width, "0");
  }

  // Explicit endianness makes this independent of the host CPU's byte order.
  function floatBits(value) {
    if (typeof value !== "number") throw new TypeError("floatBits expects a number.");
    const view = new DataView(new ArrayBuffer(4));
    view.setFloat32(0, value, false);
    const encoded = view.getUint32(0, false).toString(2).padStart(32, "0");
    return { sign: encoded.slice(0, 1), exponent: encoded.slice(1, 9), fraction: encoded.slice(9), bits: encoded };
  }

  function binaryValue(value) {
    // All generated values are dyadic fractions: Number's base-2 output is exact.
    return value.toString(2);
  }

  function weightsExplanation(value) {
    const weights = [128, 64, 32, 16, 8, 4, 2, 1].filter(function (weight) { return (value & weight) !== 0; });
    return weights.length ? weights.join(" + ") + " = " + value : "No bits are set, so the value is 0";
  }

  function generate(kind, rng) {
    if (!kinds.includes(kind)) throw new RangeError("Unknown lesson kind: " + kind);
    if (rng === undefined) rng = Math.random;
    function integer(min, max) {
      const random = rng();
      if (!(random >= 0 && random < 1) || typeof random !== "number") {
        throw new RangeError("The random source must return a number in [0, 1).");
      }
      return min + Math.floor(random * (max - min + 1));
    }
    function field(key, label, width) {
      const result = { key: key, label: label };
      if (width !== undefined) {
        result.width = width;
        result.placeholder = width + (width === 1 ? " bit" : " bits");
      }
      return result;
    }
    function single(title, prompt, expected, explanation, hint, width, extra) {
      return Object.assign({
        kind: kind, concept: kind, title: title, prompt: prompt,
        fields: [field("answer", width === undefined ? "Your answer" : "Binary answer", width)],
        expected: { answer: String(expected) }, explanation: explanation, hint: hint
      }, extra || {});
    }

    if (kind === "digits") {
      return single("The binary alphabet", "Which two digits are allowed in binary? Enter both digits, separated by a comma.", "0,1",
        "Binary uses only 0 and 1. A place is either off (0) or on (1); the digit 2 requires the next place, as 10.",
        "Binary is base 2, and its digits start at zero.");
    }
    if (["encodeSmall", "decodeSmall", "encode", "decode"].includes(kind)) {
      const value = integer(0, kind.endsWith("Small") ? 15 : 255);
      const encoded = bits(value, 8);
      const encode = kind.startsWith("encode");
      return single(encode ? "Inscribe eight bits" : "Read the unsigned rune",
        encode ? "Write decimal " + value + " as an unsigned binary number using exactly 8 bits."
          : "What decimal unsigned value does " + encoded + " represent?",
        encode ? encoded : value, encoded + " means " + weightsExplanation(value) + ".",
        "Use the weights 128, 64, 32, 16, 8, 4, 2, 1; add the ones you select.", encode ? 8 : undefined,
        { value: value, binary: encoded });
    }
    if (kind === "placeValue") {
      const value = integer(0, 255);
      const binary = bits(value, 8);
      const position = integer(1, 8);
      const marked = binary.slice(0, position - 1) + "[" + binary[position - 1] + "]" + binary.slice(position);
      const weight = Math.pow(2, 8 - position);
      return single("Weigh a rune position", "In unsigned " + marked + ", what is the decimal place weight of the bracketed bit (position " + position + " from the left)? Give the weight, whether the bit is 0 or 1.",
        weight, "Position " + position + " has weight 2^" + (8 - position) + " = " + weight + ". Its bit is " + binary[position - 1] + ", so it contributes " + (Number(binary[position - 1]) * weight) + " to the value; the place weight itself remains " + weight + ".",
        "From left to right, eight-bit weights are 128, 64, 32, 16, 8, 4, 2, 1.", undefined,
        { concept: "decodeSmall", value: value, binary: binary, position: position });
    }
    if (kind === "bitCount") {
      const value = integer(0, 255);
      const binary = bits(value, 8);
      const count = binary.split("").filter(function (bit) { return bit === "1"; }).length;
      return single("Count the lit runes", "How many 1 bits are in the eight-bit pattern " + binary + "? Enter the count in decimal, not the pattern's value.",
        count, binary + " contains " + count + " one bits. Counting set bits is different from adding their place weights: this pattern's unsigned value is " + value + ".",
        "Count each 1 once, regardless of its position; zeroes do not count.", undefined,
        { concept: "decodeSmall", value: value, binary: binary });
    }
    if (kind === "unsignedCompare" || kind === "signedCompare") {
      const signed = kind === "signedCompare";
      const minimum = signed ? -128 : 0;
      const left = integer(minimum, minimum + 255);
      let right = integer(minimum, minimum + 254);
      if (right >= left) right += 1;
      const leftBinary = bits(left < 0 ? left + 256 : left, 8);
      const rightBinary = bits(right < 0 ? right + 256 : right, 8);
      const value = Math.max(left, right);
      return single("Compare " + (signed ? "signed" : "unsigned") + " runes",
        "Read " + leftBinary + " and " + rightBinary + " as " + (signed ? "8-bit two's-complement signed" : "8-bit unsigned") + " integers. Enter the larger value in decimal.",
        value, leftBinary + " represents " + left + ", and " + rightBinary + " represents " + right + ". The larger decimal value is " + value + ". " + (signed ? "A leading 1 has weight −128, so negative values are below zero and every positive value." : "Unsigned place weights are all positive; compare their decimal totals."),
        signed ? "Decode both signed values first. Among negatives, the value closer to zero is larger." : "Decode both patterns using the unsigned place weights, then compare.", undefined,
        { concept: signed ? "signedDecode" : "decode", left: left, right: right, leftBinary: leftBinary, rightBinary: rightBinary, value: value });
    }
    if (kind === "signedAdd") {
      const left = integer(-32, 31);
      const right = integer(-32, 31);
      const value = left + right;
      const leftBinary = bits(left < 0 ? left + 256 : left, 8);
      const rightBinary = bits(right < 0 ? right + 256 : right, 8);
      const encoded = bits(value < 0 ? value + 256 : value, 8);
      return single("Add signed runes", "Add " + leftBinary + " + " + rightBinary + " as 8-bit two's-complement signed integers. There is no signed overflow. Write exactly 8 result bits.",
        encoded, "The operands mean " + left + " and " + right + ", so the sum is " + value + ". It fits in −128 through 127 and encodes as " + encoded + ". In eight-bit binary addition, discard a carry beyond bit 8; that carry alone does not mean signed overflow.",
        "Decode the signed operands, add their decimal values, then encode the sum in eight-bit two's complement.", 8,
        { concept: "twos", left: left, right: right, leftBinary: leftBinary, rightBinary: rightBinary, value: value });
    }
    if (kind === "missing") {
      const value = integer(0, 255);
      const encoded = bits(value, 8);
      const missingIndex = integer(0, 7);
      const masked = encoded.slice(0, missingIndex) + "?" + encoded.slice(missingIndex + 1);
      const weight = Math.pow(2, 7 - missingIndex);
      return single("Restore the missing bit", "The unsigned eight-bit pattern " + masked + " must equal " + value + ". What replaces ? (0 or 1)?",
        encoded[missingIndex], "The missing place has weight " + weight + ". " + encoded + " gives " + weightsExplanation(value) + ".",
        "Add the visible 1-bit weights, then compare with the target.", 1,
        { value: value, binary: encoded, masked: masked, missingIndex: missingIndex });
    }
    if (kind === "addition") {
      const left = integer(0, 255);
      const right = integer(0, 255);
      const value = left + right;
      return single("Carry across the bridge", "Add unsigned " + bits(left, 8) + " + " + bits(right, 8) + ". Write exactly 9 result bits, including leading zeroes and any carry.",
        bits(value, 9), left + " + " + right + " = " + value + ", which is " + bits(value, 9) + " in nine bits. Two eight-bit operands can sum to 510, so keep the ninth bit.",
        "Work right to left. 1 + 1 writes 0 and carries 1; include a final carry.", 9,
        { left: left, right: right, value: value });
    }
    if (kind === "unsignedRange" || kind === "signedRange") {
      const signed = kind === "signedRange";
      return single(signed ? "The signed boundary" : "The unsigned boundary",
        "What is the inclusive range of " + (signed ? "8-bit two's-complement signed" : "8-bit unsigned") + " integers? Enter minimum to maximum.",
        signed ? "-128 to 127" : "0 to 255",
        signed ? "Eight-bit two's complement ranges from −2^7 = −128 through 2^7 − 1 = 127. Zero uses one of the 256 patterns."
          : "Eight bits give 2^8 = 256 patterns. Starting at zero gives 0 through 255.",
        signed ? "For n signed bits, use −2^(n−1) through 2^(n−1) − 1." : "There are 2^8 patterns, and the first value is 0.");
    }
    if (kind === "twos") {
      const magnitude = integer(1, 128);
      const inverted = 255 - magnitude;
      const final = 256 - magnitude;
      return {
        kind: kind, concept: kind, title: "Forge a negative rune",
        prompt: "Encode −" + magnitude + " in 8-bit two's complement. You may show each step; a correct final answer earns full credit by itself. Every filled bit field must have exactly 8 bits.",
        fields: [field("magnitude", "Positive magnitude (unsigned, 8 bits)", 8), field("inverted", "Flip every magnitude bit (8 bits)", 8), field("final", "Add 1: final two's complement (8 bits)", 8)],
        expected: { magnitude: bits(magnitude, 8), inverted: bits(inverted, 8), final: bits(final, 8) },
        explanation: "Write the magnitude: " + bits(magnitude, 8) + ". Flip all eight bits: " + bits(inverted, 8) + ". Add 1: " + bits(final, 8) + ". Read as signed, " + final + " − 256 = −" + magnitude + ".",
        hint: "Magnitude → flip all 8 bits → add 1. Each of the first two steps earns 25%; a correct final result earns 100%.",
        value: -magnitude
      };
    }
    if (kind === "signedDecode") {
      const value = integer(-128, 127);
      const unsigned = value < 0 ? value + 256 : value;
      const encoded = bits(unsigned, 8);
      return single("Read the signed rune", "Interpret " + encoded + " as an 8-bit two's-complement integer. Enter its decimal value.", value,
        encoded + " is unsigned " + unsigned + ". " + (value < 0 ? "Its sign bit is 1, so subtract 256: " + unsigned + " − 256 = " + value + "." : "Its sign bit is 0, so it stays " + value + "."),
        "The leftmost bit has weight −128. Or read as unsigned, then subtract 256 if that bit is 1.", undefined,
        { value: value, binary: encoded });
    }
    if (kind === "signedPositive") {
      const value = integer(1, 127);
      return single("A positive signed rune", "Encode +" + value + " as an 8-bit two's-complement integer. Write exactly 8 bits.", bits(value, 8),
        "Positive signed integers use ordinary binary with a leading 0: " + bits(value, 8) + ". " + weightsExplanation(value) + ".",
        "For positive numbers, do not invert or add 1. Keep the sign bit 0.", 8, { value: value });
    }
    if (kind === "fraction") {
      const places = integer(1, 4);
      const numerator = integer(1, Math.pow(2, places + 2) - 1);
      const value = numerator / Math.pow(2, places);
      const binary = binaryValue(value);
      return single("Cross the fractional stream", "Write decimal " + value + " in binary, using a binary point if needed. Equivalent leading and trailing zeroes are accepted.", binary,
        value + " = " + numerator + " / " + Math.pow(2, places) + ". Dividing binary " + numerator.toString(2) + " by 2^" + places + " shifts its point " + places + " places left, giving " + binary + ".",
        "To the right of the point use 1/2, 1/4, 1/8, 1/16. To the left use ordinary integer weights.", undefined,
        { value: value, binary: binary });
    }
    if (kind === "fractionDecode") {
      const numerator = integer(1, 63);
      const value = numerator / 16;
      const binary = binaryValue(value);
      return single("Read the fractional stream", "What exact decimal value does binary " + binary + " represent? Enter a decimal number, not binary or a fraction slash.",
        value, "Binary " + binary + " equals " + numerator + " / 16 = " + value + ". Fractional places have weights 1/2, 1/4, 1/8 and 1/16; add the weights under 1 bits, including any integer places.",
        "Add ordinary integer weights to the left of the point and powers of one half to its right.", undefined,
        { concept: "fraction", value: value, binary: binary });
    }
    if (kind === "parity") {
      const backup = bits(integer(0, 255), 8);
      const changedIndex = integer(0, 7);
      const live = backup.slice(0, changedIndex) + (backup[changedIndex] === "0" ? "1" : "0") + backup.slice(changedIndex + 1);
      const parityBit = String(backup.split("").reduce(function (sum, bit) { return sum + Number(bit); }, 0) % 2);
      return single("Repair a corrupted packet", "Trusted backup: " + backup + ". Live packet: " + live + ". Stored even-parity bit: " + parityBit + ". Exactly one data bit changed. Which position (1–8, left to right) differs?",
        changedIndex + 1, "Position " + (changedIndex + 1) + " changed from " + backup[changedIndex] + " to " + live[changedIndex] + ". The stored parity bit makes the backup's total 1 count even; one flip makes the live total odd. Parity detects an odd number of flips, but an even number can go undetected. Parity alone cannot locate a changed bit: the trusted backup lets us locate and repair it.",
        "Compare each backup bit to the live bit directly below it. Count positions from 1 at the left; do not count the separate parity bit.", undefined,
        { backup: backup, live: live, parityBit: parityBit, changedIndex: changedIndex });
    }

    // 127 exact dyadic magnitudes, 1/16 through 127/16: at most four fractional places.
    const magnitude = integer(1, 127) / 16;
    const unbiasedExponent = Math.floor(Math.log2(magnitude));
    const significandValue = magnitude / Math.pow(2, unbiasedExponent);
    const negative = (kind === "sign" || kind === "ieee") && integer(0, 1) === 1;
    const value = negative ? -magnitude : magnitude;
    const ieee = floatBits(value);
    const significand = binaryValue(significandValue);
    const binary = binaryValue(magnitude);
    const extra = { value: value, binary: binary, significand: significand, unbiasedExponent: unbiasedExponent };
    if (kind === "normalize") {
      return Object.assign({
        kind: kind, concept: kind, title: "Find the leading one",
        prompt: "Normalize binary " + binary + " (decimal " + magnitude + ") as significand × 2^exponent. Enter a binary significand with exactly one leading 1, and a decimal exponent.",
        fields: [field("significand", "Binary significand (1.fraction)"), field("exponent", "Unbiased exponent (decimal)")],
        expected: { significand: significand, exponent: String(unbiasedExponent) },
        explanation: binary + " = " + significand + " × 2^" + unbiasedExponent + ". " + (unbiasedExponent > 0 ? "Move the point left " + unbiasedExponent + " places." : unbiasedExponent < 0 ? "Move the point right " + (-unbiasedExponent) + " places." : "The point is already normalized.") + " The significand and exponent form one answer.",
        hint: "Put the point just after the first 1. Moving left gives a positive exponent; moving right gives a negative one."
      }, extra);
    }
    if (kind === "exponent") {
      return single("Bias the exponent", "Decimal " + magnitude + " normalizes to " + significand + " × 2^" + unbiasedExponent + ". Write its IEEE 754 biased exponent as exactly 8 binary bits.", ieee.exponent,
        "Add the bias: " + unbiasedExponent + " + 127 = " + (unbiasedExponent + 127) + ". In eight bits that is " + ieee.exponent + ".",
        "Store the true exponent plus 127, then encode that sum as eight unsigned bits.", 8, extra);
    }
    if (kind === "fractionField") {
      return single("Store the hidden fraction", "Decimal " + magnitude + " normalizes to " + significand + " × 2^" + unbiasedExponent + ". Write only its IEEE 754 fraction field, exactly 23 bits.", ieee.fraction,
        "Drop the implicit leading 1 and the binary point from " + significand + ", then pad on the right with zeroes: " + ieee.fraction + ". The stored field has 23 bits.",
        "The leading 1 is not stored. Keep the fractional bits and append zeroes on the right to reach 23 bits.", 23, extra);
    }
    if (kind === "sign") {
      return single("Name the sign", "What is the one-bit IEEE 754 sign field for decimal " + value + "?", ieee.sign,
        value + " is " + (negative ? "negative, so its sign bit is 1." : "positive, so its sign bit is 0."),
        "IEEE sign: positive → 0; negative → 1.", 1, extra);
    }
    return Object.assign({
      kind: kind, concept: kind, title: "Assemble the dragon seal",
      prompt: "Encode decimal " + value + " as IEEE 754 single precision (binary32). Enter the sign, biased exponent, and fraction as separate exact-width binary fields.",
      fields: [field("sign", "Sign (1 bit)", 1), field("exponent", "Biased exponent (8 bits)", 8), field("fraction", "Fraction (23 bits)", 23)],
      expected: { sign: ieee.sign, exponent: ieee.exponent, fraction: ieee.fraction },
      explanation: "The magnitude is binary " + binary + " = " + significand + " × 2^" + unbiasedExponent + ". Sign = " + ieee.sign + "; exponent = " + unbiasedExponent + " + 127 = " + (unbiasedExponent + 127) + " → " + ieee.exponent + "; omit the leading 1 and pad the fraction → " + ieee.fraction + ". Together: " + ieee.bits + ".",
      hint: "Choose sign (20%), normalize the magnitude, add 127 to the exponent (40%), then store the 23 fraction bits without the leading 1 (40%)."
    }, extra);
  }

  // History belongs to the caller. Ignore other kinds and protect the last eight of this kind.
  // Try randomness first, then a bounded deterministic sweep (also works with a constant RNG).
  function generateFresh(kind, recent, rng) {
    if (recent === undefined) recent = [];
    const previous = recent.filter(function (question) { return question && question.kind === kind; }).slice(-8);
    const prompts = previous.map(function (question) { return question.prompt; });
    let oldest = null;
    let oldestIndex = Infinity;
    function consider(question) {
      const index = prompts.lastIndexOf(question.prompt);
      if (index < oldestIndex) {
        oldest = question;
        oldestIndex = index;
      }
      return index === -1;
    }
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const candidate = generate(kind, rng);
      if (consider(candidate)) return candidate;
      if (["digits", "unsignedRange", "signedRange"].includes(kind)) return candidate;
    }
    for (let index = 0; index < 256; index += 1) {
      const candidate = generate(kind, function () { return index / 256; });
      if (consider(candidate)) return candidate;
    }
    // A static lesson has one prompt. If a finite deck is exhausted, prefer its oldest prompt.
    return oldest;
  }

  function canonicalBinary(text) {
    if (!/^(?:[01]+(?:\.[01]*)?|\.[01]+)$/.test(text)) return null;
    const pieces = text.split(".");
    const whole = pieces[0].replace(/^0+/, "") || "0";
    const fraction = (pieces[1] || "").replace(/0+$/, "");
    return whole + (fraction ? "." + fraction : "");
  }

  function sameInteger(entered, expected) {
    return /^[+-]?\d+$/.test(entered) && Number(entered) === Number(expected);
  }

  function canonicalDecimal(text) {
    const match = text.match(/^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:[eE]([+-]?\d+))?$/);
    if (!match || !Number.isFinite(Number(text))) return null;
    const pieces = match[2].split(".");
    const digits = (pieces[0] + (pieces[1] || "")).replace(/^0+/, "");
    if (!digits) return "0";
    const coefficient = digits.replace(/0+$/, "");
    const exponent = Number(match[3] || 0) - (pieces[1] || "").length + digits.length - coefficient.length;
    return (match[1] === "-" ? "-" : "") + coefficient + "e" + exponent;
  }

  function rangePair(text) {
    const match = text.replace(/−/g, "-").match(/^\s*([+-]?\d+)\s*(?:to|through|,|\.\.|…|:|–|—|-)\s*([+-]?\d+)\s*$/i);
    return match ? [Number(match[1]), Number(match[2])] : null;
  }

  function evaluate(question, answers) {
    answers = answers || {};
    const parts = question.fields.map(function (field) {
      const expected = String(question.expected[field.key]);
      const entered = answers[field.key] == null ? "" : String(answers[field.key]).trim();
      let correct;
      if (field.width !== undefined) {
        correct = entered.length === field.width && /^[01]+$/.test(entered) && entered === expected;
      } else if (question.kind === "digits") {
        const digits = entered.toLowerCase().replace(/\band\b/g, "").replace(/[\s,;&/]+/g, "");
        correct = digits === "01" || digits === "10";
      } else if (question.kind === "fraction") {
        const canonical = canonicalBinary(entered);
        correct = canonical !== null && canonical === canonicalBinary(expected);
      } else if (question.kind === "fractionDecode") {
        const decimal = canonicalDecimal(entered.replace(/−/g, "-"));
        correct = decimal !== null && decimal === canonicalDecimal(expected);
      } else if (question.kind === "normalize" && field.key === "significand") {
        correct = /^1(?:\.[01]+)?$/.test(entered) && canonicalBinary(entered) === canonicalBinary(expected);
      } else if (question.kind === "unsignedRange" || question.kind === "signedRange") {
        const actual = rangePair(entered);
        const wanted = rangePair(expected);
        correct = actual !== null && actual[0] === wanted[0] && actual[1] === wanted[1];
      } else {
        correct = sameInteger(entered.replace(/−/g, "-"), expected);
      }
      return { key: field.key, correct: correct, expected: expected, entered: entered };
    });
    let credit;
    if (question.kind === "twos") {
      const correctKeys = new Set(parts.filter(function (part) { return part.correct; }).map(function (part) { return part.key; }));
      credit = correctKeys.has("final") ? 1 : (correctKeys.has("magnitude") ? 0.25 : 0) + (correctKeys.has("inverted") ? 0.25 : 0);
    } else if (question.kind === "ieee") {
      const weights = { sign: 20, exponent: 40, fraction: 40 };
      credit = parts.reduce(function (sum, part) { return sum + (part.correct ? weights[part.key] : 0); }, 0) / 100;
    } else {
      credit = parts.every(function (part) { return part.correct; }) ? 1 : 0;
    }
    return { credit: credit, correct: credit === 1, parts: parts, explanation: question.explanation };
  }

  const Education = Object.freeze({ generate: generate, generateFresh: generateFresh, evaluate: evaluate, journal: journal, kinds: kinds, floatBits: floatBits });
  root.Education = Education;
  if (typeof module !== "undefined" && module.exports) module.exports = Education;
})(typeof globalThis !== "undefined" ? globalThis : window);

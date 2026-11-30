/* Load after questions.js, then call runEducationTests(). Never runs on load. */
(function (root) {
  "use strict";

  function runEducationTests() {
    const Education = root.Education || (typeof require === "function" ? require("./questions.js") : null);
    if (!Education) throw new Error("Load questions.js before running education tests.");
    const results = [];
    let assertions = 0;
    function assert(condition, message) {
      assertions += 1;
      if (!condition) throw new Error(message || "Assertion failed");
    }
    function equal(actual, expected, message) {
      assert(actual === expected, (message || "Values differ") + ": expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
    }
    function test(name, body) {
      try {
        body();
        results.push({ name: name, passed: true });
      } catch (error) {
        throw new Error("Education test failed [" + name + "]: " + error.message);
      }
    }
    function throws(body, message) {
      let threw = false;
      try { body(); } catch (_) { threw = true; }
      assert(threw, message);
    }
    function seeded(seed) {
      let state = seed >>> 0;
      return function () {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
      };
    }
    function clone(value) { return JSON.parse(JSON.stringify(value)); }
    function flip(value) { return (value[0] === "0" ? "1" : "0") + value.slice(1); }
    function binaryNumber(text) {
      const pieces = text.split(".");
      let value = parseInt(pieces[0] || "0", 2);
      for (let index = 0; index < (pieces[1] || "").length; index += 1) {
        value += Number(pieces[1][index]) * Math.pow(2, -index - 1);
      }
      return value;
    }
    function decodedFloat(fields) {
      return (fields.sign === "1" ? -1 : 1) * (1 + parseInt(fields.fraction, 2) / Math.pow(2, 23)) * Math.pow(2, parseInt(fields.exponent, 2) - 127);
    }
    function oracleFloat(value) {
      const data = new DataView(new ArrayBuffer(4));
      data.setFloat32(0, value, false);
      // Read individual bytes, independently of the production getUint32 path.
      let result = "";
      for (let index = 0; index < 4; index += 1) result += data.getUint8(index).toString(2).padStart(8, "0");
      return result;
    }
    const rng = seeded(0xB17B0);

    test("Seeded generation and save serialization", function () {
      Education.kinds.forEach(function (kind) {
        const first = Education.generate(kind, seeded(123456));
        const second = Education.generate(kind, seeded(123456));
        equal(JSON.stringify(first), JSON.stringify(second), "Seeded generation is deterministic for " + kind);
        const restored = clone(first);
        equal(Education.evaluate(restored, clone(first.expected)).credit, 1, "Serialized questions retain grading for " + kind);
      });
    });

    test("Randomized questions have mathematically valid answers", function () {
      Education.kinds.forEach(function (kind) {
        for (let index = 0; index < 128; index += 1) {
          const question = Education.generate(kind, rng);
          const result = Education.evaluate(question, question.expected);
          equal(result.credit, 1, "Expected answer receives full credit: " + kind);
          equal(result.correct, true, "Full credit is correct: " + kind);
          equal(result.parts.length, question.fields.length, "One feedback part per field");
          equal(result.explanation, question.explanation, "Feedback retains explanation");
          question.fields.forEach(function (field) {
            if (field.width !== undefined) {
              equal(question.expected[field.key].length, field.width, "Declared exact width: " + kind);
              assert(/^[01]+$/.test(question.expected[field.key]), "Bit fields contain only binary digits");
            }
          });
          if (["encodeSmall", "decodeSmall", "encode", "decode"].includes(kind)) {
            equal(parseInt(question.binary, 2), question.value, "Unsigned encoding matches value");
            assert(question.value >= 0 && question.value <= (kind.endsWith("Small") ? 15 : 255), "Unsigned value is within level range");
          } else if (kind === "placeValue") {
            equal(Number(question.expected.answer), Math.pow(2, 8 - question.position), "Marked position has the correct weight");
            equal(question.binary.length, 8, "Place-value pattern has eight bits");
            assert(question.prompt.includes("[" + question.binary[question.position - 1] + "]"), "Prompt brackets the marked bit");
          } else if (kind === "bitCount") {
            equal(Number(question.expected.answer), (question.binary.match(/1/g) || []).length, "Set-bit count is independent of place weights");
          } else if (kind === "unsignedCompare" || kind === "signedCompare") {
            function operand(text) {
              const unsigned = parseInt(text, 2);
              return kind === "signedCompare" && unsigned >= 128 ? unsigned - 256 : unsigned;
            }
            const left = operand(question.leftBinary);
            const right = operand(question.rightBinary);
            assert(left !== right, "Comparison operands are unequal");
            equal(Number(question.expected.answer), Math.max(left, right), "Comparison uses decoded decimal ordering");
            equal(question.left, left, "Left operand metadata matches displayed bits");
            equal(question.right, right, "Right operand metadata matches displayed bits");
          } else if (kind === "signedAdd") {
            const left = parseInt(question.leftBinary, 2);
            const right = parseInt(question.rightBinary, 2);
            const sum = (left >= 128 ? left - 256 : left) + (right >= 128 ? right - 256 : right);
            const encoded = parseInt(question.expected.answer, 2);
            assert(sum >= -128 && sum <= 127, "Signed addition never overflows");
            equal(encoded >= 128 ? encoded - 256 : encoded, sum, "Eight-bit sum preserves the signed result");
          } else if (kind === "fractionDecode") {
            equal(Number(question.expected.answer), binaryNumber(question.binary), "Decimal answer exactly decodes displayed binary");
          } else if (kind === "missing") {
            equal(question.masked.replace("?", question.expected.answer), question.binary, "Missing bit restores exact pattern");
            equal(parseInt(question.binary, 2), question.value, "Restored pattern matches target");
          } else if (kind === "addition") {
            equal(parseInt(question.expected.answer, 2), question.left + question.right, "Addition preserves carry");
            equal(question.expected.answer.length, 9, "Addition asks for a nine-bit result");
          } else if (kind === "twos") {
            equal(parseInt(question.expected.magnitude, 2), -question.value, "Negative magnitude is correct");
            equal(parseInt(question.expected.inverted, 2), 255 + question.value, "Every magnitude bit is inverted");
            equal(parseInt(question.expected.final, 2) - 256, question.value, "Final two's-complement value is correct");
          } else if (kind === "signedDecode") {
            const unsigned = parseInt(question.binary, 2);
            equal(Number(question.expected.answer), unsigned >= 128 ? unsigned - 256 : unsigned, "Signed decoding uses sign weight");
          } else if (kind === "signedPositive") {
            equal(parseInt(question.expected.answer, 2), question.value, "Positive signed encoding");
            equal(question.expected.answer[0], "0", "Positive signed encoding has zero sign bit");
          } else if (kind === "fraction") {
            equal(binaryNumber(question.expected.answer), question.value, "Binary fraction is exact");
          } else if (kind === "normalize") {
            equal(binaryNumber(question.expected.significand) * Math.pow(2, Number(question.expected.exponent)), question.value, "Normalized pair reconstructs value");
            assert(binaryNumber(question.expected.significand) >= 1 && binaryNumber(question.expected.significand) < 2, "Significand is normalized");
          } else if (["exponent", "fractionField", "sign", "ieee"].includes(kind)) {
            const fields = Education.floatBits(question.value);
            const storedExponent = parseInt(fields.exponent, 2);
            assert(storedExponent > 0 && storedExponent < 255 && Number.isFinite(question.value), "Generated IEEE value is finite and normal");
            equal(decodedFloat(fields), question.value, "No rounding is needed for generated IEEE values");
            equal(fields.bits, oracleFloat(question.value), "IEEE bits match independent DataView bytes");
            if (kind === "ieee") {
              equal(question.expected.sign + question.expected.exponent + question.expected.fraction, fields.bits, "Complete IEEE expected fields match oracle");
            } else {
              equal(question.expected.answer, fields[kind === "fractionField" ? "fraction" : kind], "IEEE component matches oracle");
            }
          }
        }
      });
    });

    test("Generators vary within each randomized lesson", function () {
      Education.kinds.filter(function (kind) { return !["digits", "unsignedRange", "signedRange"].includes(kind); }).forEach(function (kind) {
        const samples = new Set();
        const random = seeded(7623);
        for (let index = 0; index < 32; index += 1) samples.add(JSON.stringify(Education.generate(kind, random)));
        assert(samples.size > 1, "Lesson varies: " + kind);
      });
    });

    test("Fresh questions avoid the last eight same-kind prompts with ordinary and stuck randomness", function () {
      Education.kinds.filter(function (kind) { return !["digits", "unsignedRange", "signedRange"].includes(kind); }).forEach(function (kind) {
        [seeded(903), function () { return 0; }, function () { return 1 - Number.EPSILON; }].forEach(function (source) {
          let history = [];
          for (let turn = 0; turn < 40; turn += 1) {
            let calls = 0;
            const before = JSON.stringify(history);
            const question = Education.generateFresh(kind, history, function () {
              calls += 1;
              assert(calls <= 32, "Random candidate selection is bounded");
              return source();
            });
            assert(!history.filter(function (entry) { return entry.kind === kind; }).slice(-8).some(function (entry) { return entry.prompt === question.prompt; }), "Fresh prompt avoids recent history: " + kind);
            equal(JSON.stringify(history), before, "Fresh generation does not change caller history");
            equal(Education.evaluate(question, question.expected).credit, 1, "Fresh question is still answerable");
            history = clone(history.concat([question, Education.generate("digits")]).slice(-32));
          }
        });
      });
    });

    test("Fresh history survives saves, ignores other kinds, and expires older prompts", function () {
      const history = [];
      for (let value = 0; value < 9; value += 1) {
        history.push(Education.generate("encodeSmall", function () { return value / 16; }));
      }
      const source = function () { return 0; };
      equal(Education.generateFresh("encodeSmall", history, source).value, 0, "Ninth-oldest same-kind prompt is eligible again");
      const recent = history.slice(0, 8);
      const first = Education.generateFresh("encodeSmall", recent, seeded(51));
      const restored = Education.generateFresh("encodeSmall", clone(recent), seeded(51));
      equal(JSON.stringify(first), JSON.stringify(restored), "Serializable history retains deterministic freshness after resume");
      const otherKind = Object.assign({}, recent[0], { kind: "decodeSmall" });
      equal(Education.generateFresh("encodeSmall", [otherKind], source).value, 0, "Other lesson kinds do not block a prompt");
      equal(JSON.stringify(Education.generateFresh("encodeSmall", [], seeded(73))), JSON.stringify(Education.generate("encodeSmall", seeded(73))), "Empty history preserves ordinary generation");
      assert(Education.generateFresh("encodeSmall").prompt, "Default history and RNG remain optional");
    });

    test("Finite static lessons exhaust gracefully without retrying randomness", function () {
      ["digits", "unsignedRange", "signedRange"].forEach(function (kind) {
        const original = Education.generate(kind);
        const history = Array.from({ length: 32 }, function () { return clone(original); });
        const question = Education.generateFresh(kind, history, function () { throw new Error("Static lesson needs no randomness"); });
        equal(question.prompt, original.prompt, "Single-prompt lesson remains available after exhaustion");
        equal(Education.evaluate(question, question.expected).credit, 1, "Exhausted lesson is valid");
      });
    });

    test("Float lessons offer a broad exact bounded pool with both IEEE signs", function () {
      ["normalize", "exponent", "fractionField", "sign", "ieee"].forEach(function (kind) {
        const magnitudes = new Set();
        const signs = new Set();
        for (let index = 0; index < 1024; index += 1) {
          const question = Education.generate(kind, function () { return index / 1024; });
          const magnitude = Math.abs(question.value);
          magnitudes.add(magnitude);
          signs.add(Math.sign(question.value));
          assert(magnitude > 0 && magnitude < 16 && Number.isInteger(magnitude * 16), "Float magnitude is small and uses at most four fractional places");
          const oracle = oracleFloat(question.value);
          const exponent = parseInt(oracle.slice(1, 9), 2);
          assert(exponent > 0 && exponent < 255, "Every expanded float is normal");
          equal(decodedFloat({ sign: oracle[0], exponent: oracle.slice(1, 9), fraction: oracle.slice(9) }), question.value, "Independent float oracle confirms no rounding");
          if (kind === "ieee") {
            equal(question.expected.sign + question.expected.exponent + question.expected.fraction, oracle, "Full expanded encoding agrees with oracle");
          } else if (kind !== "normalize") {
            equal(question.expected.answer, kind === "sign" ? oracle[0] : kind === "exponent" ? oracle.slice(1, 9) : oracle.slice(9), "Expanded component agrees with oracle");
          } else {
            equal(binaryNumber(question.expected.significand) * Math.pow(2, Number(question.expected.exponent)), question.value, "Expanded normalization reconstructs exact magnitude");
          }
        }
        assert(magnitudes.size > 40, "Each float lesson has more than forty distinct magnitudes");
        if (kind === "sign" || kind === "ieee") equal(signs.size, 2, "Signed float lessons include both signs");
      });
    });

    test("New lessons distinguish place weights, signed order, and signed carry", function () {
      for (let position = 1; position <= 8; position += 1) {
        [0, 255].forEach(function (value) {
          const draws = [(value + 0.5) / 256, (position - 0.5) / 8];
          const question = Education.generate("placeValue", function () { return draws.shift(); });
          equal(Number(question.expected.answer), Math.pow(2, 8 - position), "Place weight does not depend on whether its bit is set");
        });
      }
      equal(Education.generate("bitCount", function () { return 0; }).expected.answer, "0", "All-zero pattern has no set bits");
      equal(Education.generate("bitCount", function () { return 0.999; }).expected.answer, "8", "All-one pattern has eight set bits, not 255");
      ["unsignedCompare", "signedCompare"].forEach(function (kind) {
        const minimum = kind === "signedCompare" ? -128 : 0;
        const fixtures = kind === "signedCompare" ? [[-128, 127], [127, -128], [-2, -1], [-1, 0]] : [[0, 255], [255, 0], [127, 128]];
        fixtures.forEach(function (pair) {
          const skippedRight = pair[1] > pair[0] ? pair[1] - 1 : pair[1];
          const draws = [(pair[0] - minimum + 0.5) / 256, (skippedRight - minimum + 0.5) / 255];
          const question = Education.generate(kind, function () { return draws.shift(); });
          equal(Number(question.expected.answer), Math.max(pair[0], pair[1]), "Comparison honors the displayed interpretation at boundaries");
          equal(Education.evaluate(question, { answer: String(Math.min(pair[0], pair[1])) }).credit, 0, "Smaller operand is not accepted");
        });
      });
      [[-32, -32], [31, 31], [-1, 1], [-32, 31]].forEach(function (pair) {
        const draws = [(pair[0] + 32.5) / 64, (pair[1] + 32.5) / 64];
        const question = Education.generate("signedAdd", function () { return draws.shift(); });
        const value = pair[0] + pair[1];
        equal(question.expected.answer, (value < 0 ? value + 256 : value).toString(2).padStart(8, "0"), "Signed addition handles negatives and carry cancellation");
        equal(Education.evaluate(question, { answer: String(value) }).credit, 0, "Signed addition requires eight bits, not a decimal answer");
      });
    });

    test("Generator endpoints include teaching boundaries", function () {
      const low = function () { return 0; };
      const high = function () { return 1 - Number.EPSILON; };
      equal(Education.generate("encode", low).expected.answer, "00000000", "Unsigned zero");
      equal(Education.generate("encode", high).expected.answer, "11111111", "Unsigned maximum");
      equal(Education.generate("encodeSmall", high).value, 15, "Small encoding limit");
      equal(Education.generate("signedDecode", low).expected.answer, "-128", "Signed minimum");
      equal(Education.generate("signedDecode", high).expected.answer, "127", "Signed maximum");
      equal(Education.generate("twos", low).expected.final, "11111111", "Negative one");
      const minimum = Education.generate("twos", high);
      equal(minimum.value, -128, "Minimum signed value is generated");
      equal(minimum.expected.magnitude, "10000000", "128 is valid unsigned magnitude working");
      equal(minimum.expected.inverted, "01111111", "Minimum inversion step");
      equal(minimum.expected.final, "10000000", "Minimum final encoding");
      equal(Education.generate("addition", high).expected.answer, "111111110", "Nine-bit 510 sum");
    });

    test("Known IEEE 754 fixtures and explicit endianness", function () {
      const cases = [
        [1, "00111111100000000000000000000000"],
        [-1, "10111111100000000000000000000000"],
        [5.25, "01000000101010000000000000000000"],
        [-5.25, "11000000101010000000000000000000"],
        [0.5, "00111111000000000000000000000000"],
        [0.15625, "00111110001000000000000000000000"],
        [0, "00000000000000000000000000000000"],
        [-0, "10000000000000000000000000000000"]
      ];
      cases.forEach(function (fixture) {
        const result = Education.floatBits(fixture[0]);
        equal(result.bits, fixture[1], "Known binary32 fixture " + fixture[0]);
        equal(result.sign + result.exponent + result.fraction, result.bits, "Fields concatenate in wire order");
        equal(result.sign.length, 1, "Sign width");
        equal(result.exponent.length, 8, "Exponent width");
        equal(result.fraction.length, 23, "Fraction width");
      });
      [0.1, Math.pow(2, -126), Math.pow(2, -149), Infinity, -Infinity, NaN].forEach(function (value) {
        equal(Education.floatBits(value).bits, oracleFloat(value), "Helper follows DataView even outside campaign scope");
      });
      throws(function () { Education.floatBits("5.25"); }, "Helper rejects non-number values");
    });

    test("Exact-width fields reject missing, extra and malformed bits", function () {
      Education.kinds.forEach(function (kind) {
        const question = Education.generate(kind, function () { return 0; });
        question.fields.filter(function (field) { return field.width !== undefined; }).forEach(function (field) {
          const expected = question.expected[field.key];
          const invalid = [expected.slice(1), "0" + expected, expected + "0", "0b" + expected, expected + ".0", "2" + expected.slice(1), "+" + expected, expected.slice(0, 1) + " " + expected.slice(1)];
          invalid.forEach(function (answer) {
            // For one-bit inputs, the last candidate is only surrounding whitespace and is valid.
            if (answer.trim() === expected) return;
            const answers = Object.assign({}, question.expected);
            answers[field.key] = answer;
            const part = Education.evaluate(question, answers).parts.find(function (item) { return item.key === field.key; });
            equal(part.correct, false, kind + "." + field.key + " rejects " + JSON.stringify(answer));
          });
          const padded = Object.assign({}, question.expected);
          padded[field.key] = " \n" + expected + "\t ";
          assert(Education.evaluate(question, padded).parts.find(function (item) { return item.key === field.key; }).correct, "Surrounding whitespace is harmless");
        });
      });
    });

    test("Two's complement grades independent steps and final override", function () {
      const question = Education.generate("twos", seeded(21));
      const keys = ["magnitude", "inverted", "final"];
      for (let mask = 0; mask < 8; mask += 1) {
        const answers = {};
        keys.forEach(function (key, index) { answers[key] = mask & (1 << index) ? question.expected[key] : flip(question.expected[key]); });
        const wanted = mask & 4 ? 1 : (mask & 1 ? 0.25 : 0) + (mask & 2 ? 0.25 : 0);
        const result = Education.evaluate(question, answers);
        equal(result.credit, wanted, "Independent two's-complement combination " + mask);
        equal(result.correct, wanted === 1, "Final override controls correctness");
      }
      equal(Education.evaluate(question, { final: question.expected.final }).credit, 1, "Correct final alone gets full credit");
      equal(Education.evaluate(question, { inverted: question.expected.inverted }).credit, 0.25, "Inversion does not depend on correct magnitude submission");
      equal(Education.evaluate(question, { magnitude: question.expected.magnitude, inverted: question.expected.inverted }).credit, 0.5, "Working without final gets half credit");
      const finalOnly = Education.evaluate(question, { final: question.expected.final });
      equal(finalOnly.parts[0].correct, false, "Final override does not pretend blank working is correct");
    });

    test("IEEE fields grade independently at 20, 40, 40 percent", function () {
      const question = Education.generate("ieee", seeded(22));
      const keys = ["sign", "exponent", "fraction"];
      const weights = [20, 40, 40];
      for (let mask = 0; mask < 8; mask += 1) {
        const answers = {};
        let points = 0;
        keys.forEach(function (key, index) {
          const correct = Boolean(mask & (1 << index));
          answers[key] = correct ? question.expected[key] : flip(question.expected[key]);
          if (correct) points += weights[index];
        });
        const result = Education.evaluate(question, answers);
        equal(result.credit, points / 100, "Independent IEEE combination " + mask);
        equal(result.correct, mask === 7, "Only all fields produce full correctness");
      }
    });

    test("Normalization requires a matching normalized pair", function () {
      const question = Education.generate("normalize", seeded(81));
      const expected = question.expected;
      equal(Education.evaluate(question, { significand: expected.significand }).credit, 0, "Significand alone is no partial credit");
      equal(Education.evaluate(question, { exponent: expected.exponent }).credit, 0, "Exponent alone is no partial credit");
      equal(Education.evaluate(question, { significand: expected.significand, exponent: String(Number(expected.exponent) + 1) }).credit, 0, "Mismatched exponent is wrong");
      const equivalent = binaryNumber(expected.significand) * 2;
      equal(Education.evaluate(question, { significand: equivalent.toString(2), exponent: String(Number(expected.exponent) - 1) }).credit, 0, "Equivalent but unnormalized pair is rejected");
      equal(Education.evaluate(question, { significand: "0" + expected.significand, exponent: expected.exponent }).credit, 0, "Leading zero before normalized 1 is rejected");
      const withZeroes = expected.significand + (expected.significand.includes(".") ? "000" : ".000");
      equal(Education.evaluate(question, { significand: withZeroes, exponent: expected.exponent }).credit, 1, "Trailing fractional zeroes are equivalent");
      const exponent = Number(expected.exponent);
      equal(Education.evaluate(question, { significand: expected.significand, exponent: exponent >= 0 ? "+" + exponent : "−" + (-exponent) }).credit, 1, "Explicit exponent signs accepted");
      equal(Education.evaluate(question, { significand: expected.significand, exponent: expected.exponent + ".0" }).credit, 0, "Exponent asks for an integer string");
    });

    test("Binary fractions accept exact equivalent representations", function () {
      const question = Education.generate("fraction", seeded(41));
      question.expected.answer = "0.101";
      ["0.101", "00.101", "0.101000", ".101", "000.101000", " 0.101 "].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 1, "Equivalent fraction " + answer);
      });
      ["0.625", "5/8", "0b0.101", "0.10", "0.1011", "-0.101", "0.1 01", "0.101₂", "", ".", "NaN"].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 0, "Invalid or unequal fraction " + answer);
      });
      equal(Education.evaluate(question, { answer: "0.101" + "0".repeat(100) + "1" }).credit, 0, "A distant unequal bit is not lost to floating-point rounding");
      question.expected.answer = "10";
      ["10", "0010", "10.0", "0010.000", "10."].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 1, "Equivalent binary integer fraction " + answer);
      });
    });

    test("Fraction decoding accepts only exact equivalent finite decimal syntax", function () {
      const question = Education.generate("fractionDecode", function () { return 0; });
      equal(question.expected.answer, "0.0625", "Controlled fixture is one sixteenth");
      ["0.0625", ".0625", "+.0625", "000.062500", "6.25e-2", "625E-4", " 0.0625 "].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 1, "Equivalent decimal accepted: " + answer);
      });
      ["", " ", ".", "0.0001", "1/16", "0x0.1", "0b0.0001", "0.0625garbage", "0.06 25", "NaN", "Infinity", "-Infinity", "1e9999", "625e", "-0.0625", "0.06250000000000000000000000001"].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 0, "Invalid or unequal decimal rejected: " + answer);
      });
      ["placeValue", "bitCount", "unsignedCompare", "signedCompare"].forEach(function (kind) {
        const integer = Education.generate(kind, seeded(23));
        [integer.expected.answer + ".0", integer.expected.answer + "e0", "0x" + Number(integer.expected.answer).toString(16)].forEach(function (answer) {
          equal(Education.evaluate(integer, { answer: answer }).credit, 0, "Integer-only lesson remains strict: " + kind);
        });
      });
    });

    test("Decimal answers are precise integer entries", function () {
      const question = Education.generate("decode", function () { return 0; });
      ["0", "00", "+0", "-0", " 0 "].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 1, "Equivalent decimal zero");
      });
      ["", " ", "0.0", "0x0", "0e0", "0garbage", "NaN", "Infinity", "0 0"].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 0, "Malformed decimal rejected: " + answer);
      });
      const negative = Education.generate("signedDecode", function () { return 0; });
      equal(Education.evaluate(negative, { answer: "−128" }).credit, 1, "Typographic minus accepted in decimal answers");
      equal(Education.evaluate(negative, { answer: "128" }).credit, 0, "Sign matters");
    });

    test("Binary alphabet accepts both digits, not extras", function () {
      const question = Education.generate("digits", rng);
      ["0,1", "1,0", "0 and 1", "1 and 0", "01", "0 1", "0 / 1"].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 1, "Valid binary alphabet");
      });
      ["0", "1", "2", "0,1,2", "0,0", "1,1", "001", "zero one", ""].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 0, "Not exactly the two binary digits");
      });
    });

    test("Unsigned and signed inclusive ranges", function () {
      const unsigned = Education.generate("unsignedRange", rng);
      const signed = Education.generate("signedRange", rng);
      ["0 to 255", "0,255", "0..255", "0–255", "0 through 255"].forEach(function (answer) {
        equal(Education.evaluate(unsigned, { answer: answer }).credit, 1, "Equivalent unsigned range");
      });
      ["-128 to 127", "−128 to 127", "-128,127", "-128..127", "-128–127"].forEach(function (answer) {
        equal(Education.evaluate(signed, { answer: answer }).credit, 1, "Equivalent signed range");
      });
      ["0 to 256", "1 to 256", "255 to 0", "255", ""].forEach(function (answer) {
        equal(Education.evaluate(unsigned, { answer: answer }).credit, 0, "Unsigned range requires both correct endpoints");
      });
      ["-127 to 128", "-128 to 128", "0 to 255", "127 to -128"].forEach(function (answer) {
        equal(Education.evaluate(signed, { answer: answer }).credit, 0, "Signed range boundaries matter");
      });
    });

    test("Parity uses a trusted backup and one-based answer positions", function () {
      const positions = new Set();
      for (let index = 0; index < 128; index += 1) {
        const question = Education.generate("parity", rng);
        equal(question.backup.length, 8, "Backup packet is eight bits");
        equal(question.live.length, 8, "Live packet is eight bits");
        const differences = [];
        for (let bit = 0; bit < 8; bit += 1) if (question.backup[bit] !== question.live[bit]) differences.push(bit);
        equal(differences.length, 1, "Exactly one data bit changed");
        equal(differences[0], question.changedIndex, "Changed index is zero-based metadata");
        equal(question.expected.answer, String(question.changedIndex + 1), "Learner uses one-based position");
        const count = function (packet) { return packet.split("").reduce(function (total, bit) { return total + Number(bit); }, Number(question.parityBit)); };
        equal(count(question.backup) % 2, 0, "Stored bit provides even parity for backup");
        equal(count(question.live) % 2, 1, "One flip fails even parity");
        const twiceChanged = flip(question.backup.slice(1));
        const twoFlips = (question.backup[0] === "0" ? "1" : "0") + twiceChanged;
        equal(count(twoFlips) % 2, 0, "Two flips demonstrate the detection limit");
        equal(Education.evaluate(question, { answer: String(question.changedIndex) }).credit, 0, "Zero-based index is not an accepted learner answer");
        assert(/alone cannot locate/.test(question.explanation), "Feedback distinguishes detection from location");
        assert(/even number can go undetected/.test(question.explanation), "Feedback explains undetected even flips");
        positions.add(question.changedIndex);
      }
      equal(positions.size, 8, "All eight corruption positions are generated");
      const question = Education.generate("parity", rng);
      ["0", "9", "-1", "1.5", ""].forEach(function (answer) {
        equal(Education.evaluate(question, { answer: answer }).credit, 0, "Out-of-range or incomplete parity position rejected");
      });
    });

    test("Empty answers miss without mutating questions or submissions", function () {
      Education.kinds.forEach(function (kind) {
        const question = Education.generate(kind, rng);
        const before = JSON.stringify(question);
        const answers = clone(question.expected);
        const answersBefore = JSON.stringify(answers);
        const empty = Education.evaluate(question, {});
        equal(empty.credit, 0, "Empty answer is a miss: " + kind);
        equal(empty.correct, false, "Empty answer is not correct");
        equal(Education.evaluate(question).credit, 0, "Omitted answer object is safe");
        Education.evaluate(question, answers);
        equal(JSON.stringify(question), before, "Question grading is pure");
        equal(JSON.stringify(answers), answersBefore, "Submission grading is pure");
        empty.parts.forEach(function (part) {
          equal(part.entered, "", "Blank entry is reported explicitly");
          assert(typeof part.expected === "string", "Feedback supplies correct answer for each part");
        });
      });
    });

    test("Unknown lessons and invalid random sources fail explicitly", function () {
      throws(function () { Education.generate("not-a-lesson"); }, "Unknown lesson cannot silently become IEEE");
      throws(function () { Education.generateFresh("not-a-lesson", []); }, "Fresh generation rejects unknown lessons");
      [-1, 1, NaN, Infinity, "0.5"].forEach(function (value) {
        throws(function () { Education.generate("encode", function () { return value; }); }, "Invalid RNG output rejected");
        throws(function () { Education.generateFresh("encode", [], function () { return value; }); }, "Fresh generation rejects invalid RNG output");
      });
    });

    return { passed: results.length, failed: 0, assertions: assertions, tests: results };
  }

  root.runEducationTests = runEducationTests;
  if (typeof module !== "undefined" && module.exports) module.exports = { runEducationTests: runEducationTests };
})(typeof globalThis !== "undefined" ? globalThis : window);

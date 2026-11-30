// games/fpu.js: IEEE-754 8-bit Minifloat (1 Sign | 4 Exp bias-7 | 3 Mantissa 1.MMM)
// ---------------------------------------------------------
GAMES.fpu = {
    icon: "🎯",
    title: "IEEE-754 BUILDER",
    time: 55,
    stars: [60, 130, 210],
    badPenalty: 6,
    menuIntro: true,
    about: "The FPU stores decimal numbers as bits. Think of a target as (1.something) × (a power of 2). For example, 6 = 1.5 × 2². Set the sign, then the exponent (power + 7), then the fraction. The screen shows what your bits make as you flip them.",
    rule: "",
    introKeyTitle: "FLOAT FIELDS",
    introKey: ""
        + accCard("±", "Sign (S)", "1 bit", "",
            keyDef("0", "Positive (+)")
            + keyDef("1", "Negative (−)"))
        + accCard("E", "Exponent", "4 bits · bias 7", "",
            keyDef("Idea", "Stored E means real power E − 7")
            + keyDef("0111", "Power 2⁰ (times 1)")
            + keyDef("1000", "Power 2¹ (times 2)")
            + keyDef("0110", "Power 2⁻¹ (times 0.5)"))
        + accCard("M", "Fraction", "3 bits · 1.MMM", "",
            keyDef("000", "1.0")
            + keyDef("100", "1.5")
            + keyDef("010", "1.25")
            + keyDef("110", "1.75")),
    keyTitle: "QUICK REFERENCE",
    key: "<div class='key-cols'>" +
        "<div class='key-col'><span class='key-num'>1 bit</span><b>S</b><small>Sign</small><div class='key-ex'>0 = +<br>1 = −</div></div>" +
        "<div class='key-col'><span class='key-num'>4 bits</span><b>E</b><small>Exponent</small><div class='key-ex'>Bias 7<br>0111 = 2⁰</div></div>" +
        "<div class='key-col'><span class='key-num'>3 bits</span><b>M</b><small>Fraction</small><div class='key-ex'>1.MMM<br>000=1.0</div></div>" +
        "</div>",
    start: function (g, arena) {
        mk(arena, "div", "legend", "<b>S (1b)</b> 0:+ 1:− &nbsp;|&nbsp; <b>E (4b)</b> bias=7 (0111=2⁰, 1000=2¹, 0110=2⁻¹)<br><b>M (3b)</b> 1.MMM (000=1.0, 100=1.5, 010=1.25, 110=1.75)");
        var targetEl = mk(arena, "div", "want", ""), hintEl = mk(arena, "div", "ophint", ""), tiles = mk(arena, "div", "tiles", "");
        var subEl = mk(arena, "div", "mono", "");
        subEl.style.cssText = "font-size:12px;color:#4a47c8;margin-top:4px;";
        var checkBtn = mk(arena, "button", "bigbtn", "ENCODE ✔");

        // the first rounds use easy positive numbers
        var starterPool = [
            { val: 1.0 }, { val: 2.0 }, { val: 1.5 }, { val: 3.0 }, { val: 4.0 }
        ];
        var easyPool = [
            { val: 1.0, bits: [0, 0,1,1,1, 0,0,0] },
            { val: 1.5, bits: [0, 0,1,1,1, 1,0,0] },
            { val: -2.0, bits: [1, 1,0,0,0, 0,0,0] },
            { val: 3.0, bits: [0, 1,0,0,0, 1,0,0] },
            { val: 4.0, bits: [0, 1,0,0,1, 0,0,0] },
            { val: -1.25, bits: [1, 0,1,1,1, 0,1,0] },
            { val: 2.5, bits: [0, 1,0,0,0, 0,1,0] },
            { val: -3.5, bits: [1, 1,0,0,0, 1,1,0] }
        ];
        var hardPool = [
            { val: 0.5, bits: [0, 0,1,1,0, 0,0,0] },
            { val: -0.75, bits: [1, 0,1,1,0, 1,0,0] },
            { val: 0.625, bits: [0, 0,1,1,0, 0,1,0] },
            { val: 6.0, bits: [0, 1,0,0,1, 1,0,0] },
            { val: -5.0, bits: [1, 1,0,0,1, 0,1,0] },
            { val: 0.25, bits: [0, 0,1,0,1, 0,0,0] }
        ];

        var cur = null, bits = [0, 0,0,0,0, 0,0,0], solved = 0;
        function evalBits(b) {
            var s = b[0] ? -1 : 1;
            var e = b[1] * 8 + b[2] * 4 + b[3] * 2 + b[4];
            var m = b[5] * 4 + b[6] * 2 + b[7];
            return { s: s, e: e, m: m, val: s * (1 + m / 8) * Math.pow(2, e - 7) };
        }
        function draw() {
            tiles.innerHTML = "";
            for (var i = 0; i < 8; i++)(function (idx) {
                var grp = idx === 0 ? "g0 gap" : (idx <= 4 ? (idx === 4 ? "g1 gap" : "g1") : "g2");
                var t = mk(tiles, "button", "bit " + grp + (bits[idx] ? " on" : ""), String(bits[idx]));
                t.style.width = "36px";
                t.style.height = "48px";
                t.onclick = function () { bits[idx] = 1 - bits[idx]; beep(420, 35); draw(); };
            })(i);
            var ev = evalBits(bits);
            var match = Math.abs(ev.val - cur.val) < 1e-6;
            subEl.innerHTML = "Sign " + (bits[0] ? "−" : "+") + " · Power 2<sup>" + (ev.e - 7) + "</sup> (E=" + ev.e + ") · Fraction " + (1 + ev.m / 8)
                + "<br>Your bits make: <b>" + ev.val + "</b>" + (match ? " ✔ Match! Press ENCODE" : "");
            subEl.style.color = match ? "#065f46" : "#4a47c8";
        }
        // split a number into 1.something times a power of 2
        function breakDown(val) {
            var size = Math.abs(val), power = 0;
            while (size >= 2) { size = size / 2; power++; }
            while (size < 1) { size = size * 2; power--; }
            return { negative: val < 0, power: power, fraction: size };
        }
        // list which of the three fields are still wrong
        function wrongFields() {
            var want = breakDown(cur.val), ev = evalBits(bits), wrong = [];
            if ((ev.s < 0) !== want.negative) wrong.push("sign");
            if (ev.e - 7 !== want.power) wrong.push("exponent");
            if (1 + ev.m / 8 !== want.fraction) wrong.push("fraction");
            return wrong.join(", ");
        }
        function next() {
            var pool;
            if (lvl("fpu") < 2 && solved < 3) pool = starterPool;
            else if (lvl("fpu") >= 2 || solved >= 6) pool = easyPool.concat(hardPool);
            else pool = easyPool;
            // do not repeat the same target twice in a row
            var last = cur ? cur.val : null;
            do { cur = pool[rand(0, pool.length - 1)]; } while (cur.val === last);
            // start at all zeros so no target is already solved
            bits = [0, 0,0,0,0, 0,0,0];
            targetEl.innerHTML = "Encode: <span style='color:#be2a78'>" + cur.val + "</span>";
            hintEl.innerHTML = "1) Sign  2) E = power of 2, plus 7  3) Fraction";
            g.info("solved " + solved);
            draw();
        }
        checkBtn.onclick = function () {
            var ev = evalBits(bits);
            if (Math.abs(ev.val - cur.val) < 1e-6) {
                solved++;
                g.good(cur.val < 1 && cur.val > -1 ? 18 : 14, "✔ " + cur.val + " = " + bits.join(""), "fpu_float");
                next();
            } else {
                var want = breakDown(cur.val);
                // after a miss, show how the target breaks apart
                hintEl.innerHTML = "Hint: " + cur.val + " = " + (want.negative ? "−" : "") + want.fraction + " × 2<sup>" + want.power + "</sup>";
                g.bad("Check: " + wrongFields(), "fpu_float");
            }
        };
        next();
    }
};
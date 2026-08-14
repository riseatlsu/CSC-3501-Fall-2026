const LSU_PURPLE = 0x461d7c;
const LSU_PURPLE_DARK = 0x2f1258;
const LSU_GOLD = 0xfdd023;
const WHITE = 0xffffff;
const LIGHT_PURPLE = 0xeee7f7;
const GREEN = 0x24a148;
const RED = 0xda1e28;
const MUTED = "#6f657c";

class BinaryBuilder extends Phaser.Scene {
  constructor() {
    super("BinaryBuilder");

    this.bitCount = 8;
    this.bits = new Array(this.bitCount).fill(0);
    this.bitButtons = [];
    this.target = 0;
    this.score = 0;
    this.streak = 0;
    this.round = 1;
    this.totalRounds = 8;
  }

  create() {
    this.cameras.main.setBackgroundColor(LSU_PURPLE_DARK);

    this.add.rectangle(450, 70, 900, 140, LSU_PURPLE);
    this.add.text(44, 34, "BINARY BUILDER", {
      fontFamily: "Arial, sans-serif",
      fontSize: "34px",
      fontStyle: "bold",
      color: "#ffffff"
    });

    this.add.text(44, 80, "Turn the bits on and off to build the target decimal number.", {
      fontFamily: "Arial, sans-serif",
      fontSize: "18px",
      color: "#f4edff"
    });

    this.roundText = this.add.text(740, 38, "", {
      fontFamily: "Arial, sans-serif",
      fontSize: "18px",
      fontStyle: "bold",
      color: "#fdd023"
    }).setOrigin(1, 0);

    this.scoreText = this.add.text(856, 80, "", {
      fontFamily: "Arial, sans-serif",
      fontSize: "17px",
      color: "#ffffff"
    }).setOrigin(1, 0);

    this.add.text(44, 165, "TARGET", {
      fontFamily: "Arial, sans-serif",
      fontSize: "16px",
      fontStyle: "bold",
      color: "#d9cceb"
    });

    this.targetText = this.add.text(44, 190, "0", {
      fontFamily: "Arial, sans-serif",
      fontSize: "72px",
      fontStyle: "bold",
      color: "#fdd023"
    });

    this.add.text(340, 169, "YOUR VALUE", {
      fontFamily: "Arial, sans-serif",
      fontSize: "16px",
      fontStyle: "bold",
      color: "#d9cceb"
    });

    this.currentValueText = this.add.text(340, 198, "0", {
      fontFamily: "Arial, sans-serif",
      fontSize: "48px",
      fontStyle: "bold",
      color: "#ffffff"
    });

    this.add.text(44, 292, "Click a bit to toggle it", {
      fontFamily: "Arial, sans-serif",
      fontSize: "17px",
      fontStyle: "bold",
      color: "#ffffff"
    });

    const startX = 79;
    const gap = 104;
    const y = 375;

    for (let i = 0; i < this.bitCount; i++) {
      const exponent = this.bitCount - 1 - i;
      const placeValue = 2 ** exponent;
      const x = startX + i * gap;

      this.add.text(x, y - 58, `2^${exponent}`, {
        fontFamily: "Arial, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#cdb9e5"
      }).setOrigin(0.5);

      this.add.text(x, y - 35, `${placeValue}`, {
        fontFamily: "Arial, sans-serif",
        fontSize: "14px",
        color: "#ffffff"
      }).setOrigin(0.5);

      const tile = this.add.rectangle(x, y + 15, 76, 78, LIGHT_PURPLE)
        .setStrokeStyle(3, LSU_GOLD, 0)
        .setInteractive({ useHandCursor: true });

      const bitText = this.add.text(x, y + 13, "0", {
        fontFamily: "Arial, sans-serif",
        fontSize: "40px",
        fontStyle: "bold",
        color: "#461d7c"
      }).setOrigin(0.5);

      tile.on("pointerdown", () => this.toggleBit(i));
      tile.on("pointerover", () => tile.setScale(1.04));
      tile.on("pointerout", () => tile.setScale(1));

      this.bitButtons.push({ tile, bitText });
    }

    this.binaryText = this.add.text(450, 458, "00000000₂", {
      fontFamily: "Courier New, monospace",
      fontSize: "28px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setOrigin(0.5);

    this.checkButton = this.createButton(
      450, 518, 250, 58,
      "CHECK ANSWER",
      LSU_GOLD,
      "#2f1258",
      () => this.checkAnswer()
    );

    this.feedbackText = this.add.text(450, 570, "", {
      fontFamily: "Arial, sans-serif",
      fontSize: "17px",
      fontStyle: "bold",
      color: "#ffffff",
      align: "center"
    }).setOrigin(0.5);

    this.newRound();
  }

  createButton(x, y, width, height, label, fill, textColor, callback) {
    const box = this.add.rectangle(x, y, width, height, fill)
      .setInteractive({ useHandCursor: true });

    const text = this.add.text(x, y, label, {
      fontFamily: "Arial, sans-serif",
      fontSize: "18px",
      fontStyle: "bold",
      color: textColor
    }).setOrigin(0.5);

    box.on("pointerdown", callback);
    box.on("pointerover", () => {
      box.setScale(1.03);
      text.setScale(1.03);
    });
    box.on("pointerout", () => {
      box.setScale(1);
      text.setScale(1);
    });

    return { box, text };
  }

  toggleBit(index) {
    this.bits[index] = this.bits[index] === 0 ? 1 : 0;
    this.updateBitDisplay(index);
    this.updateCurrentValue();
    this.feedbackText.setText("");
  }

  updateBitDisplay(index) {
    const value = this.bits[index];
    const button = this.bitButtons[index];

    if (value === 1) {
      button.tile.setFillStyle(LSU_GOLD);
      button.tile.setStrokeStyle(3, WHITE, 0.85);
      button.bitText.setText("1").setColor("#2f1258");
    } else {
      button.tile.setFillStyle(LIGHT_PURPLE);
      button.tile.setStrokeStyle(3, LSU_GOLD, 0);
      button.bitText.setText("0").setColor("#461d7c");
    }
  }

  updateCurrentValue() {
    const binary = this.bits.join("");
    const value = parseInt(binary, 2);

    this.binaryText.setText(`${binary}₂`);
    this.currentValueText.setText(`${value}`);
  }

  newRound() {
    this.bits.fill(0);
    this.bitButtons.forEach((_, index) => this.updateBitDisplay(index));
    this.updateCurrentValue();

    // Avoid repeating zero as a target; keep the exercise in the 8-bit unsigned range.
    this.target = Phaser.Math.Between(1, 255);

    this.targetText.setText(`${this.target}`);
    this.roundText.setText(`ROUND ${this.round} / ${this.totalRounds}`);
    this.scoreText.setText(`Score ${this.score}   •   Streak ${this.streak}`);
    this.feedbackText.setText("");
  }

  checkAnswer() {
    const binary = this.bits.join("");
    const currentValue = parseInt(binary, 2);

    if (currentValue === this.target) {
      this.score += 100 + this.streak * 25;
      this.streak += 1;

      this.feedbackText
        .setColor("#fdd023")
        .setText(`Correct! ${binary}₂ = ${this.target}`);

      this.cameras.main.flash(180, 253, 208, 35, false);

      this.time.delayedCall(850, () => {
        if (this.round >= this.totalRounds) {
          this.showResults();
        } else {
          this.round += 1;
          this.newRound();
        }
      });
    } else {
      this.streak = 0;
      const difference = this.target - currentValue;
      const direction = difference > 0 ? "higher" : "lower";

      this.feedbackText
        .setColor("#ffb8bd")
        .setText(`Not yet. Your value is ${currentValue}; the target is ${direction}.`);

      this.scoreText.setText(`Score ${this.score}   •   Streak ${this.streak}`);

      this.tweens.add({
        targets: this.checkButton.box,
        x: { from: 438, to: 462 },
        duration: 65,
        yoyo: true,
        repeat: 2
      });
    }
  }

  showResults() {
    const overlay = this.add.rectangle(450, 300, 900, 600, LSU_PURPLE_DARK, 0.96)
      .setDepth(20);

    this.add.text(450, 180, "LEVEL COMPLETE", {
      fontFamily: "Arial, sans-serif",
      fontSize: "42px",
      fontStyle: "bold",
      color: "#fdd023"
    }).setOrigin(0.5).setDepth(21);

    this.add.text(450, 252, `Final score: ${this.score}`, {
      fontFamily: "Arial, sans-serif",
      fontSize: "28px",
      fontStyle: "bold",
      color: "#ffffff"
    }).setOrigin(0.5).setDepth(21);

    this.add.text(
      450,
      318,
      "Each position represents a power of two.\nThe decimal value is the sum of the place values whose bits are 1.",
      {
        fontFamily: "Arial, sans-serif",
        fontSize: "19px",
        color: "#e8def4",
        align: "center",
        lineSpacing: 10
      }
    ).setOrigin(0.5).setDepth(21);

    const replay = this.createButton(
      450, 425, 220, 60,
      "PLAY AGAIN",
      LSU_GOLD,
      "#2f1258",
      () => this.scene.restart()
    );

    replay.box.setDepth(21);
    replay.text.setDepth(22);
  }
}

const config = {
  type: Phaser.AUTO,
  parent: "game",
  width: 900,
  height: 600,
  backgroundColor: "#2f1258",
  scene: BinaryBuilder,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  }
};

new Phaser.Game(config);

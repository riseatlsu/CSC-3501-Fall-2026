# Binary Builder

A small educational HTML5 game created as a sample project for **CSC 3501 — Computer Organization and Design**.

## Topic

Binary number representation.

## Learning Objective

After playing the game, the player should be able to explain how an 8-bit unsigned binary value is constructed from powers of two and convert a binary value into its decimal equivalent.

## How to Play

1. A decimal target between 1 and 255 appears at the top of the game.
2. Click any of the eight bit tiles to toggle it between `0` and `1`.
3. The game continuously displays the decimal value represented by the selected bits.
4. Click **Check Answer** when the binary value matches the target.
5. Complete eight rounds to finish the game.

## Technologies

- HTML5
- CSS
- JavaScript
- Phaser 4.2.1

Phaser is loaded from a CDN, so an internet connection is required when the page is first loaded.

## Files

```text
binary-builder/
├── index.html
├── game.js
├── style.css
├── thumbnail.png
└── README.md
```

## Example Gallery Metadata

An entry like the following can be added to the course `_data/games.yml` file:

```yaml
- title: "Binary Builder"
  authors:
    - "Example Student"
  topic: "Binary Representation"
  description: >
    Build decimal values by turning individual binary bits on and off while
    observing how each power of two contributes to the final number.
  learning_objective: >
    Understand how unsigned 8-bit binary numbers represent decimal values.
  game_url: "/CSC-3501-Fall-2026/games/binary-builder/"
  thumbnail: "/CSC-3501-Fall-2026/games/binary-builder/thumbnail.png"
```

## Notes

This sample intentionally uses no sprites, audio, or external art assets. The game interface is drawn with Phaser shapes and text so students can focus on the relationship between the course concept and the game mechanic.

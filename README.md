# CSC 3501 Fall 2026 Game Gallery

Repository for the CSC 3501 Computer Organization and Design student game showcase.

## Structure

- `_data/games.yml` — centralized gallery metadata
- `index.html` — Jekyll-powered gallery page
- `assets/css/gallery.css` — gallery styling
- `games/<project-name>/` — self-contained student games

## Adding a Game

1. Add the complete project under `games/<project-name>/`.
2. Ensure that `games/<project-name>/index.html` launches the game.
3. Include a `README.md` and an 800 × 450 px thumbnail in the project directory.
4. Add one project entry to `_data/games.yml`.

The gallery reads `_data/games.yml` at build time and generates one card per entry.

## GitHub Pages

This repository is configured as a Jekyll project site with the base URL `/CSC-3501-Fall-2026`.

## Local Jekyll Build

Install Ruby and Bundler, then run:

```bash
bundle install
bundle exec jekyll serve
```

Open the local URL reported by Jekyll in your browser. The `github-pages` gem keeps the local Jekyll environment aligned with GitHub Pages, while `webrick` supports the local development server on modern Ruby installations.

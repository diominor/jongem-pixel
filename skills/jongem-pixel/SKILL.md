---
name: jongem-pixel
description: Make pixel art sprites for a web game as text data drawn on canvas with the jongem-pixel library (no image files), and check them against a written quality standard. Use when the user asks for pixel art, sprites, dot art, 도트, characters, pickups, enemies, or icons for a canvas game, says a game's art looks rough or inconsistent, says /jongem-pixel, or when a JonGem game needs art that is more than plain shapes.
argument-hint: "<what to draw, and the mood or palette>"
---

# Game sprites

A sprite here is text: one character per pixel, and a small table of colors. The library draws it on a canvas at a whole-number scale. There is no image file to license, host, or load.

You can see. After every change, render the sprite to a PNG and open it. Do not judge a sprite from its text.

The standard for "does it look good" is in [reference/criteria.md](reference/criteria.md). Read it before you draw. It is the list of mistakes pixel artists have named, with what the tool checks and what you check by eye.

## 1. Decide the set first

Before drawing anything, write down, for the whole game:

- **What needs a sprite.** Only things the player must tell apart. A small game needs few.
- **One palette.** Default `sweetie-16`. Others: `pico-8` (bold, retro), `dawnbringer-16` (muted), `endesga-32` (more shades). `npx jongem-pixel palettes` prints the colors.
- **One size per role.** Pickups 8–12 pixels, characters 12–16, large objects 24–32.
- **One outline rule and one light.** Default: a full outline in the palette's darkest color, light from the top left.
- **The background color** the sprites will sit on.

## 2. Install

```bash
npm install github:diominor/jongem-pixel
```

No dependencies, built JavaScript and types included. If the project cannot add a dependency, copy the library's `src/` files (all but `cli.ts`) into the game.

## 3. Draw as text

Keep each set of sprites in one JSON file while you work, so the tool can check them together:

```json
{
  "colors": { "k": "#1a1c2c", "y": "#ffcd75", "o": "#ef7d57", "w": "#f4f4f4" },
  "sprites": {
    "coin": [
      "...kkkk...",
      ".kkyyyykk.",
      ".kywyyyok.",
      "kywyooyyok",
      "kyyyoyyyok",
      "kyyyoyyyok",
      "kyyyooyyok",
      ".kyyyyook.",
      ".kkooookk.",
      "...kkkk..."
    ]
  }
}
```

`.` is transparent. Use `"frames": [[rows], [rows]]` instead of `"sprites"` for an animation.

How to draw one, in this order:

1. **Silhouette.** Fill the shape in one color. Use the whole canvas. Make it recognizable before anything else.
2. **Outline.** One pixel wide, all the way round, darkest color. Curves step smoothly: runs of 3, 2, 1, 1, 2, 3.
3. **Base color.** One middle shade per material.
4. **Shadow.** The darker shade on the side away from the light (bottom and right), a pixel or two wide, following the form.
5. **Highlight.** The lighter shade where the light hits (top and left). One or two white pixels as a glint on anything shiny.
6. **Stop.** Three shades per material is enough. More detail at this size is noise.

**A character** (anything with a face) follows Part 3 of the criteria on top of this:

- Head near half the height. A body of four or five rows is enough.
- Eyes two pixels tall, in the lower half of the head, two or more pixels apart, in the darkest color, not touching the outline.
- Round the head: cut the corners.
- One feature to remember (a tuft, ears, a scarf), and something off-center.
- Short thick limbs. A pixel or two of blush under the eyes.

List characters in the file so they get the extra checks: `"characters": ["hero", "cat"]`.

For enemies, pickups, and placeholders, a generated sprite may do: `npx jongem-pixel generate --kind creature --seed 3` (kinds: `ship`, `creature`, `robot`). It prints the same text, which you can then edit.

## 4. Check, look, fix, repeat

```bash
npx jongem-pixel check art.json --palette sweetie-16 --background '#333c57'
npx jongem-pixel render art.json --out art.png --scale 8 --background '#333c57'
npx jongem-pixel render art.json --out shape.png --silhouette --background '#333c57'
```

- For characters, `check` also prints `character: appeal N, eyes ..., head ...% of height`. Aim for 100 on anything meant to be liked. A villain may keep a finding on purpose: say which.
- Fix every `FIX`. For each `CHECK`, look at the picture and decide. Say which ones you kept and why.
- Open `art.png` and go through Part 2 of the criteria: silhouette, one light, form, banding, jaggies, focus, family. For characters, also the eye questions in Part 3: alive, shape says role, one feature to remember.
- Change the text and run all three again. Two or three rounds is normal.

`check` exits 1 while a `FIX` remains.

## 5. Wire it in

```ts
// src/art.ts
import { drawSprite, flipX, frameAt, sprite } from 'jongem-pixel';

const C = { k: '#1a1c2c', y: '#ffcd75', o: '#ef7d57', w: '#f4f4f4' };

export const coin = sprite(`
  ...kkkk...
  .kkyyyykk.
  .kywyyyok.
  kywyooyyok
  kyyyoyyyok
  kyyyoyyyok
  kyyyooyyok
  .kyyyyook.
  .kkooookk.
  ...kkkk...
`, C);

// In draw(): top-left corner at (x, y), 4 screen pixels per sprite pixel.
drawSprite(ctx, coin, x, y, 4);
```

- Scale is a whole number, the same for every sprite in the scene.
- If the game's canvas is stretched by CSS to fit the screen (a letterboxed stage), add `image-rendering: pixelated` to the canvas style, or the browser blurs the edges.
- `flipX(sprite)` faces the other way. `recolor(sprite, { '#b13e53': '#3b5dc9' })` makes a variant. Build these once, not every frame.
- `frameAt(frames, seconds, 8)` picks an animation frame.
- Drawing goes in the draw layer. Rules and hit boxes do not read the sprite.

## 6. Hand over

Run the project's typecheck, tests, and playtest, and open the playtest screenshots: the sprites must be visible and sharp in the real game. Report the check score per sprite, the appeal number per character, the `CHECK` findings you kept, and attach or name the rendered PNG. The checks remove known mistakes. Whether it is charming is for the person to say.

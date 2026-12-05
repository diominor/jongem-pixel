# What makes a small sprite look good

"Pretty" is not measurable, but most of what makes pixel art look wrong has a name. Pixel artists have written these mistakes down, and the same list turns up in every well-known tutorial. This file is that list, turned into a standard for sprites of roughly 8 to 32 pixels.

It has three parts. The first is checked by `jongem-pixel check`. The second needs eyes: yours on the rendered PNG, then a person's. The third is for characters, and has both.

Passing every check does not make a sprite beautiful. It means the known mistakes are gone, and what is left is taste.

## Sources

- **Yu-1**: Derek Yu, "Pixel Art Tutorial: Basics" (derekyu.com/makegames/pixelart.html)
- **Yu-2**: Derek Yu, "Pixel Art: Common Mistakes" (derekyu.com/makegames/pixelart2.html)
- **cure**: cure, "The Pixel Art Tutorial", Pixel Joint forum, 2010 (pixeljoint.com/forum/forum_posts.asp?TID=11299)
- **saint11**: Pedro Medeiros, pixel art tutorial series (saint11.art/blog/pixel-art-tutorials)
- **Lospec**: the palette list and tutorial index at lospec.com
- **psg**: zfedoran/pixel-sprite-generator, for the mask-and-mirror generator
- **Lorenz**: Konrad Lorenz's "baby schema" (Kindchenschema, 1943): the features that make a face read as cute
- **Glocker**: Glocker et al., "Baby Schema in Infant Faces Induces Cuteness Perception and Motivation for Caretaking in Adults", Ethology, 2009, which measured it
- **Disney**: Frank Thomas and Ollie Johnston, "The Illusion of Life" (1981): "appeal" and "solid drawing", two of the twelve principles of animation

The rules are paraphrased. Thresholds such as "8 colors" are this project's choice for small game sprites, not numbers from the sources.

## Part 1: checked by the tool

| Rule name | The standard | Why | Source |
| --- | --- | --- | --- |
| `color-count` | One sprite uses 8 colors or fewer: an outline, and about three shades per material. | Fewer colors with more contrast read better than many close ones. | Yu-2 (reduce colors, raise contrast) |
| `similar-colors` | No two colors are nearly the same. | Close colors blend together and the shading step disappears. | Yu-2 (readability) |
| `off-palette` | Every color comes from the chosen palette. | A shared palette is what makes separate sprites look like one game. | Lospec, Yu-1 (16 and 32 color palettes) |
| `set-color-count` | All sprites of one game together use 16 colors or fewer. | Same reason, across the set. | Lospec, Yu-1 |
| `stray-pixels` | Single pixels that match none of their neighbors are rare: an eye, a glint. | Lone pixels read as noise. Shapes are built from clusters. | cure (noise, clusters), Yu-1 (stray pixels) |
| `floating-pixels` | Nothing of one or two pixels floats apart from the shape. | Same, outside the silhouette. | cure |
| `thin-parts` | No limb or stem is one pixel thick for three pixels or more. | Thin parts look fragile and vanish at small sizes. | Yu-2 ("chunky pixels" rule) |
| `broken-outline` | The outline goes all the way round, or there is none. | A line that stops in places looks unfinished. A gap is fine when it is on the lit side on purpose. | Yu-1 (selective outlining), cure (sel-out) |
| `thick-outline` | The outline is one pixel wide, with corners that step by one. | Doubled corners make a line look lumpy. | Yu-1 (reduce lines to one pixel) |
| `pillow-shading` | Shading does not get lighter toward the middle from every side. | That ignores the light and flattens the form. | Yu-2, cure |
| `light-from-below` | The light side is the top. Read at the rim, so dark hair over a pale face does not count. | Light from above reads as natural. | Yu-2 (light source), saint11 (shading) |
| `set-light` | Every sprite in the game is lit from the same side. | Mixed light makes sprites look pasted in from different games. | saint11 |
| `set-outline` | Every sprite uses the same outline rule. | Same reason. | saint11 (outlines) |
| `heavy-dither` | Little or no checkerboard dithering. | On a small sprite it turns into texture and noise. | Yu-1, cure (use sparingly) |
| `small-on-canvas` | The shape fills most of its canvas. | Detail needs pixels. Empty margins waste them. | project rule |
| `lost-on-background` | The edge differs in brightness from the background it is drawn on. | A sprite the player cannot find is not readable. | Yu-2 (readability), saint11 (silhouette) |
| `frame-size`, `frame-volume`, `duplicate-frame` | Frames share a canvas, keep roughly the same number of pixels, and differ from each other. | A body keeps its volume when it moves. | saint11 (squash, animation) |
| (built in) | Whole-number scale, no smoothing, positions on whole pixels. | Mixed pixel sizes and blur break the look at once. | Yu-1 (scale by clean multiples) |

`FIX` findings are known mistakes. `CHECK` findings may be deliberate: look at the picture and decide.

## Part 2: checked by eye

Render the sprite (`jongem-pixel render`), open the PNG, and answer each question. A "no" is something to fix.

1. **Silhouette.** Render with `--silhouette`. In one flat color, can you still tell what it is? If not, change the shape before touching the colors. (saint11)
2. **Read at game size.** Look at it at the scale the game uses, not zoomed in. Is it clear in a glance?
3. **One light.** Is there one light direction, with a highlight where the light hits and a shadow on the far side? (Yu-2)
4. **Form, not outline.** Does the shading describe a volume (a ball, a box, a cylinder), or does it only trace the outline inward? (Yu-1, Yu-2)
5. **No banding.** Do bands of shade run parallel to the outline or to each other, pixel for pixel? Stagger them. The tool does not catch this. (Yu-1, cure)
6. **No jaggies.** Along a curve, do the step lengths change smoothly (3, 2, 1, 1, 2, 3) rather than jump (3, 1, 3)? The tool does not catch this. (Yu-1, cure)
7. **Hue shift.** Do the shadows lean toward one hue (cooler, often blue or purple) and the highlights toward another (warmer), instead of being the same color darker and lighter? A good palette already does this. (cure)
8. **No soft edges.** Is the outer edge free of in-between "anti-alias" colors? The background is unknown, so they would show as a halo. (Yu-1)
9. **Focus.** Is the most contrast where the player should look: the face, the dangerous part, the thing to collect?
10. **Character.** Is it stiff and grid-shaped, or does it have a lean, a curve, a feature of its own? (Yu-2, "cardboard designs")
11. **Family.** Next to the other sprites of the game, does it share their palette, outline, light, and level of detail?

## Part 3: characters

A character has one more job than an object: the player should like it, or at least read it as alive. What makes a face appealing has been studied, and at sprite size it comes down to a few proportions.

Mark a sprite as a character with `--character`, or list its name under `"characters"` in the sprite file. `check` then prints an appeal number and these findings. They are all `CHECK`: a villain may break them on purpose.

| Rule name | The standard | Why | Source |
| --- | --- | --- | --- |
| `no-eyes` | There are eyes inside the shape, clear of the outline. | Eyes are what make a shape read as alive. | Disney (appeal) |
| `faint-eyes` | The eyes are the darkest or the brightest thing in the face. | The face is where the player should look. | Yu-2 (readability) |
| `high-eyes` | The eyes sit at the middle of the head or below. | A large forehead with low eyes is the main cue of the baby schema. | Lorenz, Glocker |
| `tiny-eyes` | Each eye is more than one pixel when the head has room. | Large eyes are a baby schema cue. | Lorenz, Glocker |
| `close-eyes` | The eyes are at least two pixels and one eye-width apart. | Eyes that sit too close merge into one mark at this size. | project rule |
| `small-head` | The head is 40% of the height or more. Half is common ("two heads tall"). | A large head is a baby schema cue, and it is the only way to give a face enough pixels. | Lorenz, Glocker |
| `boxy-head` | The head does not fill its box corner to corner. | Round shapes read as friendly, square as sturdy, pointed as dangerous. | Lorenz (round features), shape language in character design |

The appeal number starts at 100 and loses points for each finding (40 for no eyes, 10 to 20 for the others). It counts features. It does not know whether the character has charm.

By eye, on the rendered PNG:

1. **Alive.** Does it look back at you? If not, fix the eyes first.
2. **Shape says role.** Round for the friendly, square for the sturdy, pointed for the dangerous. Does the main shape match what this character does in the game? (Disney, shape language)
3. **One feature to remember.** A hair tuft, big ears, a scarf, a tail. Can you name it in two words? (Yu-2, "cardboard designs")
4. **Not a mirror.** Is something off-center: the highlight, a tuft, a tilt? Perfect symmetry looks stiff. (Disney, "solid drawing" warns against twins)
5. **Short limbs.** Are arms and legs short and thick? Long thin limbs lose the cute read and break the chunky pixels rule. (Lorenz, Yu-2)
6. **Blush, cheeks, a mouth.** One or two pixels of warm color under the eyes adds warmth. More than that is noise.
7. **Hero and enemy differ in silhouette.** Can the player tell them apart as flat shapes?

## Sizes that work

| Use | Size |
| --- | --- |
| Pickup, bullet, particle | 8 to 12 |
| Player, enemy | 12 to 16 |
| Boss, large object | 24 to 32 |

Pick one size class per role and keep to it. Draw at the scale of 1 and let the game multiply: on a 540 by 960 stage, 16 pixel sprites at 4x are 64 pixels tall.

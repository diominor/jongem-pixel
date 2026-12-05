import pickups from '../examples/pickups.json';
import {
  critique,
  critiqueCharacter,
  drawSprite,
  generateSprite,
  PALETTE_NAMES,
  type PaletteName,
  palette,
  SPRITE_KINDS,
  type SpriteKind,
  silhouette,
  sprite,
  spriteText,
} from '../src/index.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const text = $<HTMLTextAreaElement>('text');
const stage = $<HTMLCanvasElement>('stage');
const background = $<HTMLInputElement>('background');
const paletteSelect = $<HTMLSelectElement>('palette');

function show(data: { rows: string[]; colors: Record<string, string> }): void {
  text.value = JSON.stringify(data, null, 2);
  update();
}

function update(): void {
  const ctx = stage.getContext('2d');
  if (!ctx) return;
  const findings = $('findings');
  findings.replaceChildren();
  let one: ReturnType<typeof sprite>;
  try {
    const data = JSON.parse(text.value) as { rows: string[]; colors: Record<string, string> };
    one = sprite(data.rows, data.colors);
  } catch (error) {
    $('facts').textContent = error instanceof Error ? error.message : String(error);
    return;
  }
  // Three views: at game size, enlarged, and as a flat shape.
  const big = Math.max(1, Math.floor(140 / one.height));
  stage.height = one.height * big + 20;
  ctx.fillStyle = background.value;
  ctx.fillRect(0, 0, stage.width, stage.height);
  drawSprite(ctx, one, 10, 10 + one.height * (big - 2), 2);
  drawSprite(ctx, one, 30 + one.width * 2, 10, big);
  drawSprite(ctx, silhouette(one), 50 + one.width * (big + 2), 10, big);

  const result = critique(one, { palette: palette(paletteSelect.value as PaletteName), background: background.value });
  $('facts').textContent =
    `score ${result.score} · ${result.facts.size} · ${result.facts.colors} colors · outline ${result.facts.outline} · light ${result.facts.light}`;
  const all = [...result.findings];
  if ($<HTMLInputElement>('character').checked) {
    const face = critiqueCharacter(one);
    $('facts').textContent += ` · appeal ${face.appeal} · eyes ${face.facts.eyes} · head ${Math.round(face.facts.headShare * 100)}% of height`;
    all.push(...face.findings);
  }
  for (const finding of all) {
    const line = document.createElement('p');
    line.className = `finding ${finding.level}`;
    const level = document.createElement('b');
    level.textContent = finding.level === 'fix' ? 'FIX' : 'CHECK';
    line.append(level, ` ${finding.rule}: ${finding.message}`);
    findings.append(line);
  }
  if (all.length === 0) {
    const line = document.createElement('p');
    line.className = 'finding';
    line.textContent = 'No known mistakes. Now look at it: is it clear, and does it have character?';
    findings.append(line);
  }
}

for (const [name, rows] of Object.entries(pickups.sprites)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = name;
  button.addEventListener('click', () => {
    const used = new Set(rows.join(''));
    const colors = Object.fromEntries(Object.entries(pickups.colors).filter(([key]) => used.has(key)));
    show({ rows, colors });
  });
  $('examples').append(button);
}
for (const name of SPRITE_KINDS) $<HTMLSelectElement>('kind').append(new Option(name, name));
for (const name of PALETTE_NAMES) paletteSelect.append(new Option(name, name));

$('generate').addEventListener('click', () => {
  show(
    spriteText(
      generateSprite({
        kind: $<HTMLSelectElement>('kind').value as SpriteKind,
        seed: Number($<HTMLInputElement>('seed').value) || 1,
        palette: paletteSelect.value as PaletteName,
      }),
    ),
  );
});
text.addEventListener('input', update);
background.addEventListener('input', update);
$('character').addEventListener('change', update);
paletteSelect.addEventListener('change', update);
($('examples').firstElementChild as HTMLButtonElement).click();

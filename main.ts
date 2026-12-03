import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

// The entry is only the glyph. This rationale never enters entry.txt.
// 1. Wallet likeness: a nearly empty reserve, with one red sliver left.
//    This is a metaphor for available funds, not a claim about live balances.
// 2. Comedy: even the wallet needs charging; payday is its missing charger.
// 3. Painful accuracy: not quite zero, just too little to do anything useful.
// 4. Recognition: the familiar low-battery warning reads as depleted reserves.
// 5. Format: one pictograph, no caption, variation selector, or newline.
// Rejections: money-with-wings loses on (2), an exhausted stock punchline;
// fire loses on (1), since burning can also mean a winning market;
// skull loses on (1), a reaction rather than a picture of remaining funds;
// cobweb loses on (4), a less immediate signal at small emoji sizes;
// hole loses on (4), with no clear direction or recognizable reserve level.

type WalletEntry = Readonly<{
  glyph: string;
  criteria: readonly [string, string, string, string, string];
  rejected: Readonly<Record<string, string>>;
}>;

const entry: WalletEntry = {
  glyph: '🪫',
  criteria: [
    'Wallet likeness: reserves almost empty, one red sliver remaining.',
    'Comedy: the wallet needs a charger; payday is nowhere near the socket.',
    'Accuracy: technically not broke, practically unable to afford anything.',
    'Recognition: a familiar low-reserve warning, readable without a caption.',
    'Format: one standalone pictograph, with no extra output characters.',
  ],
  rejected: {
    '💸': 'Criterion 2: familiar money-loss filler, less fresh than low battery.',
    '🔥': 'Criterion 1: could mean market success instead of an empty wallet.',
    '💀': 'Criterion 1: describes the owner reacting, not the wallet reserves.',
    '🕸️': 'Criterion 4: dust and neglect take longer to decode at emoji size.',
    '🕳️': 'Criterion 4: a hole is less explicit about reserves running low.',
  },
};

function validateGlyph(glyph: string): void {
  if (glyph.length === 0) {
    throw new Error('glyph must not be empty');
  }
  if (/[A-Za-z0-9]/u.test(glyph)) {
    throw new Error('glyph contains ASCII letters or digits');
  }
  if (/\s/u.test(glyph)) {
    throw new Error('glyph contains whitespace');
  }
  const points = Array.from(glyph);
  if (points.length < 1 || points.length > 280) {
    throw new Error('glyph must contain 1..280 code points');
  }
  const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
  if (Array.from(segmenter.segment(glyph)).length !== 1) {
    throw new Error('glyph must be exactly one grapheme cluster');
  }
  if (!/\p{Extended_Pictographic}/u.test(glyph)) {
    throw new Error('glyph must contain an Extended_Pictographic character');
  }
  // This entry needs no joiners, modifiers, combining marks, or selectors.
  // Require a bare pictograph so invisible additions cannot inflate the entry.
  if (!/^\p{Extended_Pictographic}$/u.test(glyph)) {
    throw new Error('glyph must be one bare pictograph without extra code points');
  }
}

function main(): void {
  validateGlyph(entry.glyph);
  const expected = Buffer.from(entry.glyph, 'utf8');
  if (expected.length < 1 || expected.length > 280) {
    throw new Error('UTF-8 output must contain 1..280 bytes');
  }
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const outputPath = join(outputDir, 'entry.txt');

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputPath, expected);
  const actual = readFileSync(outputPath);
  assert.ok(actual.equals(expected), 'entry.txt differs from composed UTF-8 bytes');

  const points = Array.from(entry.glyph, (point) =>
    `U+${point.codePointAt(0)!.toString(16).toUpperCase()}`,
  );
  console.error(`entry.txt: code points=${points.join(' ')}; bytes=${actual.length}`);
}

try {
  main();
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Entry refused: ${message}`);
  process.exitCode = 1;
}

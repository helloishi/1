// Draws the postcard (L-2e §4.11): a 1080×1350 canvas on the paper colour with 64 px margins, Instrument Sans (400 and
// 600 loaded first), the map picture in a frame 952 px wide and up to 700 px high, and the lines of postcardLines.ts,
// laid out from the bottom up so the credits and the address always fit. Colours
// and the font come from the CSS tokens (styles/tokens.css), never typed here. Returns the canvas; the caller makes the
// PNG data: URL. Lazy, with the postcard dialog.
import type { PostcardText } from './postcardLines';

export const POSTCARD_WIDTH = 1080;
export const POSTCARD_HEIGHT = 1350;
const MARGIN = 64;
const INNER = POSTCARD_WIDTH - 2 * MARGIN;
/** The picture's widest frame, 952×700 (§4.11): the picture is taken in this shape; its top and height follow the text. */
export const MAP_BOX = { x: MARGIN, y: 300, width: INNER, height: 700 } as const;

interface Paint {
  bg: string;
  ink: string;
  ink2: string;
  ink3: string;
  rule: string;
  font: string;
}

/** Fonts first, so the canvas never draws in a fallback face. */
export async function loadPostcardFonts(): Promise<void> {
  const font = readPaint().font;
  await Promise.all([
    document.fonts.load(`400 26px ${font}`),
    document.fonts.load(`600 64px ${font}`),
  ]);
  await document.fonts.ready;
}

/** Nothing is drawn below this line: 40 px above the card's bottom edge. */
const BOTTOM = POSTCARD_HEIGHT - 40;
/** The map frame never gets shorter than this; place lines give way first. */
const MAP_MIN_HEIGHT = 360;

export interface DrawnPostcard {
  canvas: HTMLCanvasElement;
  /** How many of the place lines fit (all of them unless the bottom block is unusually long). */
  placesDrawn: number;
}

/**
 * Laid out from the bottom up, so the credits and the address are never cut: the credits and the address sit on the
 * bottom margin, the always-line and the filter line above them; the summary, the concentration and the place lines
 * above those; the map frame takes the room left under the title (at most 700 px, at least 360 px). If even that
 * does not fit, place lines are left out from the last, never the credits.
 */
export function drawPostcard(text: PostcardText, picture: HTMLCanvasElement): DrawnPostcard {
  const paint = readPaint();
  const canvas = document.createElement('canvas');
  canvas.width = POSTCARD_WIDTH;
  canvas.height = POSTCARD_HEIGHT;
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('no 2D canvas for the postcard');
  context.fillStyle = paint.bg;
  context.fillRect(0, 0, POSTCARD_WIDTH, POSTCARD_HEIGHT);
  context.textBaseline = 'top';

  const block = (line: string, size: number, colour: string, weight = 400): Block => {
    context.font = fontOf(size, weight, paint.font);
    const parts = wrap(context, line, INNER);
    return { parts, size, colour, weight, height: parts.length * lineHeight(size) };
  };
  const draw = (item: Block, y: number): number => {
    context.font = fontOf(item.size, item.weight, paint.font);
    context.fillStyle = item.colour;
    let next = y;
    for (const part of item.parts) {
      context.fillText(part, MARGIN, next);
      next += lineHeight(item.size);
    }
    return next;
  };

  // The top: brand, `What AI names near`, the landmark (at most two lines).
  draw(block(text.brand, 26, paint.ink3), 64);
  const afterNear = draw(block(text.near, 34, paint.ink2), 120);
  const titleBottom = writeTitle(context, text.title, afterNear + 8, paint);

  // The bottom block, measured first.
  const credits = text.credits.map((line) => block(line, 16, paint.ink3));
  const always = block(text.always, 22, paint.ink);
  const filters = block(text.filters, 22, paint.ink2);
  const creditsHeight = credits.reduce((sum, item) => sum + item.height, 0);
  const creditsTop = BOTTOM - creditsHeight;
  const alwaysTop = creditsTop - 16 - always.height;
  const filtersTop = alwaysTop - 10 - filters.height;

  // The count lines, then the place lines that fit.
  const lines = text.lines.map((line, index) =>
    index === 0 ? block(line, 34, paint.ink) : block(line, 28, paint.ink2),
  );
  const places = text.places.map((line) => block(line, 28, paint.ink2));
  const stack = (items: readonly Block[]) => items.reduce((sum, item) => sum + item.height + 4, 0);
  const mapTop = titleBottom + 28;
  const room = (placeCount: number) =>
    filtersTop - 20 - stack([...lines, ...places.slice(0, placeCount)]) - 30 - mapTop;
  let placesDrawn = places.length;
  while (placesDrawn > 0 && room(placesDrawn) < MAP_MIN_HEIGHT) placesDrawn -= 1;
  const mapHeight = Math.max(MAP_MIN_HEIGHT, Math.min(MAP_BOX.height, room(placesDrawn)));

  drawPicture(context, picture, paint.rule, { ...MAP_BOX, y: mapTop, height: mapHeight });

  let y = mapTop + mapHeight + 30;
  for (const item of [...lines, ...places.slice(0, placesDrawn)]) y = draw(item, y) + 4;
  draw(filters, filtersTop);
  draw(always, alwaysTop);
  let creditY = creditsTop;
  for (const item of credits) creditY = draw(item, creditY);
  return { canvas, placesDrawn };
}

interface Block {
  parts: string[];
  size: number;
  colour: string;
  weight: number;
  height: number;
}

function fontOf(size: number, weight: number, font: string): string {
  return `${String(weight)} ${String(size)}px ${font}`;
}

function lineHeight(size: number): number {
  return Math.round(size * 1.25);
}

/** The landmark's name, 64 px weight 600, at most two lines (a longer name ends with `…`); returns its bottom. */
function writeTitle(
  context: CanvasRenderingContext2D,
  title: string,
  y: number,
  paint: Paint,
): number {
  context.font = `600 64px ${paint.font}`;
  context.fillStyle = paint.ink;
  const lines = wrap(context, title, INNER);
  const shown = lines.slice(0, 2);
  if (lines.length > 2) shown[1] = ellipsis(context, `${shown[1] ?? ''} ${lines[2] ?? ''}`, INNER);
  shown.forEach((line, index) => {
    context.fillText(line, MARGIN, y + index * 72);
  });
  return y + (shown.length - 1) * 72 + 64;
}

/** The picture scaled to cover the frame, centred (the landmark stays in the middle), inside a 2 px --rule line. */
function drawPicture(
  context: CanvasRenderingContext2D,
  picture: HTMLCanvasElement,
  rule: string,
  frame: { x: number; y: number; width: number; height: number },
) {
  const { x, y, width, height } = frame;
  const scale = Math.max(width / picture.width, height / picture.height);
  const sw = width / scale;
  const sh = height / scale;
  const sx = (picture.width - sw) / 2;
  const sy = (picture.height - sh) / 2;
  context.drawImage(picture, sx, sy, sw, sh, x, y, width, height);
  context.strokeStyle = rule;
  context.lineWidth = 2;
  context.strokeRect(x + 1, y + 1, width - 2, height - 2);
}

/** Words to lines no wider than `max`; a single word wider than that (an address) is cut where it must. */
function wrap(context: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ').flatMap((part) => cutLongWord(context, part, max))) {
    const next = line === '' ? word : `${line} ${word}`;
    if (line !== '' && context.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

function cutLongWord(context: CanvasRenderingContext2D, word: string, max: number): string[] {
  if (context.measureText(word).width <= max) return [word];
  const parts: string[] = [];
  let part = '';
  for (const char of word) {
    if (part !== '' && context.measureText(part + char).width > max) {
      parts.push(part);
      part = char;
    } else {
      part += char;
    }
  }
  if (part !== '') parts.push(part);
  return parts;
}

function ellipsis(context: CanvasRenderingContext2D, text: string, max: number): string {
  let cut = text;
  while (cut.length > 1 && context.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function readPaint(): Paint {
  const computed = getComputedStyle(document.documentElement);
  const read = (name: string): string => computed.getPropertyValue(name).trim();
  return {
    bg: read('--bg'),
    ink: read('--ink'),
    ink2: read('--ink-2'),
    ink3: read('--ink-3'),
    rule: read('--rule'),
    font: read('--font-ui'),
  };
}

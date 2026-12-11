/**
 * シャボン玉を、押したことば（着眼点）のまわりに置く場所を決める。
 * 一度置いた場所は動かさない（ほかのシャボン玉が消えても、詰めない）。
 * 座標はすべて、問題文とシャボン玉を入れる「舞台」の左上からの px。
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Item {
  id: string;
  /** どのことばのまわりに置くか（そのことばの位置） */
  anchor: Rect;
  w: number;
  h: number;
}

export interface Placed {
  /** 左上 */
  x: number;
  y: number;
  w: number;
  h: number;
}

const GAP = 8;
const STEP = 8;

function overlaps(a: Placed | Rect, b: Placed | Rect, gap: number): boolean {
  return a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
}

/**
 * 問題文の文字の四角（ブラウザが返す細かい四角）を、行ごとの四角にまとめる。
 * 行と行のすき間にシャボン玉を置けるように、問題文全体ではなく行ごとによける。
 */
export function groupLines(rects: Rect[]): Rect[] {
  const lines: Rect[] = [];
  const sorted = rects.filter((r) => r.w > 0 && r.h > 0).sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2));
  for (const r of sorted) {
    const line = lines.find((l) => {
      const overlap = Math.min(l.y + l.h, r.y + r.h) - Math.max(l.y, r.y);
      return overlap > Math.min(l.h, r.h) / 2;
    });
    if (!line) {
      lines.push({ ...r });
      continue;
    }
    const x = Math.min(line.x, r.x);
    const y = Math.min(line.y, r.y);
    line.w = Math.max(line.x + line.w, r.x + r.w) - x;
    line.h = Math.max(line.y + line.h, r.y + r.h) - y;
    line.x = x;
    line.y = y;
  }
  return lines;
}

/**
 * 行の四角を、行の高さ（line-height）いっぱいに広げる。
 * 文字の四角は字の高さしかないので、そのままでは行間の広い問題文で、シャボン玉が字のすぐ上や下に入りこむ。
 */
export function fillLineHeight(lines: Rect[], lineHeight: number): Rect[] {
  if (!(lineHeight > 0)) return lines;
  return lines.map((l) => (l.h >= lineHeight ? l : { ...l, y: l.y + l.h / 2 - lineHeight / 2, h: lineHeight }));
}

/**
 * まだ場所のないシャボン玉を、順番に置いていく。
 * - 問題文の行（lines）には重ねない（行のすき間には置ける）
 * - すでに置いたシャボン玉にも重ねない（fixed はそのまま）
 * - 舞台の幅（width）からはみ出さない。上は 0 より下
 * - ことばの中心に、できるだけ近い所を選ぶ
 */
export function placeBubbles(
  width: number,
  lines: Rect[],
  items: Item[],
  fixed: Record<string, Placed>,
): Record<string, Placed> {
  const result: Record<string, Placed> = { ...fixed };
  const taken = Object.values(fixed);
  const textBottom = Math.max(0, ...lines.map((l) => l.y + l.h));
  const bottomLimit = textBottom + 1200;
  for (const item of items) {
    if (result[item.id]) continue;
    const ax = item.anchor.x + item.anchor.w / 2;
    const ay = item.anchor.y + item.anchor.h / 2;
    let best: Placed | null = null;
    let bestScore = Infinity;
    for (let y = 0; y + item.h <= bottomLimit; y += STEP) {
      // 下へ行くほど遠くなるので、これより下はもう良い場所がない
      if (best && Math.abs(y + item.h / 2 - ay) > bestScore) break;
      for (let x = 0; x + item.w <= width; x += STEP) {
        const box = { x, y, w: item.w, h: item.h };
        const dx = x + item.w / 2 - ax;
        const dy = y + item.h / 2 - ay;
        // 横に離れるより、縦に離れるほうを少し軽くする（ことばの真上・真下に浮かびやすく）
        const score = Math.hypot(dx * 1.2, dy);
        if (score >= bestScore) continue;
        if (lines.some((l) => overlaps(box, l, 4))) continue;
        if (taken.some((t) => overlaps(box, t, GAP))) continue;
        best = box;
        bestScore = score;
      }
    }
    // 幅が足りないときは、左端に寄せていちばん下に置く
    const placed =
      best ??
      ({
        x: 0,
        y: Math.max(textBottom, ...taken.map((t) => t.y + t.h)) + GAP,
        w: item.w,
        h: item.h,
      } as Placed);
    result[item.id] = placed;
    taken.push(placed);
  }
  return result;
}

/** シャボン玉の大きさ（px）。ことばの長さ（字数のめやす）から決める。rem は 1rem の px。 */
export function bubbleSize(length: number, rem: number): { w: number; h: number } {
  // 太い丸文字なので、1字を少し広めに見積もる
  const glyph = 1.08 * rem;
  if (length <= 3) return { w: 4.4 * rem, h: 4.4 * rem };
  const maxText = 8.6 * rem;
  const textWidth = Math.min(maxText, length * glyph);
  const lines = Math.ceil((length * glyph) / maxText);
  return { w: textWidth + 2.4 * rem, h: Math.max(3.8 * rem, lines * 1.4 * glyph + 2 * rem) };
}

/** 舞台の高さ。問題文とすべてのシャボン玉が入るように。 */
export function stageHeight(lines: Rect[], placed: Placed[]): number {
  return Math.max(0, ...lines.map((l) => l.y + l.h), ...placed.map((p) => p.y + p.h)) + 12;
}

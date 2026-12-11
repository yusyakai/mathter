import { describe, expect, it } from "vitest";
import { bubbleSize, fillLineHeight, groupLines, placeBubbles, stageHeight, type Placed } from "./bubbleLayout";

const text = { x: 0, y: 100, w: 400, h: 60 };
const anchor = { x: 180, y: 130, w: 40, h: 24 };
const item = (id: string) => ({ id, anchor, w: 70, h: 70 });
const overlap = (a: Placed, b: Placed) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("シャボン玉の置き場所", () => {
  it("問題文にもほかのシャボン玉にも重ならず、舞台からはみ出さない", () => {
    const placed = placeBubbles(400, [text], ["a", "b", "c", "d", "e", "f"].map(item), {});
    const list = Object.values(placed);
    expect(list).toHaveLength(6);
    for (const p of list) {
      expect(overlap(p, text)).toBe(false);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w).toBeLessThanOrEqual(400);
      expect(p.y).toBeGreaterThanOrEqual(0);
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) expect(overlap(list[i], list[j])).toBe(false);
    }
  });

  it("ことばの近く（真上か真下あたり）に置く", () => {
    const p = placeBubbles(400, [text], [item("a")], {}).a;
    const cx = p.x + p.w / 2;
    expect(Math.abs(cx - 200)).toBeLessThan(40);
    expect(p.y + p.h <= text.y || p.y >= text.y + text.h).toBe(true);
  });

  it("すでに置いたシャボン玉は動かさない。1つ消えても、ほかは同じ場所", () => {
    const first = placeBubbles(400, [text], ["a", "b", "c"].map(item), {});
    const { b: _gone, ...rest } = first;
    const again = placeBubbles(400, [text], ["a", "c", "d"].map(item), rest);
    expect(again.a).toEqual(first.a);
    expect(again.c).toEqual(first.c);
    expect(again.d).toBeDefined();
  });

  it("舞台の高さは、すべてのシャボン玉が入る高さ", () => {
    const placed = Object.values(placeBubbles(300, [text], ["a", "b", "c", "d", "e", "f", "g"].map(item), {}));
    const h = stageHeight([text], placed);
    for (const p of placed) expect(p.y + p.h).toBeLessThanOrEqual(h);
  });

  it("ことばが長いほど、シャボン玉は横に大きい", () => {
    expect(bubbleSize(2, 16)).toEqual(bubbleSize(3, 16));
    expect(bubbleSize(9, 16).w).toBeGreaterThan(bubbleSize(4, 16).w);
  });
});

describe("問題文の行", () => {
  it("細かい四角を、行ごとにまとめる", () => {
    const lines = groupLines([
      { x: 0, y: 10, w: 50, h: 20 },
      { x: 60, y: 8, w: 40, h: 26 },
      { x: 0, y: 110, w: 30, h: 20 },
      { x: 0, y: 0, w: 0, h: 0 },
    ]);
    expect(lines).toEqual([
      { x: 0, y: 8, w: 100, h: 26 },
      { x: 0, y: 110, w: 30, h: 20 },
    ]);
  });

  it("行の高さいっぱいに広げる（行間の広い問題文で、字のすぐ上や下に入りこまないように）", () => {
    expect(fillLineHeight([{ x: 0, y: 40, w: 100, h: 30 }], 110)).toEqual([{ x: 0, y: 0, w: 100, h: 110 }]);
    expect(fillLineHeight([{ x: 0, y: 40, w: 100, h: 120 }], 110)).toEqual([{ x: 0, y: 40, w: 100, h: 120 }]);
    // 行の高さが分からないときは、そのまま
    expect(fillLineHeight([{ x: 0, y: 40, w: 100, h: 30 }], NaN)).toEqual([{ x: 0, y: 40, w: 100, h: 30 }]);
  });

  it("行と行のすき間が広ければ、そこに置ける", () => {
    const lines = [
      { x: 0, y: 100, w: 400, h: 24 },
      { x: 0, y: 220, w: 400, h: 24 },
    ];
    const near = { x: 180, y: 100, w: 40, h: 24 };
    const p = placeBubbles(400, lines, [{ id: "a", anchor: near, w: 70, h: 70 }], {}).a;
    expect(p.y).toBeGreaterThanOrEqual(124);
    expect(p.y + p.h).toBeLessThanOrEqual(220);
  });
});

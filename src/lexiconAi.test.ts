import { describe, expect, it } from "vitest";
import lexicon from "./data/lexicon.json";
import {
  type Additions,
  type Current,
  checkAdditions,
  checkReport,
  casesOfAdditions,
  compareReport,
  copyScore,
  currentLexicon,
  exportCurrent,
  parseAdditions,
  parseSource,
  predict,
  withAdditions,
  builtin,
} from "./lexiconAi";
import type { LexiconData } from "./types";

const current: Current = {
  unit: "数学Ⅰ 2次関数",
  terms: [
    { id: "t-maxmin", label: "最大値・最小値", unit: "単元をまたぐことば", aliases: ["最小値", "最大値"] },
    { id: "t-quadfn", label: "2次関数", unit: "数学Ⅰ 2次関数", aliases: ["2次関数"] },
  ],
  methods: [
    { id: "m-complete-square", unit: "数学Ⅰ 2次関数", title: "平方完成", detail: "頂点が分かる形にする。" },
    { id: "m-derivative", unit: "数学Ⅱ", title: "微分", detail: "増減を調べる。" },
  ],
  entries: [{ term: "t-maxmin", method: "m-complete-square", units: ["数学Ⅰ 2次関数"] }],
  patterns: [{ id: "complete-square", unit: "数学Ⅰ 2次関数", trigger: "2次関数", idea: "平方完成" }],
};

const source = `# 数学Ⅰ 2次関数

## 共テ-R7本-1A-2
2次関数 $y=x^2-4x+3$ がある。

### 共テ-R7本-1A-2-(1)
$0\\le x\\le 3$ における最小値は ［ア］ である。

### 共テ-R7本-1A-2-(2)
グラフが切り取る線分の長さは ［イ］ である。

## 自作-01-問1
2次関数 $y=x^2$ の最小値を求めよ。
`;

const example = (over: Partial<Additions["examples"][number]> = {}) => ({
  source: "共テ-R7本-1A-2-(1)",
  text: "2次関数 $y=x^2+2x$ の $-2\\le x\\le 1$ での最小値を求めよ。",
  methods: ["m-complete-square"],
  tempting: [{ method: "m-derivative", why: "平方完成で足りる" }],
  terms: [],
  answer: "",
  ...over,
});

const additions = (over: Partial<Additions> = {}): Additions => ({
  version: "v4",
  unit: "数学Ⅰ 2次関数",
  terms: [{ id: "new:cut", label: "切り取る線分", unit: "数学Ⅰ 2次関数", aliases: ["切り取る線分"] }],
  methods: [{ id: "new:root-diff", unit: "数学Ⅰ 2次関数", title: "交点の差で長さ", detail: "2つの解の差を考える。" }],
  entries: [
    { term: "t-maxmin", method: "m-derivative" },
    { term: "new:cut", method: "new:root-diff" },
  ],
  examples: [
    example(),
    example({
      source: "共テ-R7本-1A-2-(2)",
      text: "2次関数 $y=x^2-6x+5$ のグラフが切り取る線分の長さを求めよ。",
      methods: ["new:root-diff"],
      tempting: [],
    }),
    example({ source: "自作-01-問1", text: "2次関数 $y=x^2$ の最小値を求めよ。", tempting: [] }),
  ],
  proposals: [],
  ...over,
});

const whats = (list: { what: string }[]) => list.map((x) => x.what).join("\n");

describe("資料から辞書を作る道具", () => {
  it("source.md を小問ごとに分け、共通の文を前に付ける", () => {
    const qs = parseSource(source);
    expect(qs.map((q) => q.label)).toEqual(["共テ-R7本-1A-2-(1)", "共テ-R7本-1A-2-(2)", "自作-01-問1"]);
    expect(qs[0].text).toContain("2次関数 $y=x^2-4x+3$ がある。");
    expect(qs[0].text).toContain("最小値");
    expect(qs[2].text).toBe("2次関数 $y=x^2$ の最小値を求めよ。");
  });

  it("足す分を読む（```json の囲みを外し、欠けた欄は空にする）", () => {
    const r = parseAdditions('```json\n{"version":"v1","unit":"u","methods":[{"id":"new:a","unit":"u","title":"t","detail":"d","pattern":"p"}]}\n```');
    if (typeof r === "string") throw new Error(r);
    expect(r.add.terms).toEqual([]);
    expect(r.add.methods[0].patternId).toBe("p");
    expect(r.notes).toEqual([]);
    expect(typeof parseAdditions("{")).toBe("string");
  });

  it("LaTeX のバックスラッシュが1つでも、直して読む（\\frac が改ページ文字にならない）", () => {
    const r = parseAdditions('{"examples":[{"source":"a","text":"$\\dfrac{1}{2}$ と $\\frac12$ と $\\\\times$","methods":[]}]}');
    if (typeof r === "string") throw new Error(r);
    expect(r.add.examples[0].text).toBe("$\\dfrac{1}{2}$ と $\\frac12$ と $\\times$");
    expect(r.notes.length).toBe(1);
  });

  it("今の辞書を書き出す。単元を除くときは、その単元にかかわる連想も除く", () => {
    const lex = lexicon as LexiconData;
    const unit = "数学Ａ 場合の数と確率";
    const all = exportCurrent(lex, builtin.patterns, unit);
    const without = exportCurrent(lex, builtin.patterns, unit, true);
    expect(all.terms.length).toBe(lex.terms.length);
    expect(without.terms.some((t) => t.unit === unit)).toBe(false);
    expect(without.methods.some((m) => m.unit === unit)).toBe(false);
    expect(without.patterns.some((p) => p.unit === unit)).toBe(false);
    const terms = new Set(without.terms.map((t) => t.id));
    const methods = new Set(without.methods.map((m) => m.id));
    expect(without.entries.every((e) => terms.has(e.term) && methods.has(e.method))).toBe(true);
    // ほかの単元のことばの連想も、すべて入る（「または」→「重なりを1回引く」を作り直さないため）
    expect(all.entries.length).toBe(lex.entries.length);
    expect(without.entries.length).toBe(lex.entries.filter((e) => terms.has(e.term) && methods.has(e.method)).length);
    expect(without.entries.some((e) => e.term === "t-or" && e.method === "m-incl")).toBe(true);
  });

  it("根拠と形がそろった足す分は通る", () => {
    const r = checkAdditions(additions(), current, parseSource(source));
    expect(whats(r.errors)).toBe("");
    expect(r.counts).toMatchObject({ newTerms: 1, newMethods: 1, entries: 2, examples: 3, questionsWithExample: 3 });
  });

  it("資料の文にない書き方や、数式の一部だけの書き方は通らない", () => {
    const add = additions({
      terms: [
        { id: "new:cut", label: "切り取る線分", unit: "数学Ⅰ 2次関数", aliases: ["切り取る線分", "放物線"] },
        { id: "new:range", label: "範囲", unit: "数学Ⅰ 2次関数", aliases: ["\\le x\\le"] },
      ],
    });
    const errors = whats(checkAdditions(add, current, parseSource(source)).errors);
    expect(errors).toContain("書き方「放物線」が、資料の文に見つかりません。");
    expect(errors).toContain("数式の一部にしかなく");
  });

  it("くらべの報告に、資料の問いごとのシャボン玉を出す（その問いから作った例は除いて数える）", () => {
    const add = additions();
    const lex = withAdditions(currentLexicon(current), add);
    const qs = parseSource(source);
    const rival = { name: "AI", add, lex, check: checkAdditions(add, current, qs), score: predict(lex, casesOfAdditions(add)) };
    const now = currentLexicon(current);
    const report = compareReport(current.unit, qs, now, predict(now, []), [rival]);
    const part = report.split("## 資料の問いでの出方")[1].split("## 辞書の決まりの候補")[0];
    expect(part).toContain("### 共テ-R7本-1A-2-(2)");
    // 1問あたりの数のまとめ（AIは ✓ の割合も）
    expect(part).toMatch(/\| 今の辞書 \| [\d.]+ \| [\d.]+ \| [\d.]+ \| [\d.]+ \| — \| — \| — \| — \|$/m);
    expect(part).toMatch(/\| AI \| [\d.]+ \| [\d.]+ \| [\d.]+ \| [\d.]+ \| \d+% \| \d+% \| \d+% \| (\d+%|—) \|$/m);
    expect(part).toMatch(/\| AI \| [^|]*切り取る線分[^|]* \| [^|]*交点の差で長さ[◎○△]✓/);
  });

  it("$ で囲んでいない数式は通らない（アプリで記号のまま出る）", () => {
    const add = additions({
      methods: [{ id: "new:root-diff", unit: "数学Ⅰ 2次関数", title: "順列（_n\\mathrm{P}_r）", detail: "2つの解の差を考える。" }],
      examples: [example({ text: "2次関数 y=x^2+2x の \\frac{1}{2}\\le x\\le 1 での最小値を求めよ。" })],
    });
    const errors = whats(checkAdditions(add, current, parseSource(source)).errors);
    expect(errors).toContain("題に、$ で囲んでいない数式（「_n」「\\mathrm{P}」「_r」）があります。");
    expect(errors).toContain("$ で囲んでいない数式（「^2」「\\frac{1}」「\\le」）があります。");
  });

  it("確かめの結果に、足す分の中身を人が読む形で付ける", () => {
    const add = additions();
    const lex = withAdditions(currentLexicon(current), add);
    const qs = parseSource(source);
    const report = checkReport("a.json", add, checkAdditions(add, current, qs), predict(lex, casesOfAdditions(add)), lex);
    const part = report.split("## 中身")[1];
    expect(part).toContain("- 切り取る線分：切り取る線分");
    expect(part).toContain("- 最大値・最小値 → 微分");
    expect(part).toContain("#### 共テ-R7本-1A-2-(2)");
    expect(part).toContain("- 使う：交点の差で長さ");
    expect(part).toContain("- 使わない：微分（平方完成で足りる）");
  });

  it("1文字の書き方は、ほかのことばの中で押せる所を知らせる", () => {
    const qs = parseSource("# u\n\n## 自作-01-問1\nさいころを2回投げ、1回目に出た目を $a$ とする。\n");
    const add = additions({ terms: [{ id: "new:face", label: "出た目", unit: "数学Ⅰ 2次関数", aliases: ["出た目", "目"] }] });
    const warnings = whats(checkAdditions(add, current, qs).warnings);
    expect(warnings).toContain("書き方「目」は1文字なので");
    expect(warnings).toContain("回目");
    // 同じことばの長い書き方（出た目）で押せる所は出さない
    expect(warnings).not.toContain("出た目");
  });

  it("根拠の例がない連想と、どのことばからも出ない「使わない解き方」は通らない", () => {
    const add = additions({ entries: [{ term: "new:cut", method: "new:root-diff" }, { term: "new:cut", method: "m-complete-square" }] });
    const errors = whats(checkAdditions(add, current, parseSource(source)).errors);
    expect(errors).toContain("根拠の例がありません");
    expect(errors).toContain("使わない解き方「微分」が、この例のどのことばからの連想にもありません");
  });

  it("類題に、もとの問いにない辞書のことばを入れたり、文を写したりすると通らない", () => {
    const add = additions({
      examples: [
        example({ text: "放物線でない2次関数 $y=x^2$ の切り取る線分と最小値を求めよ。" }),
        example({ source: "共テ-R7本-1A-2-(2)", text: "2次関数 $y=x^2-4x+3$ がある。\nグラフが切り取る線分の長さは ［イ］ である。", methods: ["new:root-diff"], tempting: [] }),
      ],
    });
    const errors = whats(checkAdditions(add, current, parseSource(source)).errors);
    expect(errors).toContain("もとの問いにない辞書のことばが入っています（切り取る線分）");
    expect(errors).toContain("もとの問いの文に近すぎます");
    expect(copyScore("abcdefgh", "xxabcdefghxx").longest).toBe(8);
  });

  it("写しの割合は辞書のことばを除いて数え、数式は見える文字でくらべる", () => {
    // 短い類題は辞書のことばが多いので、ことばを除かないと割合が高くなる
    const original = "2次関数 $y=x^2-4x+3$ がある。\nグラフが切り取る線分の長さは ［イ］ である。";
    const similar = "2次関数 $y=x^2-6x+5$ のグラフが切り取る線分の長さを求めよ。";
    const lex = withAdditions(currentLexicon(current), additions());
    expect(copyScore(similar, original).shared).toBeGreaterThan(0.4);
    expect(copyScore(similar, original, lex).shared).toBeLessThan(0.4);
    // 「\mathrm{A}」は「A」1字として数える（人の名前の記号を同じにしただけで、長い写しにならない）
    expect(copyScore("$\\mathrm{A},\\mathrm{B},\\mathrm{C}$ の3人で試合をする。", "$\\mathrm{A},\\mathrm{B},\\mathrm{C}$ の3人でリーグ戦を行う。").longest).toBe(9);
  });

  it("ヒントに資料の式を書いたり、題を長くしたりすると通らない", () => {
    const add = additions({
      methods: [{ id: "new:root-diff", unit: "数学Ⅰ 2次関数", title: "交点の差で長さを求めてから、ほかの長さと比べて考える", detail: "$y=x^2-4x+3$ の解の差。" }],
    });
    const errors = whats(checkAdditions(add, current, parseSource(source)).errors);
    expect(errors).toContain("題が長すぎます");
    expect(errors).toContain("資料か内蔵の問題の式と同じです");
  });

  it("出してはいけないことばが入っていると通らない", () => {
    const add = additions({ proposals: [{ about: "その他", text: "○○高校の定期テストより", why: "" }] });
    const errors = whats(checkAdditions(add, current, parseSource(source), { forbidden: ["○○高校"] }).errors);
    expect(errors).toContain("出してはいけないことば「○○高校」");
  });

  it("予測テスト：使う解き方は大きく出る。使わない解き方は、辞書の決まりがあれば消せる", () => {
    const add = additions({
      terms: [],
      methods: [],
      entries: [
        { term: "t-maxmin", method: "m-derivative" },
        { term: "t-quadfn", method: "m-complete-square" },
      ],
      examples: [1, 2, 3, 4].map((n) =>
        example({ source: `自作-01-問${n}`, text: `2次関数 $y=x^2+${n}x$ の最小値を求めよ。`, tempting: [{ method: "m-derivative", why: "" }] }),
      ),
    });
    const lex = withAdditions(currentLexicon(current), add);
    const s = predict(lex, casesOfAdditions(add));
    expect(s).toMatchObject({ cases: 4, used: 4, usedShown: 4, usedLarge: 4, usedPopped: 0, tempting: 4, temptingShown: 4, temptingPopped: 0 });
    const rule = { id: "r-1", unit: "数学Ⅰ 2次関数", term: "t-quadfn", method: "m-derivative", reason: "2次関数なので平方完成で足りる。" };
    const ruled = predict({ ...lex, rules: [rule] }, casesOfAdditions(add));
    expect(ruled).toMatchObject({ usedPopped: 0, temptingPopped: 4 });
  });
});

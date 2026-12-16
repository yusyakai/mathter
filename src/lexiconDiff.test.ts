import { describe, expect, it } from "vitest";
import { builtinLexicon } from "./data/lexicon";
import file from "./data/lexicon.json?raw";
import { problems } from "./data/problems";
import { planProblem, spotProblem, validateLexicon, type EntryOutcome } from "./lexicon";
import { affectedProblems, exampleName, lexiconChanges, outcomeText, sameOutcome, termUses } from "./lexiconDiff";
import { formatLexicon, parseLexicon } from "./lexiconStore";
import type { LexiconData } from "./types";

const byId = (id: string) => problems.find((p) => p.id === id)!;

/** 連想を1つ直した辞書。 */
function withEntry(id: string, patch: object): LexiconData {
  return { ...builtinLexicon, entries: builtinLexicon.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) };
}

/** 2次関数の単元で、最小値を1つの文字で表して求める例を、n問足した辞書。 */
function withOneVarExamples(n: number): LexiconData {
  const added = Array.from({ length: n }, (_, i) => ({
    id: `x-test-${i + 1}`,
    unit: "数学Ⅰ 2次関数",
    text: `$x+y=${i + 2}$ のとき、$x^2+y^2$ の最小値を求めよ。`,
    methods: ["m-one-var"],
  }));
  return { ...builtinLexicon, examples: [...builtinLexicon.examples, ...added] };
}

const ruledBy = (o: EntryOutcome | undefined) => (o?.kind === "shown" ? o.ruled.map((r) => r.fragmentId) : []);

describe("辞書のファイル", () => {
  it("src/data/lexicon.json は、画面から書き出したファイルと同じ形（1つ1行）になっている", () => {
    expect(
      file === formatLexicon(builtinLexicon),
      "lexicon.json は書き出しと同じ形（解き方・ことば・連想・問題文の例を1つ1行）にする",
    ).toBe(true);
  });

  it("書き出して読み込むと、もとと同じ辞書になる", () => {
    expect(parseLexicon(formatLexicon(builtinLexicon))).toEqual(builtinLexicon);
  });

  it("辞書でないファイルや、古い形の辞書は、理由を返す", () => {
    expect(typeof parseLexicon("{")).toBe("string");
    expect(parseLexicon('{"axes": [], "terms": [], "entries": []}')).toContain("古い形");
    expect(parseLexicon('{"terms": [], "entries": []}')).toContain("4つがありません");
    expect(parseLexicon('{"methods": [], "terms": [{"id": 1}], "entries": [], "examples": []}')).toContain("ことば");
  });
});

describe("問題での出方", () => {
  it("出る（大きさ・消せる理由）と、問題に同じ連想があるので出ない、を見分ける", () => {
    const problem = byId("quadratic-min");
    const plan = planProblem(problem, builtinLexicon);
    const maxmin = plan.find((f) => f.term.id === "t-maxmin")!;
    const outcome = (id: string) => maxmin.results.find((r) => r.entry.id === id)!.outcome;
    // 「定義域」（f3）があるので、単元の辞書の決まりで消せる
    expect(ruledBy(outcome("maxmin.no-extreme"))).toContain("f3");
    // 問題に手で書いた「平方完成」（a1）と同じ
    expect(outcome("maxmin.complete-square")).toEqual({ kind: "same", as: "a1" });
    expect(outcomeText(outcome("maxmin.no-extreme"), problem)).toMatch(/^小さく出る。「.+」があるので消せる（辞書の決まり）$/);
    expect(outcomeText(outcome("maxmin.complete-square"), problem)).toBe("出ない（問題に同じ連想が書いてある）");
  });

  it("辞書の連想どうしが同じときは、まとめて出すと書く", () => {
    const problem = spotProblem(byId("logic-set-count"), builtinLexicon);
    const set = planProblem(problem, builtinLexicon).find((f) => f.term.id === "t-set")!;
    const venn = set.results.find((r) => r.title === "ベン図をかく")!;
    expect(venn.outcome.kind).toBe("same");
    expect(outcomeText(venn.outcome, problem, set.fragmentId)).toMatch(/^「.+」の連想と同じなので、まとめて出す/);
  });

  it("問題文の例を足すと、変わった問題と、前の出方が分かる（大きさが変わる）", () => {
    const changed = withOneVarExamples(6);
    expect(validateLexicon(changed)).toEqual([]);
    const ids = affectedProblems(problems, builtinLexicon, changed).map((p) => p.id);
    expect(ids).toContain("quadratic-min");
    // ほかの単元の問題は、2次関数の単元の例では変わらない
    expect(ids).not.toContain("trig-cosine-area");
    expect(ids).not.toContain("amgm-min");
    const use = termUses([byId("quadratic-min")], "t-maxmin", changed, builtinLexicon)[0];
    const one = use.results.find((r) => r.entryId === "maxmin.one-var")!;
    expect(one.before).toBeDefined();
    expect(sameOutcome(one.before, one.outcome)).toBe(false);
  });

  it("連想の言い方を直すと、その連想が出る問題だけが変わる", () => {
    const changed = withEntry("maxmin.one-var", { title: "1つの文字にする" });
    const ids = affectedProblems(problems, builtinLexicon, changed).map((p) => p.id);
    expect(ids).toContain("quadratic-min");
    expect(ids).not.toContain("trig-cosine-area");
    const use = termUses([byId("quadratic-min")], "t-maxmin", changed)[0];
    expect(use.results.map((r) => r.title)).toContain("1つの文字にする");
  });

  it("辞書の決まりを足すと、その単元の、きっかけのことばがある問題だけが変わる", () => {
    const rule = { id: "r-test", unit: "数学Ⅰ 2次関数", term: "t-quadfn", method: "m-one-var", reason: "2次関数なので、もう1つの文字で表されている。" };
    const changed = { ...builtinLexicon, rules: [...builtinLexicon.rules, rule] };
    const ids = affectedProblems(problems, builtinLexicon, changed).map((p) => p.id);
    expect(ids).toContain("quadratic-min");
    expect(ids).not.toContain("quadratic-word-area");
    expect(ids).not.toContain("probability-at-least");
  });
});

describe("辞書の変更点", () => {
  it("足した・直した・消したを、名前で並べる", () => {
    const next: LexiconData = {
      methods: [...builtinLexicon.methods, { id: "m-new-1", unit: "数学Ⅰ 2次関数", title: "表をかく", detail: "値を並べる。" }],
      terms: builtinLexicon.terms,
      entries: [
        ...withEntry("maxmin.derivative", { title: "微分してみる" }).entries.filter((e) => e.id !== "maxmin.amgm"),
        { id: "quadfn.new1", term: "t-quadfn", method: "m-new-1", units: ["数学Ⅰ 2次関数"] },
      ],
      examples: [...builtinLexicon.examples, { id: "x-new-1", unit: "数学Ⅰ 2次関数", text: "2次関数 $y=x^2$ の値の表をかけ。", methods: ["m-new-1"] }],
      rules: builtinLexicon.rules,
    };
    expect(lexiconChanges(builtinLexicon, next)).toEqual([
      { what: "解き方", kind: "足した", name: "表をかく" },
      { what: "連想", kind: "直した", name: "微分してみる（最大値・最小値）" },
      { what: "連想", kind: "足した", name: "表をかく（2次関数）" },
      { what: "連想", kind: "消した", name: "相加平均・相乗平均（最大値・最小値）" },
      { what: "問題文の例", kind: "足した", name: "2次関数 y=x^2 の値の表をかけ。" },
    ]);
  });

  it("問題文の例の名前は、はじめの方の文字（内蔵の問題は、そう書く）", () => {
    expect(exampleName({ id: "x", text: "あ".repeat(30), methods: [] })).toBe(`${"あ".repeat(24)}…`);
    expect(exampleName({ id: "x", problem: "quadratic-min", methods: [] })).toBe("内蔵の問題（quadratic-min）");
  });

  it("ない解き方・同じ組み合わせ・ことばの書き方の重なり・解き方のない例は、検査で分かる", () => {
    expect(validateLexicon(withEntry("maxmin.derivative", { method: "m-nothing" })).join()).toContain("解き方がありません");
    expect(validateLexicon(withEntry("maxmin.derivative", { method: "m-amgm" })).join()).toContain("同じ解き方の連想が2つ");
    const overlap = {
      ...builtinLexicon,
      terms: builtinLexicon.terms.map((t) => (t.id === "t-quadfn" ? { ...t, aliases: [...t.aliases, "最小値"] } : t)),
    };
    expect(validateLexicon(overlap).join()).toContain("重なっています");
    const empty = { ...builtinLexicon, examples: [...builtinLexicon.examples, { id: "x-empty", text: "あ", methods: [] }] };
    expect(validateLexicon(empty).join()).toContain("使う解き方を選んでください");
  });
});

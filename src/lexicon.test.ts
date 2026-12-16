import katex from "katex";
import { describe, expect, it } from "vitest";
import { builtinLexicon as lex } from "./data/lexicon";
import { patterns } from "./data/patterns";
import { problems } from "./data/problems";
import { displayLength, TITLE_GUIDE } from "./editor/draft";
import {
  chance,
  checkLexSettings,
  corpusOf,
  entriesOf,
  entryDetail,
  entryTitle,
  expandProblem,
  findTerms,
  fragmentText,
  isWordSpot,
  lexId,
  likelySize,
  planProblem,
  PRIOR,
  resolveFragment,
  settingFragmentId,
  spotProblem,
  suggestTerm,
  termProfile,
  unitLexicon,
  validateLexicon,
  wordSpans,
} from "./lexicon";
import { isLexId, shownAt, triggersOf, validateProblem, verdictOf } from "./thoughts";
import type { Association, LexiconData, Problem } from "./types";

const byId = (id: string) => problems.find((p) => p.id === id)!;
const logit = (p: number) => Math.log(p / (1 - p));

/** $…$ の中が KaTeX で読めること */
function expectMath(text: string, where: string) {
  text.split("$").forEach((part, i) => {
    if (i % 2 === 1) expect(() => katex.renderToString(part, { throwOnError: true }), where).not.toThrow();
  });
}

/** ことばだけの着眼点でできた、ためしの問題（単元は、その単元の辞書を使うため） */
const trial = (pairs: [string, string][], unit = "数学Ａ 場合の数と確率"): Problem => ({
  id: "trial",
  title: "",
  unit,
  segments: pairs.map(([text], i) => ({ text, fragmentId: `f${i + 1}` })),
  fragments: pairs.map(([, term], i) => ({ id: `f${i + 1}`, priority: i + 1, term })),
  associations: [],
  combinations: [],
  skeleton: [],
  solution: [],
});

const find = (p: Problem, id: string): Association => {
  const a = p.associations.find((x) => x.id === id);
  if (!a) throw new Error(`${id} がない`);
  return a;
};

describe("連想辞書のデータ", () => {
  it("中身に誤りがない", () => {
    expect(validateLexicon(lex)).toEqual([]);
  });

  it("言い方は短く、数式が書けていて、型は連想の型の一覧にある", () => {
    const patternIds = new Set(patterns.map((p) => p.id));
    for (const m of lex.methods) {
      expect(displayLength(m.title), m.title).toBeLessThanOrEqual(TITLE_GUIDE);
      if (m.patternId) expect(patternIds.has(m.patternId), m.id).toBe(true);
      expectMath(m.title, m.id);
      expectMath(m.detail, m.id);
    }
    for (const e of lex.entries) {
      expect(displayLength(entryTitle(e, lex)), e.id).toBeLessThanOrEqual(TITLE_GUIDE);
      expectMath(entryTitle(e, lex), e.id);
      expectMath(entryDetail(e, lex), e.id);
    }
    for (const x of lex.examples) if (x.text) expectMath(x.text, x.id);
  });

  it("どの連想にも、裏付けになる問題文の例がある（そのことばが出てきて、その解き方を使う例）", () => {
    const missing = lex.entries.filter((e) => chance(e.term, e.method, lex).k === 0).map((e) => e.id);
    expect(missing).toEqual([]);
  });

  it("内蔵の問題は、すべて問題文の例になっていて、着眼点は辞書のことばにひも付いている", () => {
    const termIds = new Set(lex.terms.map((t) => t.id));
    for (const p of problems) {
      expect(lex.examples.some((x) => x.problem === p.id), p.id).toBe(true);
      for (const f of p.fragments) if (f.term) expect(termIds.has(f.term), `${p.id} ${f.id}`).toBe(true);
    }
  });
});

describe("ことばは、問題文の言い方のまま", () => {
  it("「並べる」「選ぶ」「何通り」は別のことば（解き方の名前に言いかえない）", () => {
    expect(findTerms("7人の中から3人を選んで1列に並べる方法は何通りあるか。", lex).sort()).toEqual(
      ["t-arrange", "t-choose", "t-ways"].sort(),
    );
    // 同じ「順列」でも、ことばによって起こりやすさがちがう
    expect(chance("t-choose", "m-comb", lex).p).toBeGreaterThan(chance("t-choose", "m-perm", lex).p);
    expect(chance("t-arrange", "m-perm", lex).p).toBeGreaterThan(chance("t-arrange", "m-comb", lex).p);
  });

  it("約数と倍数、接線と円は、別のことば", () => {
    expect(suggestTerm("約数", lex)).toBe("t-divisor");
    expect(suggestTerm("倍数", lex)).toBe("t-multiple");
    expect(suggestTerm("接線", lex)).toBe("t-tangent");
    // 「接線」からは、円の接線・放物線の接線・微分のどれも思い浮かぶ
    const methods = entriesOf("t-tangent", lex).map((e) => e.method);
    expect(methods).toEqual(expect.arrayContaining(["m-tangent-radius", "m-double-root", "m-tangent-slope"]));
  });

  it("長い書き方を先に取り、その中の短い書き方は数えない", () => {
    expect(findTerms("504と1188の最大公約数を求めよ。", lex)).toEqual(["t-gcd"]);
    expect(suggestTerm("円に内接する四角形", lex)).toBe("t-on-circle");
    expect(findTerms("男子どうしが隣り合わない並び方", lex)).toEqual(["t-nonadjacent", "t-arrange"]);
    // 範囲の「90°」は直角ではない
    expect(findTerms("$0^\\circ<\\theta<90^\\circ$ のとき", lex)).not.toContain("t-right");
    expect(findTerms("$\\angle A=90^\\circ$ のとき", lex)).toContain("t-right");
  });

  it("着眼点の文字から、ことばを見つける", () => {
    expect(suggestTerm("最小値", lex)).toBe("t-maxmin");
    expect(suggestTerm("2次関数", lex)).toBe("t-quadfn");
    expect(suggestTerm("$0\\le x\\le 2$", lex)).toBe("t-domain");
    expect(suggestTerm("$0<x<2$", lex)).toBe("t-open-domain");
    expect(suggestTerm("少なくとも1回", lex)).toBe("t-atleast");
    expect(suggestTerm("1回目が赤玉であったとき", lex)).toBe("t-cond");
    expect(suggestTerm("長方形", lex)).toBeUndefined();
  });
});

describe("近さは、問題文の例から数える", () => {
  it("ことばだけの起こりやすさは、例のうちその解き方を使った割合（例が少ないうちは、ふつうの値に寄せる）", () => {
    const docs = corpusOf(lex).byTerm.get("t-choose")!;
    const k = docs.filter((d) => d.methods.has("m-comb")).length;
    expect(chance("t-choose", "m-comb", lex)).toEqual({ n: docs.length, k, p: (k + 2 * PRIOR) / (docs.length + 2) });
    expect(chance("t-none", "m-comb", lex)).toEqual({ n: 0, k: 0, p: PRIOR });
  });

  it("その問題自身の例は数えない（自分で答え合わせしない）", () => {
    const all = chance("t-maxmin", "m-vertex-or-end", lex);
    const skip = chance("t-maxmin", "m-vertex-or-end", lex, "quadratic-min");
    expect(skip.n).toBe(all.n - 1);
  });

  it("問題文の例を足すと、計算し直される", () => {
    const more: LexiconData = {
      ...lex,
      examples: [
        ...lex.examples,
        { id: "x-t1", text: "8人の中から委員長と副委員長を選ぶ方法は何通りあるか。", methods: ["m-perm"] },
        { id: "x-t2", text: "9人の中から議長と書記を選ぶ方法は何通りあるか。", methods: ["m-perm"] },
      ],
    };
    expect(chance("t-choose", "m-perm", more).p).toBeGreaterThan(chance("t-choose", "m-perm", lex).p);
    expect(chance("t-choose", "m-perm", more).n).toBe(chance("t-choose", "m-perm", lex).n + 2);
  });

  it("大きさは起こりやすさで決まり、作る人がその問題で決めた大きさがあれば、それ", () => {
    expect(likelySize({ base: logit(0.6) })).toBe("large");
    expect(likelySize({ base: logit(0.3) })).toBe("medium");
    expect(likelySize({ base: logit(0.1) })).toBe("small");
    expect(likelySize(undefined)).toBe("medium");
    expect(likelySize({ base: logit(0.1), size: "large" })).toBe("large");
  });

  it("大きさは、ことばからの一般的な大きさ（「委員長」があっても、「選ぶ」の順列は大きくならない）。決まりがなければ消せる理由もない", () => {
    const alone = expandProblem(trial([["選ぶ", "t-choose"]]), lex);
    const raw = trial([["選ぶ", "t-choose"], ["委員長", "t-role"]]);
    const p = expandProblem(raw, lex);
    const comb = find(p, lexId("f1", "choose.comb"));
    const perm = find(p, lexId("f1", "choose.perm"));
    expect(likelySize(comb.likely)).toBe("large");
    expect(likelySize(perm.likely)).toBe("medium");
    expect(perm.likely).toEqual(find(alone, lexId("f1", "choose.perm")).likely);
    for (const r of planProblem(raw, lex)[0].results) {
      if (r.outcome.kind === "shown" && ["choose.comb", "choose.perm"].includes(r.entry.id)) {
        expect(r.outcome.ruled, r.entry.id).toEqual([]);
      }
    }
  });

  it("作る人は、その問題での大きさを決められる", () => {
    const raw = { ...trial([["選ぶ", "t-choose"], ["委員長", "t-role"]]), lexSettings: [{ entry: "choose.perm", size: "large" as const }] };
    expect(likelySize(find(expandProblem(raw, lex), lexId("f1", "choose.perm")).likely)).toBe("large");
  });

  it("単元の辞書の決まり（「並べる」があれば組合せは使わない）で、その単元の問題の「何通り」からの組合せに消せる理由が付く", () => {
    const rule = { id: "r-test", unit: "数学Ａ 場合の数と確率", term: "t-arrange", method: "m-comb", reason: "「並べる」ので順番を区別する。組合せは使わない。" };
    const ruled: LexiconData = { ...lex, rules: [...lex.rules, rule] };
    expect(validateLexicon(ruled)).toEqual([]);
    const raw = trial([["並べる", "t-arrange"], ["何通り", "t-ways"]]);
    const result = planProblem(raw, ruled)
      .find((f) => f.fragmentId === "f2")!
      .results.find((r) => r.entry.id === "ways.comb")!;
    if (result.outcome.kind !== "shown") throw new Error("組合せが出ない");
    expect(result.outcome.ruled).toEqual([{ fragmentId: "f1", reason: rule.reason }]);
    const out = expandProblem(raw, ruled);
    expect(find(out, lexId("f2", "ways.comb")).rejectedBy).toEqual([{ fragmentId: "f1", reason: rule.reason }]);
    expect(verdictOf(out, lexId("f2", "ways.comb")).kind).toBe("delete");
    // ほかの単元の問題には付かない
    const other = expandProblem(trial([["並べる", "t-arrange"], ["何通り", "t-ways"]], "数学Ⅰ 集合と命題"), ruled);
    expect(other.associations.find((a) => a.id === lexId("f2", "ways.comb"))?.rejectedBy).toBeUndefined();
    // 作る人がその問題で残す理由を書くと、決まりは付かない
    const kept = expandProblem({ ...raw, lexSettings: [{ entry: "ways.comb", keepReason: "この問題では組合せで数える。" }] }, ruled);
    expect(find(kept, lexId("f2", "ways.comb")).rejectedBy).toBeUndefined();
    // 作る人がその問題で書いた消せる理由も使える（きっかけは、作る人が書いた着眼点にあたる）
    const set = { ...raw, lexSettings: [{ entry: "ways.comb", rejectedBy: [{ fragmentId: "w:t-arrange", reason: "並べるので順列" }] }] };
    expect(find(expandProblem(set, lex), lexId("f2", "ways.comb")).rejectedBy).toEqual([{ fragmentId: "f1", reason: "並べるので順列" }]);
  });

  it("決まりは、その単元の問題文の例と合わないと検査で止まる（きっかけのことばがあって、その解き方を使う例がある）", () => {
    const bad = { id: "r-bad", unit: "数学Ⅰ 2次関数", term: "t-quadfn", method: "m-complete-square", reason: "使わない" };
    expect(validateLexicon({ ...lex, rules: [...lex.rules, bad] }).join("")).toContain("この解き方を使う問題文の例があります");
  });

  it("作る人は、辞書の連想に残す理由を書ける。消せる理由と両方は書けない", () => {
    const raw = { ...trial([["並べる", "t-arrange"], ["何通り", "t-ways"]]), lexSettings: [{ entry: "arrange.perm", keepReason: "並べるので順列で数える。" }] };
    const out = expandProblem(raw, lex);
    expect(find(out, lexId("f1", "arrange.perm")).keepReason).toBe("並べるので順列で数える。");
    expect(verdictOf(out, lexId("f1", "arrange.perm"))).toEqual({ kind: "keep", reason: "並べるので順列で数える。" });
    // 自作の問題は問題文の例がないので、残す理由がなければ「分からない」
    expect(find(out, lexId("f2", "ways.comb")).used).toBeUndefined();
    expect(verdictOf(out, lexId("f2", "ways.comb")).kind).toBe("unknown");
    const both = {
      ...raw,
      lexSettings: [{ entry: "ways.comb", keepReason: "使う", rejectedBy: [{ fragmentId: "w:t-arrange", reason: "使わない" }] }],
    };
    expect(checkLexSettings(both, lex).some((x) => x.blocking && x.message.includes("両方"))).toBe(true);
  });

  it("内蔵の問題では、辞書の連想に、その問題の解答で使う解き方か（問題文の例から）が付く", () => {
    const p = byId("quadratic-min");
    const used = lex.examples.find((x) => x.problem === p.id)!.methods;
    for (const a of expandProblem(p, lex).associations.filter((x) => isLexId(x.id))) {
      const entry = lex.entries.find((e) => a.id.endsWith(`:${e.id}`))!;
      expect(a.used, a.id).toBe(used.includes(entry.method));
    }
  });

  it.each(problems)("$id の辞書の連想の消せる理由は、単元の辞書の決まりか、作る人が書いたもので、使う解き方には付かない", (p) => {
    const rules = new Set(lex.rules.map((r) => r.reason));
    const own = new Set((p.lexSettings ?? []).flatMap((s) => (s.rejectedBy ?? []).map((r) => r.reason)));
    for (const a of expandProblem(p, lex).associations.filter((x) => isLexId(x.id))) {
      if (a.used) expect(a.rejectedBy, a.id).toBeUndefined();
      for (const r of a.rejectedBy ?? []) expect(rules.has(r.reason) || own.has(r.reason), `${a.id} ${r.reason}`).toBe(true);
    }
  });

  it("2次関数の単元の辞書に微分はなく、決まりで「定義域」があれば「最大値・最小値がないこともある」を消せる", () => {
    const p = expandProblem(byId("quadratic-min"), lex);
    expect(p.associations.some((a) => a.title.startsWith("微分"))).toBe(false);
    const rule = lex.rules.find((r) => r.id === "r-domain-noextreme")!;
    expect(find(p, lexId("f4", "maxmin.no-extreme")).rejectedBy).toContainEqual({ fragmentId: "f3", reason: rule.reason });
  });

  it("決まりの理由は、問題文のことばと連想で書く（数えた例の数は書かない）", () => {
    for (const r of lex.rules) expect(r.reason, r.id).not.toMatch(/\d+問/);
  });
});

describe("消せる理由は、作る人が確かめて問題に書く", () => {
  it("辞書のことばの所は「w:ことばのid」と書き、作る人がそのことばの着眼点を書いていれば、それにあたる", () => {
    const auto = spotProblem({ ...trial([["何通り", "t-ways"]]), segments: [{ text: "並べる", }, { text: "何通り", fragmentId: "f1" }] }, lex);
    expect(resolveFragment(auto, "w:t-arrange")).toBe("w:t-arrange");
    const marked = spotProblem(trial([["並べる", "t-arrange"], ["何通り", "t-ways"]]), lex);
    expect(resolveFragment(marked, "w:t-arrange")).toBe("f1");
    expect(resolveFragment(marked, "w:t-choose")).toBeUndefined();
    expect(settingFragmentId(marked, "f1")).toBe("w:t-arrange");
    // 同じことばの着眼点が2つあるときは、どちらか分かるように着眼点の id のまま
    const twice = spotProblem(trial([["並べる", "t-arrange"], ["並べる", "t-arrange"]]), lex);
    expect(settingFragmentId(twice, "f2")).toBe("f2");
  });

  it.each(problems)("$id の消せる理由は、使う解き方に書いていない（直すことがない）", (p) => {
    expect(checkLexSettings(p, lex)).toEqual([]);
  });

  it("使う解き方に消せる理由を書いたり、理由がなかったりすると、検査で止まる", () => {
    const p = byId("quadratic-min");
    const used = lex.examples.find((x) => x.problem === p.id)!.methods;
    // この問題で出て、使う解き方の連想（「軸の位置で場合分け」など）に、ほかの着眼点をきっかけにした消せる理由を書く
    const plan = planProblem(p, lex);
    const at = plan.find((f) => f.results.some((r) => r.outcome.kind === "shown" && used.includes(r.entry.method)))!;
    const entry = at.results.find((r) => r.outcome.kind === "shown" && used.includes(r.entry.method))!.entry;
    const other = plan.find((f) => f.fragmentId !== at.fragmentId)!.fragmentId;
    const bad = { ...p, lexSettings: [...(p.lexSettings ?? []), { entry: entry.id, rejectedBy: [{ fragmentId: other, reason: "" }] }] };
    const issues = checkLexSettings(bad, lex);
    expect(issues.filter((x) => x.blocking).map((x) => x.message).join("")).toContain("使う解き方");
    expect(issues.some((x) => x.message.includes("理由"))).toBe(true);
  });
});

describe("辞書から、問題の連想を足す", () => {
  it.each(problems)("$id に足しても、問題データとして正しい", (p) => {
    expect(validateProblem(expandProblem(p, lex))).toEqual([]);
  });

  it.each(problems)("$id のどの着眼点も（自動で押せるようにした辞書のことばも）、押すと連想が1つ以上出る", (p) => {
    const out = expandProblem(p, lex);
    for (const f of out.fragments) {
      expect(out.associations.some((a) => triggersOf(a).includes(f.id)), fragmentText(out, f.id)).toBe(true);
    }
  });

  it("2次関数の問題には、ほかの単元の辞書の解き方（微分・相加平均・相乗平均）は出ない", () => {
    for (const id of ["quadratic-min", "quadratic-range-minmax", "quadratic-axis-max", "quadratic-moving-domain"]) {
      const p = expandProblem(byId(id), lex);
      const word = p.fragments.find((f) => p.segments.some((s) => s.fragmentId === f.id && s.text === "2次関数"));
      expect(word?.term, id).toBe("t-quadfn");
      for (const title of ["微分（増減を調べる）", "相加平均・相乗平均"]) {
        expect(p.associations.some((x) => x.title === title), `${id} ${title}`).toBe(false);
      }
    }
    // ほかの単元の辞書も使う問題には出る
    const both = expandProblem({ ...byId("quadratic-min"), extraUnits: ["数学Ⅱ 微分法"] }, lex);
    expect(both.associations.some((x) => x.title === "微分（増減を調べる）")).toBe(true);
  });

  it("言い方の［ことば］は、押した問題文のことばに置きかわる（数式の {} はそのまま）", () => {
    const mean = expandProblem(byId("data-mean-variance"), lex);
    const count = mean.fragments.find((f) => f.term === "t-count")!;
    expect(mean.associations.filter((a) => a.fragmentId === count.id).map((a) => a.title)).toContain("個数＝5個");
    const dice = expandProblem(byId("probability-at-least"), lex);
    expect(dice.associations.map((a) => a.title)).toContain("反復試行 ${}_n\\mathrm{C}_r\\,p^r(1-p)^{n-r}$");
  });

  it("辞書の連想は、すべて出す（手で書いた連想と同じものだけ出さない）", () => {
    const plan = planProblem(byId("quadratic-min"), lex);
    const f4 = plan.find((f) => f.fragmentId === "f4")!;
    expect(f4.results).toHaveLength(entriesOf("t-maxmin", unitLexicon(lex, ["数学Ⅰ 2次関数"])).length);
    const p = expandProblem(byId("quadratic-min"), lex);
    for (const r of f4.results) {
      const shown = p.associations.some((a) => a.id === lexId("f4", r.entry.id));
      expect(shown, r.entry.id).toBe(r.outcome.kind === "shown");
    }
  });

  it("問題に手で書いた連想と同じもの（同じ型・同じ言い方）は、足さない", () => {
    const min = expandProblem(byId("quadratic-min"), lex);
    expect(min.associations.filter((a) => a.title === "平方完成")).toHaveLength(1);
    // 手で書いた「順列 7P3」と、辞書の「順列」は同じ型
    const count = expandProblem(byId("counting-at-least"), lex);
    expect(count.associations.filter((a) => a.patternId === "permutation")).toHaveLength(1);
    // 手で書いた「微分」と、辞書の「微分（増減を調べる）」は同じ言い方
    const area = expandProblem(byId("quadratic-word-area"), lex);
    expect(area.associations.some((a) => a.title.startsWith("微分（"))).toBe(false);
  });

  it("手で書いた連想も、着眼点のことばに同じ型の解き方があれば、その一般的な大きさで出る", () => {
    const p = expandProblem(byId("counting-at-least"), lex);
    expect(find(p, "x1").likely).toBeDefined();
  });

  it("ことばだけで、手で書く連想がなくても、連想が出る", () => {
    const bare = { ...byId("quadratic-min"), associations: [], combinations: [], skeleton: [], solution: [] };
    const out = expandProblem(bare, lex);
    expect(out.associations.filter((a) => a.fragmentId === "f4").map((a) => a.title)).toContain("頂点か端点");
    expect(validateProblem(out)).toEqual([]);
  });

  it("どのことばも、ことばだけで問題を作れる（連想が1つ以上出て、データとして正しい）", () => {
    for (const t of lex.terms) {
      const unit = lex.entries.find((e) => e.term === t.id)?.units[0] ?? t.unit;
      const p = expandProblem(trial([[t.label, t.id]], unit), lex);
      expect(p.associations.length, t.id).toBeGreaterThan(0);
      expect(validateProblem(p), t.id).toEqual([]);
    }
  });
});

describe("問題文の辞書のことばは、着眼点にしなくても押せる", () => {
  const spans = (text: string) => wordSpans(text, lex).map((s) => [text.slice(s.start, s.end), s.term]);

  it("ことばを熟語の切れ目まで広げて取り出す", () => {
    expect(spans("1 から 12 までの整数全体を全体集合 $U$ とし")).toEqual([
      ["整数全体", "t-integer"],
      ["全体集合", "t-set"],
    ]);
    expect(spans("入る選び方は")).toEqual([["選び方", "t-choose"]]);
    expect(spans("5個のデータ")).toEqual([["5個のデータ", "t-count"]]);
    expect(spans("2回目も赤玉である")).toEqual([
      ["2回目", "t-nth"],
      ["赤玉", "t-ball"],
    ]);
  });

  it("数式は分けない（中身をまるごと含むときは数式ごと、一部だけのときは取らない）", () => {
    expect(spans("定数 $a$ の値の範囲")).toEqual([["定数 $a$", "t-param"]]);
    expect(spans("$x$ 軸と接する")).toEqual([
      ["$x$ 軸", "t-xaxis"],
      ["接する", "t-touch"],
    ]);
    expect(spans("$\\sqrt{5}$")).toEqual([]);
  });

  it("全角の「＼」（表の斜線のマスなど）があっても、ほかのことばは押せる", () => {
    expect(spans("| ＼ | A | B |\n2回目も赤玉である")).toEqual([
      ["2回目", "t-nth"],
      ["赤玉", "t-ball"],
    ]);
  });

  it("会話や図の説明の「：」は、比にならない", () => {
    expect(spans("太郎：2回目も赤玉である。［図：表］")).toEqual([
      ["2回目", "t-nth"],
      ["赤玉", "t-ball"],
    ]);
  });

  it.each(problems)("$id の問題文の辞書のことばは、すべて押せる（文字はそのまま）", (p) => {
    const out = spotProblem(p, lex);
    expect(out.segments.map((s) => s.text).join("")).toBe(p.segments.map((s) => s.text).join(""));
    for (const seg of out.segments) if (!seg.fragmentId) expect(spans(seg.text), seg.text).toEqual([]);
    // 何度かけても同じ
    expect(spotProblem(out, lex)).toEqual(out);
  });

  it("同じことばは、何か所にあっても1つの着眼点にまとめる。作る人が書いた着眼点があれば、それにまとめる", () => {
    const p = spotProblem(byId("logic-set-count"), lex);
    const set = p.segments.filter((s) => s.fragmentId === "w:t-set").map((s) => s.text);
    expect(set).toEqual(["全体集合", "集合", "集合"]);
    expect(isWordSpot("w:t-set")).toBe(true);
    // 「U の要素のうち」の「要素」は、作る人が書いた「要素の個数」（f4）と同じ着眼点
    expect(p.segments.find((s) => s.text === "要素")?.fragmentId).toBe("f4");
    expect(fragmentText(p, "f4")).toBe("要素の個数");
    // 見る順番は、作る人が書いた着眼点のあと
    expect(p.fragments.filter((f) => isWordSpot(f.id)).map((f) => f.priority)).toEqual([5, 6]);
  });

  it("辞書の連想が同じときは、どちらのことばを押しても出る（先に押した方に浮かぶ）", () => {
    const p = expandProblem(byId("logic-set-count"), lex);
    const venn = p.associations.find((a) => a.title === "ベン図をかく")!;
    expect(triggersOf(venn)).toEqual(expect.arrayContaining(["f3", "w:t-set"]));
    expect(shownAt(venn, ["w:t-set"])).toBe("w:t-set");
    expect(shownAt(venn, ["f3", "w:t-set"])).toBe("f3");
    expect(shownAt(venn, ["f1"])).toBeUndefined();
  });

  it("問題に手で書いた連想は、作る人が書いた着眼点どうしではまとめない", () => {
    const p = expandProblem(byId("quadratic-min"), lex);
    const square = p.associations.find((a) => a.title === "平方完成")!;
    expect(triggersOf(square)).toEqual([square.fragmentId]);
  });
});

describe("辞書のページで見せること", () => {
  it("ことばごとに、解き方の起こりやすさと、よく一緒に出ることばが分かる", () => {
    const profile = termProfile("t-choose", lex);
    expect(profile.n).toBe(corpusOf(lex).byTerm.get("t-choose")!.length);
    expect(profile.methods[0].entry?.method).toBe("m-comb");
    expect(profile.together.map((x) => x.term.id)).toContain("t-ways");
  });
});

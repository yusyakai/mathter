import katex from "katex";
import { describe, expect, it } from "vitest";
import { builtinLexicon as lex } from "./data/lexicon";
import { patterns } from "./data/patterns";
import { problems } from "./data/problems";
import { displayLength, TITLE_GUIDE } from "./editor/draft";
import {
  chance,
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
  maxSize,
  planProblem,
  PRIOR,
  spotProblem,
  suggestTerm,
  termProfile,
  validateLexicon,
  wordSpans,
} from "./lexicon";
import { rejectionOf, shownAt, triggersOf, validateProblem } from "./thoughts";
import type { Association, LexiconData, Problem } from "./types";

const byId = (id: string) => problems.find((p) => p.id === id)!;
const logit = (p: number) => Math.log(p / (1 - p));

/** $…$ の中が KaTeX で読めること */
function expectMath(text: string, where: string) {
  text.split("$").forEach((part, i) => {
    if (i % 2 === 1) expect(() => katex.renderToString(part, { throwOnError: true }), where).not.toThrow();
  });
}

/** ことばだけの着眼点でできた、ためしの問題 */
const trial = (pairs: [string, string][]): Problem => ({
  id: "trial",
  title: "",
  unit: "",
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

  it("大きさは起こりやすさで決まり、場所はいちばん大きくなるときの分をとる", () => {
    expect(likelySize({ base: logit(0.6) }, [])).toBe("large");
    expect(likelySize({ base: logit(0.3) }, [])).toBe("medium");
    expect(likelySize({ base: logit(0.1) }, [])).toBe("small");
    expect(likelySize(undefined, [])).toBe("medium");
    const likely = { base: logit(0.3), by: { f2: 2, f3: -2 } };
    expect(likelySize(likely, ["f2"])).toBe("large");
    expect(likelySize(likely, ["f3"])).toBe("small");
    expect(maxSize(likely)).toBe("large");
  });

  it("「選ぶ」は組合せが大きく、順列は小さめ。「委員長」もあると順列が大きくなり、どちらもはじけない", () => {
    const p = expandProblem(trial([["選ぶ", "t-choose"], ["委員長", "t-role"]]), lex);
    const comb = find(p, lexId("f1", "choose.comb"));
    const perm = find(p, lexId("f1", "choose.perm"));
    expect(likelySize(comb.likely, ["f1"])).toBe("large");
    expect(likelySize(perm.likely, ["f1"])).toBe("medium");
    expect(likelySize(perm.likely, ["f1", "f2"])).toBe("large");
    expect(likelySize(comb.likely, ["f1", "f2"])).not.toBe("large");
    expect(comb.rejectedBy).toBeUndefined();
    expect(perm.rejectedBy).toBeUndefined();
  });

  it("「並べる」があると、「何通り」からの組合せははじける（理由は、数えた例から作る）", () => {
    const p = expandProblem(trial([["並べる", "t-arrange"], ["何通り", "t-ways"]]), lex);
    const comb = find(p, lexId("f2", "ways.comb"));
    const reason = rejectionOf(comb, ["f2", "f1"])?.reason ?? "";
    expect(reason).toContain("「並べる」があると");
    expect(reason).toMatch(/\d+問/);
    expect(reason).toContain("「組合せ");
  });

  it("2次関数の最小値の問題では、「微分」は小さく出て、「2次関数」を見つけるとはじける", () => {
    const p = expandProblem(byId("quadratic-min"), lex);
    const diff = find(p, lexId("f4", "maxmin.derivative"));
    expect(likelySize(diff.likely, ["f4"])).toBe("small");
    expect(rejectionOf(diff, ["f4"])).toBeUndefined();
    expect(rejectionOf(diff, ["f4", "f1"])?.reason).toContain("平方完成");
    // 閉じた区間（定義域）を見つけると、「最大値・最小値がないこともある」もはじける
    expect(rejectionOf(find(p, lexId("f4", "maxmin.no-extreme")), ["f4", "f3"])).toBeDefined();
  });

  it("ほかの着眼点で大きくなる連想は、ある着眼点で小さくなってもはじけない", () => {
    for (const p of problems) {
      for (const a of expandProblem(p, lex).associations) {
        if (!a.rejectedBy || !a.likely) continue;
        expect(likelySize(a.likely, p.fragments.map((f) => f.id)), `${p.id} ${a.id}`).toBe("small");
      }
    }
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

  it("「2次関数」ということば自体から、微分や相加平均・相乗平均がはじける（式ではなく、ことばにひも付ける）", () => {
    for (const id of ["quadratic-min", "quadratic-range-minmax", "quadratic-axis-max", "quadratic-moving-domain"]) {
      const p = expandProblem(byId(id), lex);
      const word = p.fragments.find((f) => p.segments.some((s) => s.fragmentId === f.id && s.text === "2次関数"));
      expect(word?.term, id).toBe("t-quadfn");
      for (const title of ["微分（増減を調べる）", "相加平均・相乗平均"]) {
        const a = p.associations.find((x) => x.title === title)!;
        expect(rejectionOf(a, [word!.id]), `${id} ${title}`).toBeDefined();
      }
    }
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
    expect(f4.results).toHaveLength(entriesOf("t-maxmin", lex).length);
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

  it("手で書いた連想も、着眼点のことばに同じ型の解き方があれば、大きさが変わる", () => {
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
      const p = expandProblem(trial([[t.label, t.id]]), lex);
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

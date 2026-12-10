import katex from "katex";
import { describe, expect, it } from "vitest";
import { builtinLexicon } from "./data/lexicon";

const { terms, entries: lexicon } = builtinLexicon;
import { patterns } from "./data/patterns";
import { problems } from "./data/problems";
import { displayLength, TITLE_GUIDE } from "./editor/draft";
import { closeness, expandProblem, farReason, lexId, suggestTerm, validateLexicon } from "./lexicon";
import { rejectionOf, validateProblem } from "./thoughts";

const byId = (id: string) => problems.find((p) => p.id === id)!;

describe("連想辞書", () => {
  it("中身に誤りがない", () => {
    expect(validateLexicon()).toEqual([]);
  });

  it("連想は短く、数式が書けていて、型は辞書にある", () => {
    const patternIds = new Set(patterns.map((p) => p.id));
    for (const e of lexicon) {
      expect(displayLength(e.title), e.title).toBeLessThanOrEqual(TITLE_GUIDE);
      if (e.patternId) expect(patternIds.has(e.patternId), e.id).toBe(true);
      for (const text of [e.title, e.detail, ...Object.values(e.reasons ?? {})]) {
        text.split("$").forEach((part, i) => {
          if (i % 2 === 1) expect(() => katex.renderToString(part, { throwOnError: true })).not.toThrow();
        });
      }
    }
  });

  it("内蔵の問題の着眼点は、辞書にあることばにひも付いている", () => {
    const ids = new Set(terms.map((t) => t.id));
    for (const p of problems) for (const f of p.fragments) if (f.term) expect(ids.has(f.term), `${p.id} ${f.id}`).toBe(true);
  });

  it("着眼点の文字から、ことばを見つける", () => {
    expect(suggestTerm("最小値")).toBe("t-minmax");
    expect(suggestTerm("最大値と最小値")).toBe("t-minmax");
    expect(suggestTerm("2次関数")).toBe("t-quad");
    expect(suggestTerm("$0\\le x\\le 2$")).toBe("t-domain");
    expect(suggestTerm("$x>0$")).toBe("t-positive");
    expect(suggestTerm("長方形")).toBeUndefined();
  });

  it("近さは軸ごとの掛け算の合計", () => {
    expect(closeness({ quad: 1, calc: 1 }, { quad: -1 })).toBe(-1);
    expect(closeness({ minmax: 0.5 }, { minmax: 1, quad: 1 })).toBe(0.5);
  });

  it("遠いときは、いちばん遠い軸の理由を返す", () => {
    const diff = lexicon.find((e) => e.id === "lx-diff")!;
    const quad = terms.find((t) => t.id === "t-quad")!;
    const minmax = terms.find((t) => t.id === "t-minmax")!;
    expect(farReason(diff, quad)).toContain("平方完成");
    expect(farReason(diff, minmax)).toBeUndefined();
  });
});

describe("辞書から、問題の連想を足す", () => {
  it.each(problems)("$id に足しても、問題データとして正しい", (p) => {
    expect(validateProblem(expandProblem(p))).toEqual([]);
  });

  it("「最小値」からの「微分」は、2次関数の問題では「2次関数」を見つけると消える", () => {
    const p = expandProblem(byId("quadratic-min"));
    const diff = p.associations.find((a) => a.id === lexId("f4", "lx-diff"))!;
    expect(diff.title).toBe("微分");
    expect(rejectionOf(diff, ["f4"])).toBeUndefined();
    expect(rejectionOf(diff, ["f4", "f1"])?.reason).toContain("平方完成");
  });

  it("同じ「微分」が、相加平均・相乗平均の問題では「和の形」で消える", () => {
    const p = expandProblem(byId("amgm-min"));
    const diff = p.associations.find((a) => a.id === lexId("f3", "lx-diff"))!;
    expect(rejectionOf(diff, ["f3", "f2"])?.reason).toContain("相加平均・相乗平均");
  });

  it("問題の中身と遠い連想は、はじめから出さない（よく思い浮かぶものは除く）", () => {
    const quad = expandProblem(byId("quadratic-min"));
    expect(quad.associations.some((a) => a.id === lexId("f4", "lx-amgm"))).toBe(false);
  });

  it("「文字の値を求める」は、最大・最小の問題では消え、接する問題では消えない", () => {
    const min = expandProblem(byId("quadratic-min"));
    const tan = expandProblem(byId("quadratic-tangent"));
    expect(min.associations.find((a) => a.id === lexId("f2", "lx-param-value"))?.rejectedBy).toBeDefined();
    expect(tan.associations.find((a) => a.id === lexId("f3", "lx-param-value"))?.rejectedBy).toBeUndefined();
  });

  it("問題に手で書いた連想と同じものは、足さない", () => {
    const p = expandProblem(byId("quadratic-min"));
    const titles = p.associations.map((a) => a.title);
    expect(titles.filter((t) => t === "平方完成")).toHaveLength(1);
    expect(titles.filter((t) => t === "グラフをかく")).toHaveLength(1);
  });

  it("1つの着眼点の連想は6つまで", () => {
    for (const p of problems.map((p) => expandProblem(p))) {
      for (const f of p.fragments) {
        expect(p.associations.filter((a) => a.fragmentId === f.id).length).toBeLessThanOrEqual(6);
      }
    }
  });

  it("ことばだけで、手で書く連想がなくても、連想が出る", () => {
    const p = byId("quadratic-min");
    const bare = { ...p, associations: [], combinations: [], skeleton: [], solution: [] };
    const out = expandProblem(bare);
    expect(out.associations.filter((a) => a.fragmentId === "f4").map((a) => a.title)).toContain("頂点か端点");
    expect(validateProblem(out)).toEqual([]);
  });
});

describe("数学ⅠA全体のことば", () => {
  it("数学ⅠAの単元がそろっている", () => {
    const units = new Set(terms.map((t) => t.unit));
    for (const u of ["数と式", "集合と論理", "2次関数", "図形と計量", "データの分析", "場合の数と確率", "図形の性質", "整数の性質"]) {
      expect(units.has(u), u).toBe(true);
    }
  });

  it("問題文のことばから、数学ⅠAのことばを見つける", () => {
    expect(suggestTerm("外接円の半径")).toBe("t-sinlaw");
    expect(suggestTerm("必要十分条件")).toBe("t-condition");
    expect(suggestTerm("条件付き確率")).toBe("t-cond");
    expect(suggestTerm("相関係数")).toBe("t-corr");
    expect(suggestTerm("四分位範囲")).toBe("t-box");
    expect(suggestTerm("同一円周上")).toBe("t-circle");
    expect(suggestTerm("最大公約数")).toBe("t-gcd");
    expect(suggestTerm("少なくとも1回")).toBe("t-atleast");
  });

  /** ことばだけの着眼点でできた、ためしの問題 */
  const trial = (pairs: [string, string][]) =>
    expandProblem({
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

  it("「三角形の面積」の「底辺×高さ÷2」は、三角比があるとはじける", () => {
    const p = trial([["面積", "t-area"], ["sin", "t-trig"]]);
    const base = p.associations.find((a) => a.id === lexId("f1", "lx-area-base"))!;
    expect(rejectionOf(base, ["f1", "f2"])?.reason).toContain("sin");
    expect(validateProblem(p)).toEqual([]);
  });

  it("「確率」の「表や樹形図で書き出す」は、くり返しの試行があるとはじける", () => {
    const p = trial([["確率", "t-prob"], ["繰り返し", "t-repeat"]]);
    const list = p.associations.find((a) => a.id === lexId("f1", "lx-prob-list"))!;
    expect(rejectionOf(list, ["f1", "f2"])?.reason).toContain("反復試行");
  });

  it("「確率の積」は、条件付き確率の問題ではじける", () => {
    const p = trial([["同時に", "t-together"], ["条件付き確率", "t-cond"]]);
    const product = p.associations.find((a) => a.id === lexId("f1", "lx-together-product"))!;
    expect(rejectionOf(product, ["f1", "f2"])).toBeDefined();
  });

  it("どのことばも、ことばだけで問題を作れる（連想が1つ以上出て、データとして正しい）", () => {
    for (const t of terms) {
      const p = trial([[t.label, t.id]]);
      expect(p.associations.length, t.id).toBeGreaterThan(0);
      expect(validateProblem(p), t.id).toEqual([]);
    }
  });
});

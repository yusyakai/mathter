import { describe, expect, it } from "vitest";
import { builtinLexicon } from "./data/lexicon";
import file from "./data/lexicon.json?raw";
import { problems } from "./data/problems";
import { planProblem, validateLexicon } from "./lexicon";
import { affectedProblems, lexiconChanges, outcomeText, termUses } from "./lexiconDiff";
import { formatLexicon, parseLexicon } from "./lexiconStore";
import type { LexiconData } from "./types";

const byId = (id: string) => problems.find((p) => p.id === id)!;

/** 連想を1つ直した辞書。 */
function withEntry(id: string, patch: object): LexiconData {
  return { ...builtinLexicon, entries: builtinLexicon.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) };
}

describe("辞書のファイル", () => {
  it("src/data/lexicon.json は、画面から書き出したファイルと同じ形（1つ1行）になっている", () => {
    expect(file === formatLexicon(builtinLexicon), "lexicon.json は書き出しと同じ形（軸・ことば・連想を1つ1行）にする").toBe(true);
  });

  it("書き出して読み込むと、もとと同じ辞書になる", () => {
    expect(parseLexicon(formatLexicon(builtinLexicon))).toEqual(builtinLexicon);
  });

  it("辞書でないファイルは、理由を返す", () => {
    expect(typeof parseLexicon("{")).toBe("string");
    expect(typeof parseLexicon('{"axes": []}')).toBe("string");
    expect(typeof parseLexicon('{"axes": [], "terms": [{"id": 1}], "entries": []}')).toBe("string");
  });
});

describe("問題での出方", () => {
  it("出る・はじける・遠いので出ない、を見分ける", () => {
    const plan = planProblem(byId("quadratic-min"), builtinLexicon);
    const minmax = plan.find((f) => f.term.id === "t-minmax")!;
    const outcome = (id: string) => minmax.results.find((r) => r.entry.id === id)!.outcome;
    expect(outcome("lx-diff")).toMatchObject({ kind: "shown", rejectedBy: [{ fragmentId: "f1" }] });
    expect(outcome("lx-amgm")).toEqual({ kind: "far" });
    expect(outcome("lx-vertex-or-end")).toEqual({ kind: "same" });
    expect(outcomeText(outcome("lx-diff"), byId("quadratic-min"))).toContain("を見つけるとはじける");
  });

  it("連想の近さを変えると、変わった問題と、前の出方が分かる", () => {
    const changed = withEntry("lx-diff", { vector: { minmax: 0.8, calc: 1, quad: 0.5, sumprod: -1 } });
    expect(validateLexicon(changed)).toEqual([]);
    const ids = affectedProblems(problems, builtinLexicon, changed).map((p) => p.id);
    expect(ids).toContain("quadratic-min");
    expect(ids).not.toContain("trig-cosine-area");
    const use = termUses([byId("quadratic-min")], "t-minmax", changed, builtinLexicon)[0];
    const diff = use.results.find((r) => r.entryId === "lx-diff")!;
    expect(diff.outcome).toEqual({ kind: "shown", rejectedBy: [] });
    expect(diff.before?.kind).toBe("shown");
  });
});

describe("辞書の変更点", () => {
  it("足した・直した・消したを、名前で並べる", () => {
    const next: LexiconData = {
      axes: [...builtinLexicon.axes, { id: "ax1", label: "新しい軸" }],
      terms: builtinLexicon.terms,
      entries: [
        ...withEntry("lx-diff", { title: "微分してみる" }).entries.filter((e) => e.id !== "lx-none"),
        { id: "lx-new-1", term: "t-quad", title: "表をかく", detail: "値を並べる。", vector: { quad: 1 } },
      ],
    };
    expect(lexiconChanges(builtinLexicon, next)).toEqual([
      { what: "軸", kind: "足した", name: "新しい軸" },
      { what: "連想", kind: "直した", name: "微分してみる（最大値・最小値）" },
      { what: "連想", kind: "足した", name: "表をかく（2次関数）" },
      { what: "連想", kind: "消した", name: "存在しない（最大値・最小値）" },
    ]);
  });

  it("自分のことばと遠い連想や、ない軸は、検査で分かる", () => {
    const far = withEntry("lx-diff", { vector: { minmax: -1 } });
    expect(validateLexicon(far).join()).toContain("自分のことばと遠く");
    const noAxis = withEntry("lx-diff", { vector: { minmax: 1, nothing: 1 } });
    expect(validateLexicon(noAxis).join()).toContain("ない軸");
  });
});

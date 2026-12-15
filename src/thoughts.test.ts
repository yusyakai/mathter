import katex from "katex";
import { describe, expect, it } from "vitest";
import { patterns } from "./data/patterns";
import { problems } from "./data/problems";
import { expandProblem } from "./lexicon";
import {
  cardContaining,
  findCombination,
  sanitizeBoard,
  validateProblem,
  verdictOf,
  visibleCards,
} from "./thoughts";

describe.each(problems)("問題データ $id", (problem) => {
  it("参照切れがない", () => {
    expect(validateProblem(problem)).toEqual([]);
  });

  it("連想の型がすべて辞書にある", () => {
    const ids = new Set(patterns.map((x) => x.id));
    const missing = problem.associations.filter((a) => a.patternId && !ids.has(a.patternId));
    expect(missing).toEqual([]);
  });

  it("LaTeX がすべて解釈できる", () => {
    const texts = [
      ...problem.segments.map((s) => s.text),
      ...problem.associations.flatMap((a) => [a.title, a.detail]),
      ...problem.combinations.flatMap((c) => [c.title, c.detail]),
      ...problem.solution.map((s) => s.text),
    ];
    for (const t of texts) {
      t.split("$").forEach((part, i) => {
        if (i % 2 === 1) {
          expect(() => katex.renderToString(part, { throwOnError: true })).not.toThrow();
        }
      });
    }
  });

  it("連想だけから始めて、すべての組み合わせに到達できる", () => {
    const board = new Set(problem.associations.map((a) => a.id));
    let grew = true;
    while (grew) {
      grew = false;
      for (const c of problem.combinations) {
        if (!board.has(c.id) && c.from.every((f) => board.has(f))) {
          board.add(c.id);
          grew = true;
        }
      }
    }
    expect(problem.combinations.filter((c) => !board.has(c.id))).toEqual([]);
  });
});

describe("思考ボード", () => {
  const p = problems.find((x) => x.id === "quadratic-min")!;
  it("順不同で組み合わせが見つかる", () => {
    expect(findCombination(p, "a4", "a1")?.id).toBe("c1");
    expect(findCombination(p, "a1", "a2")).toBeUndefined();
  });
  it("くっつけた考えは新しい考えに代わる", () => {
    expect(visibleCards(p, ["a1", "a4", "a5"])).toEqual(["a1", "a4", "a5"]);
    expect(visibleCards(p, ["a1", "a4", "a5", "c1"])).toEqual(["a5", "c1"]);
    expect(visibleCards(p, ["a2", "a5", "c3"])).toEqual(["c3"]);
  });
  it("考えを含んでいるカードが分かる", () => {
    expect(cardContaining(p, ["a1", "a4", "c1"], "a1")).toBe("c1");
    expect(cardContaining(p, ["a1"], "a1")).toBe("a1");
    expect(cardContaining(p, ["a1"], "a4")).toBeUndefined();
  });
  it("壊れた保存データを直す", () => {
    expect(sanitizeBoard(p, ["a1", "zz", "c1", "c3", "a1"])).toEqual(["a1"]);
    expect(sanitizeBoard(p, ["a1", "a4", "c1"])).toEqual(["a1", "a4", "c1"]);
  });
});

describe("連想の型", () => {
  it("id が重複せず、LaTeX が解釈でき、どれかの問題で使われている", () => {
    expect(new Set(patterns.map((x) => x.id)).size).toBe(patterns.length);
    const used = new Set(problems.flatMap((x) => x.associations.map((a) => a.patternId)));
    expect(patterns.filter((x) => !used.has(x.id)).map((x) => x.id)).toEqual([]);
    for (const x of patterns) {
      for (const t of [x.trigger, x.idea, x.detail]) {
        t.split("$").forEach((part, i) => {
          if (i % 2 === 1) {
            expect(() => katex.renderToString(part, { throwOnError: true })).not.toThrow();
          }
        });
      }
    }
  });
});

describe("消した連想の、消せる理由・残す理由（消した理由を確かめる）", () => {
  const p = problems.find((x) => x.id === "quadratic-min")!;
  // 因数分解（「y=x^2-2ax+3」からの連想）は、「最小値」があるので消せる
  const x5 = p.associations.find((a) => a.id === "x5")!;
  it("消せる理由を書いた連想は、消してよい。理由と、きっかけのことばが返る", () => {
    const v = verdictOf(p, "x5");
    expect(v.kind).toBe("delete");
    if (v.kind !== "delete") return;
    expect(v.reasons[0].fragmentId).toBe("f4");
    expect(v.reasons[0].reason).toContain("平方完成");
    expect(x5.rejectedBy).toEqual(v.reasons);
  });
  it("解答で使う連想は、残したほうがよい。残す理由を書いていればそれ、なければ決まった言い方", () => {
    const used = p.solution.flatMap((s) => s.fromThoughts).find((t) => p.associations.some((a) => a.id === t))!;
    expect(verdictOf(p, used)).toEqual({ kind: "keep" });
    const written = {
      ...p,
      associations: p.associations.map((a) => (a.id === used ? { ...a, keepReason: "頂点が分かるので使う。" } : a)),
    };
    expect(verdictOf(written, used)).toEqual({ kind: "keep", reason: "頂点が分かるので使う。" });
  });
  it("理由がなく解答でも使わない連想は「使わない」。模範解答とのつながりがない問題では「分からない」", () => {
    const loose = { ...p, associations: [...p.associations, { id: "xz", fragmentId: "f1", title: "z", detail: "" }] };
    expect(verdictOf(loose, "xz")).toEqual({ kind: "unused" });
    const bare = { ...loose, combinations: [], skeleton: [], solution: [] };
    expect(verdictOf(bare, "xz")).toEqual({ kind: "unknown" });
  });
  it("辞書から足した連想は、問題文の例に書いた「使う解き方」で、残すか使わないかが分かる", () => {
    const out = expandProblem(p);
    const lex = out.associations.filter((a) => a.id.startsWith("L:"));
    expect(lex.length).toBeGreaterThan(0);
    for (const a of lex) {
      const v = verdictOf(out, a.id);
      if (a.rejectedBy?.length) expect(v.kind, a.id).toBe("delete");
      else expect(v.kind, a.id).toBe(a.used ? "keep" : "unused");
    }
  });
  it("消せる理由を書いた連想を組み合わせに使うと、検査で見つかる", () => {
    const bad = { ...p, combinations: [...p.combinations, { id: "cz", from: ["x5", "a2"] as [string, string], title: "z", detail: "" }] };
    expect(validateProblem(bad).some((e) => e.includes("消せる理由を書いた連想"))).toBe(true);
  });
  it("消せる理由と残す理由の両方は書けない", () => {
    const bad = { ...p, associations: p.associations.map((a) => (a.id === "x5" ? { ...a, keepReason: "使う" } : a)) };
    expect(validateProblem(bad).some((e) => e.includes("両方"))).toBe(true);
  });
  it("自分の着眼点を、消せる理由のきっかけにはできない", () => {
    const bad = {
      ...p,
      associations: p.associations.map((a) =>
        a.id === "x5" ? { ...a, rejectedBy: [{ fragmentId: "f2", reason: "x" }] } : a,
      ),
    };
    expect(validateProblem(bad).some((e) => e.includes("自分の着眼点"))).toBe(true);
  });
});

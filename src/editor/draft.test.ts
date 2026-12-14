import { describe, expect, it } from "vitest";
import { problems } from "../data/problems";
import {
  TITLE_GUIDE,
  addMark,
  displayLength,
  editText,
  emptyDraft,
  fromProblem,
  isPlayable,
  issues,
  removeMark,
  snapSelection,
  toProblem,
} from "./draft";

describe("下書きと問題データの変換", () => {
  it.each(problems)("$id を下書きにして戻しても同じ", (p) => {
    expect(toProblem(fromProblem(p))).toEqual(p);
  });
  it.each(problems)("内蔵の $id はそのまま試せる", (p) => {
    expect(issues(fromProblem(p)).filter((x) => x.blocking)).toEqual([]);
    expect(isPlayable(p)).toBe(true);
  });
});

describe("着眼点を選ぶ", () => {
  const text = "2次関数 $y=x^2$ の 最小値 を求めよ。";
  it("前後の空白を除き、数式の途中なら数式全体に広げる", () => {
    expect(snapSelection(text, 0, 5)).toEqual({ start: 0, end: 4 });
    expect(snapSelection(text, 7, 9)).toEqual({ start: 5, end: 12 });
    expect(snapSelection(text, 4, 5)).toBeNull();
  });
  it("重なる着眼点は作れない", () => {
    const first = addMark({ ...emptyDraft("x"), text }, 0, 4);
    if (!("draft" in first)) throw new Error("作れるはず");
    // 「2次関数」は連想辞書のことばなので、ひも付けておく
    expect(first.draft.marks).toEqual([{ id: "f1", start: 0, end: 4, term: "t-quadfn" }]);
    expect("error" in addMark(first.draft, 2, 6)).toBe(true);
  });
});

describe("問題文を書きかえる", () => {
  const base = fromProblem(problems.find((p) => p.id === "quadratic-min")!);
  const at = (d: typeof base, id: string) => {
    const m = d.marks.find((x) => x.id === id)!;
    return d.text.slice(m.start, m.end);
  };
  it("前に文字を足すと、着眼点の位置がずれる", () => {
    const d = editText(base, `次の${base.text}`);
    expect(at(d, "f1")).toBe("2次関数");
    expect(at(d, "f4")).toBe("最小値");
    expect(d.associations).toEqual(base.associations);
  });
  it("着眼点の中を直すと、着眼点が伸び縮みする", () => {
    const d = editText(base, base.text.replace("最小値", "最大値と最小値"));
    expect(at(d, "f4")).toBe("最大値と最小値");
  });
  it("着眼点をまるごと消すと、その連想と参照も消える", () => {
    const d = editText(base, base.text.replace("最小値", ""));
    expect(d.marks.map((m) => m.id)).not.toContain("f4");
    expect(d.associations.map((a) => a.id)).not.toContain("a6");
    expect(d.combinations.find((c) => c.id === "c2")!.from).toEqual(["a3", ""]);
    expect(d.solution.every((s) => !s.fromFragments.includes("f4"))).toBe(true);
    expect(issues(d).some((x) => x.blocking)).toBe(true);
  });
  it("着眼点を消すと、連想も消える", () => {
    const d = removeMark(base, "f1");
    expect(d.associations.some((a) => a.fragmentId === "f1")).toBe(false);
  });
});

describe("直さなくてもよい注意", () => {
  const base = fromProblem(problems.find((p) => p.id === "quadratic-min")!);

  it("模範の骨組みがなくても試せる（注意だけ出る）", () => {
    const list = issues({ ...base, skeleton: [] });
    expect(list.filter((x) => x.blocking)).toEqual([]);
    expect(list.some((x) => x.section === "skeleton" && x.message.includes("なくても試せます"))).toBe(true);
  });

  it("連想が長いと、短くするよう知らせる（試すことはできる）", () => {
    const long = "不等式を見たら、まず文字について解いて、解の範囲を求めることを考える";
    const d = {
      ...base,
      associations: base.associations.map((a) => (a.id === "a1" ? { ...a, title: long } : a)),
    };
    const list = issues(d);
    expect(list.filter((x) => x.blocking)).toEqual([]);
    expect(list.some((x) => x.message.includes("長めです"))).toBe(true);
  });

  it("内蔵の問題の連想は、どれも単語や短い文になっている", () => {
    for (const p of problems) {
      for (const t of [...p.associations, ...p.combinations]) {
        expect(displayLength(t.title), `${p.id} ${t.id}「${t.title}」`).toBeLessThanOrEqual(TITLE_GUIDE);
      }
    }
  });

  it("数式は、LaTeX の書き方より短く数える", () => {
    expect(displayLength("平方完成")).toBe(4);
    expect(displayLength("$\\dfrac{D}{4}$ を使う")).toBe(3 + 6);
    expect(displayLength("軸 $x=a$ が動く")).toBe(1 + 2 + 3);
  });
});

describe("直すことの一覧", () => {
  it("空の下書きは試せない", () => {
    const list = issues(emptyDraft("x"));
    expect(list.some((x) => x.blocking)).toBe(true);
    expect(list.map((x) => x.section)).toContain("text");
  });
  it("数式の書きまちがいを見つける", () => {
    const d = { ...emptyDraft("x"), title: "t", unit: "u", text: "$\\frac{1$ を求めよ" };
    expect(issues(d).some((x) => x.message.includes("数式"))).toBe(true);
  });
});

describe("消える着眼点は付けなくてよい", () => {
  const base = fromProblem(problems.find((p) => p.id === "quadratic-min")!);
  // 模範解答で使う連想に、消える着眼点の行を付けかけた（まだ選んでいない）
  const used = base.solution.flatMap((s) => s.fromThoughts).find((id) => base.associations.some((a) => a.id === id))!;
  const started = {
    ...base,
    associations: base.associations.map((a) => (a.id === used ? { ...a, rejectedBy: [{ fragmentId: "", reason: "" }] } : a)),
  };
  it("選んでいない行があっても、試せなくならない", () => {
    expect(issues(started).filter((x) => x.blocking)).toEqual([]);
    expect(isPlayable(toProblem(started))).toBe(true);
  });
  it("選んでいない行は、問題データに入れない（消えない連想になる）", () => {
    const a = toProblem(started).associations.find((x) => x.id === used)!;
    expect(a.rejectedBy).toBeUndefined();
  });
  it("消える着眼点を選んだら、理由は入れる", () => {
    const other = base.marks.find((m) => m.id !== started.associations.find((a) => a.id === used)!.fragmentId)!;
    const chosen = {
      ...started,
      associations: started.associations.map((a) =>
        a.id === used ? { ...a, rejectedBy: [{ fragmentId: other.id, reason: "" }] } : a,
      ),
    };
    const messages = issues(chosen).filter((x) => x.blocking).map((x) => x.message);
    expect(messages.some((m) => m.includes("消える理由を入れてください"))).toBe(true);
  });
});

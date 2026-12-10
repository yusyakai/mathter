import { activeLexicon } from "./lexiconStore";
import { MAX_ASSOCIATIONS } from "./thoughts";
import type { Association, LexEntry, LexiconData, Problem, Rejection, Term, Vector } from "./types";

/*
 * 連想辞書を使うロジック。どの関数も、最後の引数で辞書を選べる（省くと、いま使う辞書）。
 * いま使う辞書は、ふだんはアプリに入っているもの。開発用の機能で辞書を直している端末では、直したもの。
 */

/** この値以下の近さの着眼点を見つけると、連想ははじけて消える。 */
export const FAR = -0.5;

export function termOf(id: string | undefined, lex: LexiconData = activeLexicon()): Term | undefined {
  return id ? lex.terms.find((t) => t.id === id) : undefined;
}

/** 2つの向きの近さ（内積）。 */
export function closeness(a: Vector, b: Vector): number {
  let sum = 0;
  for (const [k, v] of Object.entries(a)) sum += v * (b[k] ?? 0);
  return sum;
}

function add(vectors: Vector[]): Vector {
  const sum: Vector = {};
  for (const v of vectors) for (const [k, x] of Object.entries(v)) sum[k] = (sum[k] ?? 0) + x;
  return sum;
}

const norm = (text: string) => text.replace(/[\s$]/g, "");

/** 着眼点の文字から、辞書のことばを見つける（いちばん長く当てはまる書き方のもの）。 */
export function suggestTerm(text: string, lex: LexiconData = activeLexicon()): string | undefined {
  const plain = norm(text);
  let best: { id: string; length: number } | undefined;
  for (const t of lex.terms) {
    for (const alias of [t.label, ...t.aliases]) {
      const a = norm(alias);
      if (a !== "" && plain.includes(a) && (!best || a.length > best.length)) best = { id: t.id, length: a.length };
    }
  }
  return best?.id;
}

/** 連想と、あることばとの近さが遠いとき、その理由。いちばん遠い軸の理由を使う。 */
export function farReason(entry: LexEntry, term: Term, lex: LexiconData = activeLexicon()): string | undefined {
  if (closeness(entry.vector, term.vector) > FAR) return undefined;
  let worst: { axis: string; value: number } | undefined;
  for (const [axis, v] of Object.entries(term.vector)) {
    const value = (entry.vector[axis] ?? 0) * v;
    if (!worst || value < worst.value) worst = { axis, value };
  }
  const axis = worst?.axis ?? "";
  const label = lex.axes.find((a) => a.id === axis)?.label;
  return entry.reasons?.[axis] ?? `「${label ?? term.label}」とは遠い連想なので、使わない。`;
}

export const lexId = (fragmentId: string, entryId: string) => `L:${fragmentId}:${entryId}`;
export const isLexId = (id: string) => id.startsWith("L:");

/** 辞書の連想が、ある問題の着眼点でどうなるか。 */
export type EntryOutcome =
  /** シャボン玉で出る。rejectedBy があれば、その着眼点を見つけるとはじける */
  | { kind: "shown"; rejectedBy: Rejection[] }
  /** 問題に手で書いた連想と同じ（同じことば・同じ型）なので出さない */
  | { kind: "same" }
  /** 問題のほかの着眼点のことばと遠いので、はじめから出さない */
  | { kind: "far" }
  /** 1つの着眼点に出せる数（MAX_ASSOCIATIONS）を超えるので出さない */
  | { kind: "full" };

export interface FragmentPlan {
  fragmentId: string;
  term: Term;
  results: { entry: LexEntry; outcome: EntryOutcome }[];
}

/**
 * 辞書のことばにひも付いた着眼点ごとに、辞書の連想を出すかどうかを決める。
 * - その問題のほかの着眼点のことばと近い連想だけを出す（よく思い浮かぶ連想 common は、遠くても出す。
 *   ほかに辞書のことばにひも付いた着眼点がないときは、比べようがないので全部出す）
 * - ほかの着眼点のことばと遠い連想は、その着眼点を見つけたときにはじけるようにする（rejectedBy）
 * - 問題に手で書いた連想と同じもの（同じ型・同じことば）は出さない
 * - 1つの着眼点の連想は、手で書いたものと合わせて MAX_ASSOCIATIONS まで
 */
export function planProblem(problem: Problem, lex: LexiconData = activeLexicon()): FragmentPlan[] {
  const termed = [...problem.fragments]
    .sort((a, b) => a.priority - b.priority)
    .flatMap((f) => {
      const t = termOf(f.term, lex);
      return t ? [{ id: f.id, term: t }] : [];
    });
  const titles = new Set(problem.associations.map((a) => norm(a.title)));
  const patterns = new Set(problem.associations.flatMap((a) => (a.patternId ? [a.patternId] : [])));
  return termed.map((f) => {
    const others = termed.filter((g) => g.id !== f.id);
    const context = add(others.map((g) => g.term.vector));
    let room = MAX_ASSOCIATIONS - problem.associations.filter((a) => a.fragmentId === f.id).length;
    const own = lex.entries.filter((e) => e.term === f.term.id);
    const outcomes = new Map<string, EntryOutcome>();
    const candidates = own
      .filter((e) => {
        const same = titles.has(norm(e.title)) || (!!e.patternId && patterns.has(e.patternId));
        if (same) outcomes.set(e.id, { kind: "same" });
        return !same;
      })
      .map((e) => ({ e, near: closeness(e.vector, context) }))
      .filter(({ e, near }) => {
        // ほかに比べることばがないときは、そのことばの連想をすべて出す
        const keep = near > 0 || e.common || others.length === 0;
        if (!keep) outcomes.set(e.id, { kind: "far" });
        return keep;
      })
      // 問題に近いものから。よく思い浮かぶけれど遠いものは、そのあと
      .sort((a, b) => b.near - a.near);
    for (const { e } of candidates) {
      if (room <= 0) {
        outcomes.set(e.id, { kind: "full" });
        continue;
      }
      room--;
      const rejectedBy: Rejection[] = others.flatMap((g) => {
        const reason = farReason(e, g.term, lex);
        return reason ? [{ fragmentId: g.id, reason }] : [];
      });
      outcomes.set(e.id, { kind: "shown", rejectedBy });
      titles.add(norm(e.title));
      if (e.patternId) patterns.add(e.patternId);
    }
    // 出すもの（問題に近い順）、数を超えたもの、出さないもの（辞書の順）の順に並べる
    const ranked = [...candidates.map(({ e }) => e), ...own.filter((e) => !candidates.some((c) => c.e === e))];
    return { fragmentId: f.id, term: f.term, results: ranked.map((entry) => ({ entry, outcome: outcomes.get(entry.id)! })) };
  });
}

/** 辞書のことばにひも付いた着眼点に、辞書の連想を足す（どれを足すかは planProblem で決める）。 */
export function expandProblem(problem: Problem, lex: LexiconData = activeLexicon()): Problem {
  const plan = planProblem(problem, lex);
  if (plan.length === 0) return problem;
  const extra: Association[] = [];
  // 足す順番は、見る順番の着眼点ごとに、問題に近いものから（planProblem の並び）
  for (const f of plan) {
    for (const { entry: e, outcome } of f.results.filter((r) => r.outcome.kind === "shown")) {
      const rejectedBy = outcome.kind === "shown" ? outcome.rejectedBy : [];
      extra.push({
        id: lexId(f.fragmentId, e.id),
        fragmentId: f.fragmentId,
        ...(e.patternId ? { patternId: e.patternId } : {}),
        title: e.title,
        detail: e.detail,
        ...(e.graph ? { graph: e.graph } : {}),
        ...(rejectedBy.length ? { rejectedBy } : {}),
      });
    }
  }
  return { ...problem, associations: [...problem.associations, ...extra] };
}

/** 辞書の連想のうち、ことばに付いているもの。 */
export function entriesOf(termId: string, lex: LexiconData = activeLexicon()): LexEntry[] {
  return lex.entries.filter((e) => e.term === termId);
}

/** 辞書の中身の検査。問題がなければ空配列。どの連想・ことばのことかは、名前で示す。 */
export function validateLexicon(lex: LexiconData = activeLexicon()): string[] {
  const errors: string[] = [];
  const axisIds = new Set(lex.axes.map((a) => a.id));
  const termById = new Map(lex.terms.map((t) => [t.id, t]));
  const seen = (list: { id: string }[], what: string) => {
    const ids = new Set<string>();
    for (const x of list) {
      if (ids.has(x.id)) errors.push(`${what}の id が重複しています：${x.id}`);
      ids.add(x.id);
    }
  };
  seen(lex.axes, "軸");
  seen(lex.terms, "ことば");
  seen(lex.entries, "連想");
  for (const a of lex.axes) if (a.label.trim() === "") errors.push("名前のない軸があります。");
  for (const t of lex.terms) {
    const name = `ことば「${t.label}」`;
    if (t.label.trim() === "") errors.push("名前のないことばがあります。");
    if (t.unit.trim() === "") errors.push(`${name}：単元を入れてください。`);
    for (const k of Object.keys(t.vector)) if (!axisIds.has(k)) errors.push(`${name}：ない軸（${k}）を使っています。`);
  }
  for (const e of lex.entries) {
    const own = termById.get(e.term);
    const name = `連想「${e.title}」（${own?.label ?? "ことばなし"}）`;
    if (!own) errors.push(`${name}：ことばがありません。`);
    if (e.title.trim() === "") errors.push(`${own?.label ?? "ことばなし"}の連想に、ことばが入っていません。`);
    if (e.detail.trim() === "") errors.push(`${name}：くわしい説明を入れてください。`);
    for (const k of [...Object.keys(e.vector), ...Object.keys(e.reasons ?? {})]) {
      if (!axisIds.has(k)) errors.push(`${name}：ない軸（${k}）を使っています。`);
    }
    for (const [k, v] of Object.entries(e.vector)) {
      const label = lex.axes.find((a) => a.id === k)?.label ?? k;
      if (v < -1 || v > 1) errors.push(`${name}：「${label}」の近さは −1〜1 にしてください。`);
    }
    // 自分のことばとは近いこと（自分のことばを見つけて消えることがないように）
    if (own && closeness(e.vector, own.vector) <= FAR) errors.push(`${name}：自分のことばと遠くなっています（自分のことばの軸を正にしてください）。`);
  }
  return errors;
}

import { axes, lexicon, terms } from "./data/lexicon";
import { MAX_ASSOCIATIONS } from "./thoughts";
import type { Association, LexEntry, Problem, Rejection, Term, Vector } from "./types";

/** この値以下の近さの着眼点を見つけると、連想ははじけて消える。 */
export const FAR = -0.5;

const termById = new Map(terms.map((t) => [t.id, t]));
const axisLabel = new Map(axes.map((a) => [a.id, a.label]));

export function termOf(id: string | undefined): Term | undefined {
  return id ? termById.get(id) : undefined;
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
export function suggestTerm(text: string): string | undefined {
  const plain = norm(text);
  let best: { id: string; length: number } | undefined;
  for (const t of terms) {
    for (const alias of [t.label, ...t.aliases]) {
      const a = norm(alias);
      if (a !== "" && plain.includes(a) && (!best || a.length > best.length)) best = { id: t.id, length: a.length };
    }
  }
  return best?.id;
}

/** 連想と、あることばとの近さが遠いとき、その理由。いちばん遠い軸の理由を使う。 */
export function farReason(entry: LexEntry, term: Term): string | undefined {
  if (closeness(entry.vector, term.vector) > FAR) return undefined;
  let worst: { axis: string; value: number } | undefined;
  for (const [axis, v] of Object.entries(term.vector)) {
    const value = (entry.vector[axis] ?? 0) * v;
    if (!worst || value < worst.value) worst = { axis, value };
  }
  const axis = worst?.axis ?? "";
  return entry.reasons?.[axis] ?? `「${axisLabel.get(axis) ?? term.label}」とは遠い連想なので、使わない。`;
}

export const lexId = (fragmentId: string, entryId: string) => `L:${fragmentId}:${entryId}`;
export const isLexId = (id: string) => id.startsWith("L:");

/**
 * 辞書のことばにひも付いた着眼点に、辞書の連想を足す。
 * - その問題のほかの着眼点のことばと近い連想だけを出す（よく思い浮かぶ連想 common は、遠くても出す。
 *   ほかに辞書のことばにひも付いた着眼点がないときは、比べようがないので全部出す）
 * - ほかの着眼点のことばと遠い連想は、その着眼点を見つけたときにはじけるようにする（rejectedBy）
 * - 問題に手で書いた連想と同じもの（同じ型・同じことば）は出さない
 * - 1つの着眼点の連想は、手で書いたものと合わせて MAX_ASSOCIATIONS まで
 */
export function expandProblem(problem: Problem): Problem {
  const termed = [...problem.fragments]
    .sort((a, b) => a.priority - b.priority)
    .flatMap((f) => {
      const t = termOf(f.term);
      return t ? [{ id: f.id, term: t }] : [];
    });
  if (termed.length === 0) return problem;
  const titles = new Set(problem.associations.map((a) => norm(a.title)));
  const patterns = new Set(problem.associations.flatMap((a) => (a.patternId ? [a.patternId] : [])));
  const extra: Association[] = [];
  for (const f of termed) {
    const others = termed.filter((g) => g.id !== f.id);
    const context = add(others.map((g) => g.term.vector));
    const room = MAX_ASSOCIATIONS - problem.associations.filter((a) => a.fragmentId === f.id).length;
    const candidates = lexicon
      .filter((e) => e.term === f.term.id)
      .filter((e) => !titles.has(norm(e.title)) && !(e.patternId && patterns.has(e.patternId)))
      .map((e) => ({ e, near: closeness(e.vector, context) }))
      // ほかに比べることばがないときは、そのことばの連想をすべて出す
      .filter(({ e, near }) => near > 0 || e.common || others.length === 0)
      // 問題に近いものから。よく思い浮かぶけれど遠いものは、そのあと
      .sort((a, b) => b.near - a.near);
    for (const { e } of candidates.slice(0, Math.max(0, room))) {
      const rejectedBy: Rejection[] = others.flatMap((g) => {
        const reason = farReason(e, g.term);
        return reason ? [{ fragmentId: g.id, reason }] : [];
      });
      extra.push({
        id: lexId(f.id, e.id),
        fragmentId: f.id,
        ...(e.patternId ? { patternId: e.patternId } : {}),
        title: e.title,
        detail: e.detail,
        ...(e.graph ? { graph: e.graph } : {}),
        ...(rejectedBy.length ? { rejectedBy } : {}),
      });
      titles.add(norm(e.title));
      if (e.patternId) patterns.add(e.patternId);
    }
  }
  return { ...problem, associations: [...problem.associations, ...extra] };
}

/** 辞書の連想のうち、ことばに付いているもの。 */
export function entriesOf(termId: string): LexEntry[] {
  return lexicon.filter((e) => e.term === termId);
}

/** 辞書の中身の検査。問題がなければ空配列。 */
export function validateLexicon(): string[] {
  const errors: string[] = [];
  const axisIds = new Set(axes.map((a) => a.id));
  const ids = new Set<string>();
  for (const t of terms) {
    for (const k of Object.keys(t.vector)) if (!axisIds.has(k)) errors.push(`${t.id}: 軸 ${k} がない`);
  }
  for (const e of lexicon) {
    if (ids.has(e.id)) errors.push(`id が重複: ${e.id}`);
    ids.add(e.id);
    if (!termById.has(e.term)) errors.push(`${e.id}: ことば ${e.term} がない`);
    for (const k of [...Object.keys(e.vector), ...Object.keys(e.reasons ?? {})]) {
      if (!axisIds.has(k)) errors.push(`${e.id}: 軸 ${k} がない`);
    }
    for (const [k, v] of Object.entries(e.vector)) {
      if (v < -1 || v > 1) errors.push(`${e.id}: 軸 ${k} の値は −1〜1 にする`);
    }
    // 自分のことばとは近いこと（自分のことばを見つけて消えることがないように）
    const own = termById.get(e.term);
    if (own && closeness(e.vector, own.vector) <= FAR) errors.push(`${e.id}: 自分のことばと遠い`);
  }
  return errors;
}

import { prepare } from "./graph/spec";
import type { Association, Combination, Problem, Rejection, RichText, Thought } from "./types";

export function allThoughts(problem: Problem): Map<string, Thought> {
  const map = new Map<string, Thought>();
  for (const a of problem.associations) map.set(a.id, { kind: "association", ...a });
  for (const c of problem.combinations) map.set(c.id, { kind: "combination", ...c });
  return map;
}

/** 2つの考えをくっつけて生まれる組み合わせ（順不同）。なければ undefined。 */
export function findCombination(
  problem: Problem,
  x: string,
  y: string,
): Combination | undefined {
  return problem.combinations.find(
    (c) => (c.from[0] === x && c.from[1] === y) || (c.from[0] === y && c.from[1] === x),
  );
}

/**
 * ボードに見えているカード。board には置いた考えすべての id が入っていて、
 * くっつけて別の考えに代わったものは見せない。
 */
export function visibleCards(problem: Problem, board: string[]): string[] {
  const merged = new Set(
    problem.combinations.filter((c) => board.includes(c.id)).flatMap((c) => c.from),
  );
  return board.filter((id) => !merged.has(id));
}

/** id の考えを含んでいる、いま見えているカード。ボードになければ undefined。 */
export function cardContaining(
  problem: Problem,
  board: string[],
  id: string,
): string | undefined {
  if (!board.includes(id)) return undefined;
  let current = id;
  for (;;) {
    const parent = problem.combinations.find(
      (c) => board.includes(c.id) && c.from.includes(current),
    );
    if (!parent) return current;
    current = parent.id;
  }
}

/** 保存されていたボードから、知らない id や、元の考えが欠けた組み合わせを取り除く。 */
export function sanitizeBoard(problem: Problem, board: string[]): string[] {
  const known = allThoughts(problem);
  let result = [...new Set(board)].filter((id) => known.has(id));
  for (;;) {
    const next = result.filter((id) => {
      const t = known.get(id)!;
      return t.kind === "association" || t.from.every((f) => result.includes(f));
    });
    if (next.length === result.length) return result;
    result = next;
  }
}

/** id の考えのもとになった考えすべて（くっつける前までさかのぼる）。 */
export function sourcesOf(problem: Problem, id: string): string[] {
  const combo = problem.combinations.find((c) => c.id === id);
  if (!combo) return [];
  return combo.from.flatMap((f) => [f, ...sourcesOf(problem, f)]);
}

/** 解答で使う考え（組み合わせのもと・骨組み・模範解答に出てくるもの）の id。 */
export function neededThoughts(problem: Problem): Set<string> {
  return new Set([
    ...problem.combinations.flatMap((c) => c.from),
    ...problem.skeleton.flatMap((k) => k.thoughts),
    ...problem.solution.flatMap((s) => s.fromThoughts),
  ]);
}

/**
 * 学習者が消した連想を、消してよいか・残したほうがよいか（「消した理由を確かめる」で出す）。
 * - delete：消してよい。reasons は消せる理由（きっかけのことばと理由）
 * - keep：この問題を解くのに使う。reason は作る人が書いた残す理由（なければ決まった言い方で出す）
 * - unused：模範解答では使わない（消せる理由は書かれていない）
 * - unknown：分からない（理由が書かれておらず、模範解答とのつながりも分からない）
 */
export type Verdict =
  | { kind: "delete"; reasons: Rejection[] }
  | { kind: "keep"; reason?: RichText }
  | { kind: "unused" }
  | { kind: "unknown" };

/**
 * 消せる理由を、出す順に並べる。学習者が見つけた（押した）ことばがきっかけの理由を先にする
 * （理由が いくつもあるときは、はじめは1つ目だけを出す）。
 */
export function orderReasons(reasons: Rejection[], found: string[]): Rejection[] {
  return [...reasons.filter((r) => found.includes(r.fragmentId)), ...reasons.filter((r) => !found.includes(r.fragmentId))];
}

export function verdictOf(problem: Problem, id: string): Verdict {
  const a = problem.associations.find((x) => x.id === id);
  if (!a) return { kind: "unknown" };
  if (a.rejectedBy?.length) return { kind: "delete", reasons: a.rejectedBy };
  const needed = neededThoughts(problem);
  const keep = a.keepReason?.trim();
  if (keep || needed.has(id) || a.used) return { kind: "keep", ...(keep ? { reason: keep } : {}) };
  // 辞書から足した連想は、問題文の例に「使う解き方」が書いてあるときだけ、使わないと言える
  if (isLexId(id)) return a.used === false ? { kind: "unused" } : { kind: "unknown" };
  // 手で書いた連想は、模範解答などに考えがつながっているときだけ、使わないと言える
  return needed.size > 0 ? { kind: "unused" } : { kind: "unknown" };
}

/** 連想を出す着眼点（もとの着眼点と、同じ連想が思い浮かぶほかの着眼点）。 */
export function triggersOf(association: Association): string[] {
  return [association.fragmentId, ...(association.also ?? [])];
}

/** 連想が浮かぶ着眼点（出す着眼点のうち、いちばん先に見つけたもの）。まだ見つけていなければ undefined。 */
export function shownAt(association: Association, found: string[]): string | undefined {
  const triggers = triggersOf(association);
  return found.find((f) => triggers.includes(f));
}

/** 手で書く連想の数の上限（1つの着眼点あたり）。辞書から足す連想は数えない（すべて出す）。 */
export const MAX_ASSOCIATIONS = 6;

/** 辞書から足した連想の id（L:着眼点:連想）。 */
export const lexId = (fragmentId: string, entryId: string) => `L:${fragmentId}:${entryId}`;
export const isLexId = (id: string) => id.startsWith("L:");
/** 辞書から足した連想の、着眼点の id（着眼点の id には「:」が入ることがあるので、最後の「:」の前まで）。 */
export const lexFragmentOf = (id: string) => id.slice(2, id.lastIndexOf(":"));

/** 問題データの参照切れなどを検査する。問題がなければ空配列。 */
export function validateProblem(problem: Problem): string[] {
  const errors: string[] = [];
  const fragmentIds = new Set(problem.fragments.map((f) => f.id));
  const inText = problem.segments.flatMap((s) => (s.fragmentId ? [s.fragmentId] : []));
  for (const f of inText) {
    if (!fragmentIds.has(f)) errors.push(`問題文の着眼点 ${f} が fragments にない`);
  }
  for (const f of fragmentIds) {
    if (!inText.includes(f)) errors.push(`着眼点 ${f} が問題文にない`);
  }
  const priorities = problem.fragments.map((f) => f.priority).sort((a, b) => a - b);
  if (priorities.some((p, i) => p !== i + 1)) {
    errors.push("priority は 1 から順に重複なく付ける");
  }
  const thoughtIds = new Set<string>();
  for (const t of [...problem.associations, ...problem.combinations]) {
    if (thoughtIds.has(t.id)) errors.push(`id が重複: ${t.id}`);
    thoughtIds.add(t.id);
  }
  for (const f of fragmentIds) {
    const mine = problem.associations.filter((a) => a.fragmentId === f);
    const n = mine.filter((a) => !isLexId(a.id)).length;
    // 連想辞書のことばにひも付いた着眼点は、手で書く連想がなくてもよい
    const termed = problem.fragments.some((x) => x.id === f && x.term);
    if ((mine.length < 1 && !termed) || n > MAX_ASSOCIATIONS) {
      errors.push(`着眼点 ${f} の連想は1〜${MAX_ASSOCIATIONS}個にする（現在 ${n}）`);
    }
  }
  for (const a of problem.associations) {
    if (!fragmentIds.has(a.fragmentId)) errors.push(`${a.id}: 着眼点 ${a.fragmentId} がない`);
    for (const r of a.rejectedBy ?? []) {
      if (!fragmentIds.has(r.fragmentId)) errors.push(`${a.id}: 消せる理由のきっかけ ${r.fragmentId} がない`);
      if (r.fragmentId === a.fragmentId) errors.push(`${a.id}: 自分の着眼点を、消せる理由のきっかけにはできない`);
      if (r.reason.trim() === "") errors.push(`${a.id}: 消せる理由がない`);
    }
    if (a.rejectedBy?.length && a.keepReason?.trim()) errors.push(`${a.id}: 消せる理由と残す理由の両方がある`);
  }
  // 消せる理由を書いた連想は、解答で使う考えのもとにしてはいけない（消してよいと教えてしまうため）
  const needed = neededThoughts(problem);
  for (const a of problem.associations) {
    if (a.rejectedBy?.length && needed.has(a.id)) {
      errors.push(`${a.id}: 消せる理由を書いた連想が、組み合わせ・骨組み・解答に使われている`);
    }
  }
  const used = new Set<string>();
  for (const c of problem.combinations) {
    for (const f of c.from) {
      if (!thoughtIds.has(f) || f === c.id) errors.push(`${c.id}: 元の考え ${f} が不正`);
      if (used.has(f)) errors.push(`${f} を元にする組み合わせが2つ以上ある`);
      used.add(f);
    }
  }
  const placedOnce = new Set<string>();
  for (const k of problem.skeleton) {
    if (k.thoughts.length === 0) errors.push(`${k.id}: 置ける考えがない`);
    for (const t of k.thoughts) {
      if (!thoughtIds.has(t)) errors.push(`${k.id}: 考え ${t} がない`);
      if (placedOnce.has(t)) errors.push(`${t} が骨組みの2か所にある`);
      placedOnce.add(t);
    }
  }
  // 各段の1つ目の考えを、同時にボードに出せること（一方が他方のもとになっていない）
  const main = problem.skeleton.flatMap((k) => k.thoughts.slice(0, 1));
  for (const t of main) {
    for (const u of main) {
      if (t !== u && thoughtIds.has(t) && sourcesOf(problem, t).includes(u)) {
        errors.push(`骨組みの ${u} は ${t} のもとになっていて、同時に置けない`);
      }
    }
  }
  for (const s of problem.solution) {
    for (const f of s.fromFragments) {
      if (!fragmentIds.has(f)) errors.push(`${s.id}: 着眼点 ${f} がない`);
    }
    for (const t of s.fromThoughts) {
      if (!thoughtIds.has(t)) errors.push(`${s.id}: 考え ${t} がない`);
    }
  }
  for (const t of [...problem.associations, ...problem.combinations]) {
    if (!t.graph) continue;
    const ready = prepare(t.graph);
    if ("error" in ready) errors.push(`${t.id}: ${ready.error}`);
  }
  const texts = [
    ...problem.segments.map((s) => s.text),
    ...problem.associations.flatMap((a) => [a.title, a.detail]),
    ...problem.combinations.flatMap((c) => [c.title, c.detail]),
    ...problem.solution.map((s) => s.text),
  ];
  for (const t of texts) {
    if ((t.match(/\$/g) ?? []).length % 2 !== 0) errors.push(`$ が閉じていない: ${t}`);
  }
  return errors;
}

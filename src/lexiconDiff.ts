import {
  entryTitle,
  expandProblem,
  fragmentText,
  likelySize,
  isWordSpot,
  planProblem,
  spotProblem,
  type BubbleSize,
  type EntryOutcome,
} from "./lexicon";
import { isLexId, lexFragmentOf } from "./thoughts";
import type { LexExample, LexiconData, Problem } from "./types";

/*
 * 辞書を直したときの、変わったところと、問題での出方の変化（開発用の機能で使う。画面に依存しない）。
 */

export interface LexChange {
  what: "解き方" | "ことば" | "連想" | "問題文の例";
  kind: "足した" | "直した" | "消した";
  name: string;
}

/** 2つの辞書をくらべて、足した・直した・消したものを並べる。 */
export function lexiconChanges(before: LexiconData, after: LexiconData): LexChange[] {
  const changes: LexChange[] = [];
  const termLabel = (id: string) => after.terms.find((t) => t.id === id)?.label ?? before.terms.find((t) => t.id === id)?.label ?? "";
  const compare = <T extends { id: string }>(what: LexChange["what"], a: T[], b: T[], name: (x: T) => string) => {
    const old = new Map(a.map((x) => [x.id, x]));
    const now = new Map(b.map((x) => [x.id, x]));
    for (const x of b) {
      const o = old.get(x.id);
      if (!o) changes.push({ what, kind: "足した", name: name(x) });
      else if (JSON.stringify(o) !== JSON.stringify(x)) changes.push({ what, kind: "直した", name: name(x) });
    }
    for (const x of a) if (!now.has(x.id)) changes.push({ what, kind: "消した", name: name(x) });
  };
  compare("解き方", before.methods, after.methods, (m) => m.title);
  compare("ことば", before.terms, after.terms, (t) => t.label);
  compare("連想", before.entries, after.entries, (e) => `${entryTitle(e, after.methods.some((m) => m.id === e.method) ? after : before)}（${termLabel(e.term)}）`);
  compare("問題文の例", before.examples, after.examples, (x) => exampleName(x));
  return changes;
}

/** 問題文の例の名前（はじめの方の文字）。 */
export function exampleName(x: LexExample): string {
  if (!x.text) return `内蔵の問題（${x.problem ?? ""}）`;
  const plain = x.text.replace(/\$/g, "");
  return plain.length > 24 ? `${plain.slice(0, 24)}…` : plain;
}

/** 辞書を変えると、シャボン玉の出方（出る連想・大きさ・はじける着眼点）が変わる問題。 */
export function affectedProblems(problems: Problem[], before: LexiconData, after: LexiconData): Problem[] {
  const look = (p: Problem, lex: LexiconData) => {
    const e = expandProblem(p, lex);
    const all = e.fragments.map((f) => f.id);
    return JSON.stringify([
      e.segments.map((s) => s.fragmentId ?? ""),
      e.associations.map((a) => [
        a.id,
        a.title,
        a.detail,
        a.patternId,
        a.also,
        a.rejectedBy?.map((r) => r.fragmentId),
        a.likely ? [likelySize(a.likely, []), likelySize(a.likely, all)] : undefined,
      ]),
    ]);
  };
  return problems.filter((p) => look(p, before) !== look(p, after));
}

/** あることばの連想が、各問題でどう出るか（ことばにひも付いた着眼点ごと）。 */
export interface TermUse {
  /** 問題（辞書のことばを押せるようにしたもの） */
  problem: Problem;
  fragmentId: string;
  results: { entryId: string; title: string; outcome: EntryOutcome; before?: EntryOutcome }[];
}

export function termUses(problems: Problem[], termId: string, lex: LexiconData, before?: LexiconData): TermUse[] {
  return problems.flatMap((raw) => {
    const problem = spotProblem(raw, lex);
    const plan = planProblem(problem, lex);
    const old = before ? planProblem(raw, before) : [];
    return plan
      .filter((f) => f.term.id === termId)
      .map((f) => {
        const oldResults = old.find((o) => o.fragmentId === f.fragmentId)?.results ?? [];
        return {
          problem,
          fragmentId: f.fragmentId,
          results: f.results.map((r) => ({
            entryId: r.entry.id,
            title: r.title,
            outcome: r.outcome,
            before: before ? oldResults.find((o) => o.entry.id === r.entry.id)?.outcome : undefined,
          })),
        };
      });
  });
}

const SIZE: Record<BubbleSize, string> = { small: "小さく", medium: "ふつうの大きさで", large: "大きく" };
const SIZE_TO: Record<BubbleSize, string> = { small: "小さく", medium: "ふつうの大きさに", large: "大きく" };

/**
 * 出方を、先生が読める文にする（はじめの大きさ、着眼点をすべて見つけたときの大きさ、はじける着眼点）。
 * fragmentId は、その連想を出すことばの着眼点。
 */
export function outcomeText(outcome: EntryOutcome, problem: Problem, fragmentId?: string): string {
  switch (outcome.kind) {
    case "shown": {
      const first = likelySize(outcome.likely, []);
      const last = likelySize(outcome.likely, problem.fragments.map((f) => f.id));
      const size = first === last ? `${SIZE[first]}出る` : `${SIZE[first]}出て、着眼点をすべて見つけると${SIZE_TO[last]}なる`;
      return outcome.rejectedBy.length === 0
        ? size
        : `${size}。「${outcome.rejectedBy.map((r) => fragmentText(problem, r.fragmentId)).join("」「")}」を見つけるとはじける`;
    }
    case "same": {
      // 辞書の連想どうしと、作る人が書いていない所（自動で押せるようにしたことば）では、同じ連想をまとめて出す
      const shared = isLexId(outcome.as) || (fragmentId !== undefined && isWordSpot(fragmentId));
      if (!shared) return "出ない（問題に同じ連想が書いてある）";
      const at = isLexId(outcome.as)
        ? lexFragmentOf(outcome.as)
        : problem.associations.find((a) => a.id === outcome.as)?.fragmentId ?? "";
      return `「${fragmentText(problem, at)}」の連想と同じなので、まとめて出す（どちらを押しても出る）`;
    }
  }
}

export const sameOutcome = (a: EntryOutcome | undefined, b: EntryOutcome | undefined): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** まだ使われていない id を作る（id は画面には出さない）。 */
export function freshId(prefix: string, used: string[]): string {
  const set = new Set(used);
  for (let i = 1; ; i++) if (!set.has(`${prefix}${i}`)) return `${prefix}${i}`;
}

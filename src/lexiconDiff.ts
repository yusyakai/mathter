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
import type { LexExample, LexiconData, Problem, Rejection } from "./types";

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

/**
 * 辞書を変えると、シャボン玉の出方（出る連想・大きさ）や、消せる理由の提案が変わる問題
 * （使う理由は問題に書いたものだけなので、辞書を変えても変わらない。提案が変わったら、作る人が見直す）。
 */
export function affectedProblems(problems: Problem[], before: LexiconData, after: LexiconData): Problem[] {
  const look = (p: Problem, lex: LexiconData) => {
    const e = expandProblem(p, lex);
    return JSON.stringify([
      e.segments.map((s) => s.fragmentId ?? ""),
      e.associations.map((a) => [
        a.id,
        a.title,
        a.detail,
        a.patternId,
        a.also,
        a.rejectedBy?.map((r) => r.fragmentId),
        a.likely ? likelySize(a.likely) : undefined,
      ]),
      planProblem(p, lex).map((f) => f.results.map((r) => (r.outcome.kind === "shown" ? r.outcome.suggested.map((x) => x.fragmentId) : []))),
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

/**
 * 出方を、先生が読める文にする（大きさ、問題に書いた消せる理由のきっかけ、辞書の消せる理由の提案のうち問題にまだ書いていないもの）。
 * fragmentId は、その連想を出すことばの着眼点。
 */
export function outcomeText(outcome: EntryOutcome, problem: Problem, fragmentId?: string): string {
  switch (outcome.kind) {
    case "shown": {
      const names = (rs: Rejection[]) => rs.map((r) => fragmentText(problem, r.fragmentId)).join("」「");
      const size = `${SIZE[likelySize(outcome.likely)]}出る${outcome.likely.size ? "（大きさは作る人が決めた）" : ""}`;
      const popped = outcome.rejectedBy.length === 0 ? "" : `。「${names(outcome.rejectedBy)}」があるので消せる（消せる理由を書いた）`;
      const keep = outcome.keepReason ? "。残す理由を書いた" : "";
      const open = outcome.suggested.filter((s) => !outcome.rejectedBy.some((r) => r.fragmentId === s.fragmentId));
      const proposal =
        open.length === 0 || outcome.keepReason ? "" : `。辞書の提案：「${names(open)}」があるので消せる（問題にはまだ書いていない）`;
      return `${size}${popped}${keep}${proposal}`;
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

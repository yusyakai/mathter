import { problems as builtinProblems } from "./data/problems";
import { activeLexicon } from "./lexiconStore";
import { isLexId, lexId, neededThoughts } from "./thoughts";
import type {
  Association,
  BubbleSize,
  Fragment,
  LexEntry,
  LexExample,
  LexiconData,
  Likely,
  Method,
  Problem,
  Rejection,
  Term,
  TextSegment,
} from "./types";
import { mathRanges } from "./words";

/*
 * 連想辞書を使うロジック。どの関数も、最後の引数で辞書を選べる（省くと、いま使う辞書）。
 * いま使う辞書は、ふだんはアプリに入っているもの。開発用の機能で辞書を直している端末では、直したもの。
 *
 * 辞書は単元ごと：連想（ことば → 解き方）は、入っている単元（units）を持つ。問題には、その問題の単元の辞書の連想だけが出る
 * （ほかの単元の解き方は、思い浮かびやすくても出さない）。問題文の中で押せるのも、その単元の辞書に連想があることばだけ。
 * - シャボン玉の大きさ ＝ 同じ単元の問題文の例のうち、ことば e が出てくる例で解き方 m を使った割合（一般的な起こりやすさ）。
 *   問題のほかのことばでは変えない。その問題で変えたいときは作る人が決める。例が少ないうちは、ふつうの値（PRIOR）に寄せる
 * - 消せる理由 ＝ 単元の辞書の決まり（rules：「ことば v があれば、解き方 m は使わない」と、その理由）。
 *   数えた結果から自動では作らない。決まりを直せば、その単元のすべての問題で直る
 */

/** 例がないときの起こりやすさ（シャボン玉はふつうの大きさ）。 */
export const PRIOR = 0.3;
/** 例が少ないとき、どれだけふつうの値に寄せるか（例 何問ぶんとして足すか）。 */
const WEIGHT = 2;
/** シャボン玉の大きさの境目。これ以上は大きく、SMALL_P 以下は小さく出す。 */
export const LARGE_P = 0.5;
export const SMALL_P = 0.2;

const logit = (p: number) => Math.log(p / (1 - p));
export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const round = (x: number) => Math.round(x * 100) / 100;

export function termOf(id: string | undefined, lex: LexiconData = activeLexicon()): Term | undefined {
  return id ? lex.terms.find((t) => t.id === id) : undefined;
}

export function methodOf(id: string | undefined, lex: LexiconData = activeLexicon()): Method | undefined {
  return id ? lex.methods.find((m) => m.id === id) : undefined;
}

/** 問題で使う単元（その単元の辞書の連想が出る）。 */
export function problemUnits(problem: Pick<Problem, "unit" | "extraUnits">): string[] {
  return [...new Set([problem.unit, ...(problem.extraUnits ?? [])].filter((u) => u.trim() !== ""))];
}

/** 問題文の例の単元（内蔵の問題の例は、その問題の単元）。 */
export function exampleUnit(x: LexExample): string | undefined {
  return x.unit ?? (x.problem ? builtinProblems.find((p) => p.id === x.problem)?.unit : undefined);
}

const docUnit = (lex: LexiconData, id: string) => {
  const x = lex.examples.find((e) => e.id === id);
  return x ? exampleUnit(x) : undefined;
};

const unitCache = new WeakMap<LexiconData, Map<string, LexiconData>>();

/**
 * 単元の辞書：その単元に入っている連想と、その連想のあることば、その単元の問題文の例と決まりだけの辞書。
 * 解き方はすべて残す（例が使う解き方を数えるため）。
 */
export function unitLexicon(lex: LexiconData, units: string[]): LexiconData {
  const key = [...units].sort().join("\n");
  let byKey = unitCache.get(lex);
  if (!byKey) unitCache.set(lex, (byKey = new Map()));
  const cached = byKey.get(key);
  if (cached) return cached;
  const inUnit = (u: string | undefined) => u !== undefined && units.includes(u);
  const entries = lex.entries.filter((e) => e.units.some(inUnit));
  const terms = new Set(entries.map((e) => e.term));
  const result: LexiconData = {
    methods: lex.methods,
    terms: lex.terms.filter((t) => terms.has(t.id)),
    entries,
    examples: lex.examples.filter((x) => inUnit(exampleUnit(x))),
    rules: (lex.rules ?? []).filter((r) => inUnit(r.unit)),
  };
  byKey.set(key, result);
  return result;
}

/** 連想に出す言い方（ことばごとの言い方がなければ、解き方のもの）。［ことば］があれば、問題では押したことばに置きかわる。 */
export function entryTitle(entry: LexEntry, lex: LexiconData = activeLexicon()): string {
  return entry.title ?? methodOf(entry.method, lex)?.title ?? "";
}

/**
 * 言い方や説明の中で、押した問題文のことばに置きかえる印（例：「個数＝［ことば］」は「5個」を押すと「個数＝5個」）。
 * 数式（LaTeX）では使わない全角の文字にしている（{} は ${}_n\mathrm{C}_r$ などで使う）。
 */
export const WORDS = "［ことば］";

/** 印［ことば］を、押した問題文のことばに置きかえる。 */
export function fillWords(text: string, words: string): string {
  return text.split(WORDS).join(words);
}

/**
 * 着眼点の問題文の文字。作る人が書いた所を優先する
 * （辞書のことばを自動で押せるようにした所は、同じことばが何か所にもあるので、はじめの1つ）。
 */
export function fragmentText(problem: Problem, fragmentId: string): string {
  const mine = problem.segments.filter((s) => s.fragmentId === fragmentId);
  const written = mine.filter((s) => !s.auto);
  return (written.length > 0 ? written : mine.slice(0, 1))
    .map((s) => s.text)
    .join("")
    .trim();
}

export function entryDetail(entry: LexEntry, lex: LexiconData = activeLexicon()): string {
  return entry.detail ?? methodOf(entry.method, lex)?.detail ?? "";
}

/** 辞書の連想のうち、ことばに付いているもの。 */
export function entriesOf(termId: string, lex: LexiconData = activeLexicon()): LexEntry[] {
  return lex.entries.filter((e) => e.term === termId);
}

/** ことばを探しやすい形にする（全角・半角をそろえ、空白・$・数式のすき間を除く）。 */
export function normText(text: string): string {
  // LaTeX の空白（\, など）は、形をそろえる前に除く（全角の「＼」のあとの空白を LaTeX の空白とまちがえないため。plainOf と同じ順）
  return text
    .replace(/\\(?:quad|qquad|[,;:! ])/g, "")
    .normalize("NFKC")
    .replace(/[\s$]/g, "");
}

const norm = (text: string) => text.replace(/[\s$]/g, "");

/** 言い方の中心（「微分（増減を調べる）」なら「微分」）。手で書いた連想と同じものか見分けるのに使う。 */
function core(title: string): string {
  const n = norm(title);
  const c = n.replace(/（[^）]*）/g, "");
  return c.length >= 2 ? c : n;
}

interface Hit {
  term: string;
  start: number;
  end: number;
}

function hitsOf(text: string, lex: LexiconData): Hit[] {
  const plain = normText(text);
  const hits: Hit[] = [];
  for (const t of lex.terms) {
    for (const alias of t.aliases) {
      const a = normText(alias);
      if (a === "") continue;
      for (let i = plain.indexOf(a); i >= 0; i = plain.indexOf(a, i + 1)) hits.push({ term: t.id, start: i, end: i + a.length });
    }
  }
  // 長い書き方から取り、その中に入ってしまう短い書き方は数えない（「最大公約数」の中の「約数」など）
  hits.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const taken: Hit[] = [];
  for (const h of hits) if (!taken.some((k) => k.start <= h.start && h.end <= k.end)) taken.push(h);
  return taken.sort((a, b) => a.start - b.start);
}

const LATEX_SPACE = /\\(?:qquad|quad|[,;:! ])/y;

/**
 * normText と同じ形にしながら、その1文字ずつが、もとの文のどこから来たかを覚えておく。
 * from[i]〜to[i] が、形をそろえた文の i 文字目のもとの位置。形がそろわない文（めずらしい文字の組み合わせ）は undefined。
 */
function plainOf(text: string): { plain: string; from: number[]; to: number[] } | undefined {
  let plain = "";
  const from: number[] = [];
  const to: number[] = [];
  for (let i = 0; i < text.length; ) {
    LATEX_SPACE.lastIndex = i;
    const space = LATEX_SPACE.exec(text);
    if (space) {
      i += space[0].length;
      continue;
    }
    const ch = String.fromCodePoint(text.codePointAt(i)!);
    const n = ch.normalize("NFKC").replace(/[\s$]/g, "");
    for (let k = 0; k < n.length; k++) {
      from.push(i);
      to.push(i + ch.length);
    }
    plain += n;
    i += ch.length;
  }
  return plain === normText(text) ? { plain, from, to } : undefined;
}

/** 熟語の一部になる文字（漢字・カタカナ・英数字）。ことばを、熟語の切れ目まで広げるのに使う。 */
const COMPOUND_CHAR = /[\p{Script=Han}々〆ヶ\p{Script=Katakana}ー0-9A-Za-z０-９Ａ-Ｚａ-ｚ]/u;

/** 自動で押せるようにした、辞書のことばの着眼点の id（ことばごとに1つ）。 */
export const wordSpotId = (termId: string) => `w:${termId}`;
/** 作る人が書いていない、自動で押せるようにした着眼点か。 */
export const isWordSpot = (fragmentId: string) => fragmentId.startsWith("w:");

/** 問題文の一部分にある辞書のことばの、もとの文での位置。 */
export interface WordSpan {
  term: string;
  start: number;
  end: number;
}

/**
 * 文の中の辞書のことばを、押せるまとまりとして取り出す（もとの文での位置）。
 * - 長い書き方を先に取り、重なる短い書き方は使わない
 * - 数式（$...$）は分けない。数式の中身をまるごと含むときは数式ごと取り、一部だけのときは使わない
 * - 熟語の切れ目まで広げる（「選び」→「選び方」、「回目」→「2回目」、「個のデータ」→「5個のデータ」、「の比」→「辺の比」）
 */
export function wordSpans(text: string, lex: LexiconData = activeLexicon()): WordSpan[] {
  const p = plainOf(text);
  if (!p) return [];
  // 数式ごとに、その中身が形をそろえた文のどこからどこまでか
  const maths = mathRanges(text).flatMap(([ms, me]) => {
    const inside = p.from.flatMap((o, i) => (o > ms && o < me - 1 ? [i] : []));
    return inside.length > 0 ? [{ ms, me, first: inside[0], last: inside[inside.length - 1] }] : [];
  });
  const hits: WordSpan[] = [];
  for (const t of lex.terms) {
    for (const alias of t.aliases) {
      const a = normText(alias);
      if (a === "") continue;
      for (let i = p.plain.indexOf(a); i >= 0; i = p.plain.indexOf(a, i + 1)) {
        const j = i + a.length - 1;
        let start = p.from[i];
        let end = p.to[j];
        let ok = true;
        for (const m of maths) {
          if (j < m.first || m.last < i) continue;
          if (i <= m.first && m.last <= j) {
            start = Math.min(start, m.ms);
            end = Math.max(end, m.me);
          } else ok = false;
        }
        if (ok) hits.push({ term: t.id, start, end });
      }
    }
  }
  hits.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const taken: WordSpan[] = [];
  for (const h of hits) if (!taken.some((k) => k.start < h.end && h.start < k.end)) taken.push(h);
  taken.sort((a, b) => a.start - b.start);
  return taken.map((h, n) => {
    const left = n > 0 ? taken[n - 1].end : 0;
    const right = n + 1 < taken.length ? taken[n + 1].start : text.length;
    let { start, end } = h;
    while (start > left && COMPOUND_CHAR.test(text[start - 1])) start--;
    while (end < right && COMPOUND_CHAR.test(text[end])) end++;
    return { term: h.term, start, end };
  });
}

/**
 * 問題文の中の辞書のことばを、押せる着眼点にする（作る人が書いた着眼点の外にあるもの）。
 * - 同じことばは、何か所にあっても1つの着眼点にまとめる。作る人がそのことばの着眼点を書いていれば、それにまとめる
 * - 見る順番は、作る人が書いた着眼点のあと（問題文に出てくる順）
 * 何度かけても同じになる（自動で付けた所は着眼点の中なので、もう一度は見つからない）。
 */
export function spotProblem(problem: Problem, all: LexiconData = activeLexicon()): Problem {
  const lex = unitLexicon(all, problemUnits(problem));
  const byTerm = new Map<string, string>();
  for (const f of [...problem.fragments].sort((a, b) => a.priority - b.priority)) {
    if (f.term && !byTerm.has(f.term)) byTerm.set(f.term, f.id);
  }
  let priority = Math.max(0, ...problem.fragments.map((f) => f.priority));
  const added: Fragment[] = [];
  const segments: TextSegment[] = [];
  let changed = false;
  for (const seg of problem.segments) {
    const spans = seg.fragmentId ? [] : wordSpans(seg.text, lex);
    if (spans.length === 0) {
      segments.push(seg);
      continue;
    }
    changed = true;
    let at = 0;
    for (const s of spans) {
      if (s.start > at) segments.push({ text: seg.text.slice(at, s.start) });
      let id = byTerm.get(s.term);
      if (!id) {
        id = wordSpotId(s.term);
        byTerm.set(s.term, id);
        added.push({ id, priority: ++priority, term: s.term });
      }
      segments.push({ text: seg.text.slice(s.start, s.end), fragmentId: id, auto: true });
      at = s.end;
    }
    if (at < seg.text.length) segments.push({ text: seg.text.slice(at) });
  }
  return changed ? { ...problem, segments, fragments: [...problem.fragments, ...added] } : problem;
}

/** 文の中にある辞書のことばと、その場所（normText した文の中の位置。長い書き方を先に取る）。 */
export function termHits(text: string, lex: LexiconData = activeLexicon()): { term: string; start: number; end: number }[] {
  return hitsOf(text, lex);
}

/** 文の中にある辞書のことば（出てくる順）。 */
export function findTerms(text: string, lex: LexiconData = activeLexicon()): string[] {
  return [...new Set(hitsOf(text, lex).map((h) => h.term))];
}

/** 着眼点の文字から、辞書のことばを見つける（いちばん長く当てはまる書き方のもの）。 */
export function suggestTerm(text: string, lex: LexiconData = activeLexicon()): string | undefined {
  let best: Hit | undefined;
  for (const h of hitsOf(text, lex)) if (!best || h.end - h.start > best.end - best.start) best = h;
  return best?.term;
}

export { isLexId, lexId };

/** 問題文全体（着眼点も含めて、前から順に）。 */
export function problemText(problem: Problem): string {
  return problem.segments.map((s) => s.text).join("");
}

/** 例1つ：出てくることばと、使う解き方。 */
export interface Doc {
  id: string;
  problem?: string;
  terms: Set<string>;
  methods: Set<string>;
}

interface Corpus {
  docs: Doc[];
  /** ことば → そのことばが出てくる例 */
  byTerm: Map<string, Doc[]>;
}

const corpusCache = new WeakMap<LexiconData, Corpus>();

/** 辞書の例を、ことばと解き方の組にする（辞書ごとに一度だけ計算する）。 */
export function corpusOf(lex: LexiconData = activeLexicon()): Corpus {
  const cached = corpusCache.get(lex);
  if (cached) return cached;
  const docs: Doc[] = lex.examples.map((x) => {
    const p = x.problem ? builtinProblems.find((q) => q.id === x.problem) : undefined;
    const text = x.text ?? (p ? problemText(p) : "");
    const terms = new Set([
      ...findTerms(text, lex),
      ...(x.terms ?? []),
      ...(p?.fragments.flatMap((f) => (f.term ? [f.term] : [])) ?? []),
    ]);
    return { id: x.id, ...(x.problem ? { problem: x.problem } : {}), terms, methods: new Set(x.methods) };
  });
  const byTerm = new Map<string, Doc[]>();
  for (const d of docs) for (const t of d.terms) byTerm.set(t, [...(byTerm.get(t) ?? []), d]);
  const corpus = { docs, byTerm };
  corpusCache.set(lex, corpus);
  return corpus;
}

/** 数えた結果。n は条件に合う例の数、k はそのうち解き方を使った数、p は寄せたあとの割合。 */
export interface Stat {
  n: number;
  k: number;
  p: number;
}

function count(lex: LexiconData, terms: string[], method: string, skip?: string): { n: number; k: number } {
  const [first, ...rest] = terms;
  let n = 0;
  let k = 0;
  for (const d of corpusOf(lex).byTerm.get(first) ?? []) {
    if (skip !== undefined && d.problem === skip) continue;
    if (!rest.every((t) => d.terms.has(t))) continue;
    n++;
    if (d.methods.has(method)) k++;
  }
  return { n, k };
}

/** ことば term から解き方 method が思い浮かぶ起こりやすさ。skip の問題の例は数えない（その問題自身で答え合わせしないため）。 */
export function chance(term: string, method: string, lex: LexiconData = activeLexicon(), skip?: string): Stat {
  const { n, k } = count(lex, [term], method, skip);
  return { n, k, p: (k + WEIGHT * PRIOR) / (n + WEIGHT) };
}

/** ことば term に、ほかのことば other もあるときの起こりやすさ。例が少ないうちは、term だけの値（base）に寄せる。 */
export function chanceWith(
  term: string,
  other: string,
  method: string,
  base: number,
  lex: LexiconData = activeLexicon(),
  skip?: string,
): Stat {
  const { n, k } = count(lex, [term, other], method, skip);
  return { n, k, p: (k + WEIGHT * base) / (n + WEIGHT) };
}

/** 起こりやすさの変化（対数オッズの差）。正なら大きくなり、負なら小さくなる。 */
export const shift = (from: number, to: number) => round(logit(to) - logit(from));

export type { BubbleSize };

export function sizeOfP(p: number): BubbleSize {
  return p >= LARGE_P ? "large" : p <= SMALL_P ? "small" : "medium";
}

/** シャボン玉の大きさ（作る人がその問題で決めた大きさ、なければ一般的な大きさ）。起こりやすさがなければ、ふつう。 */
export function likelySize(likely: Likely | undefined): BubbleSize {
  if (!likely) return "medium";
  return likely.size ?? sizeOfP(sigmoid(likely.base));
}

/** 辞書の連想が、ある問題の着眼点でどうなるか。 */
export type EntryOutcome =
  /**
   * シャボン玉で出る。likely で大きさが決まる。
   * rejectedBy は、作る人がこの問題で書いた消せる理由。ruled は、単元の辞書の決まりから付いた消せる理由
   * （その問題で使う解き方・残す理由を書いた連想には付かない）。keepReason は残す理由
   */
  | { kind: "shown"; likely: Likely; rejectedBy: Rejection[]; ruled: Rejection[]; keepReason?: string }
  /**
   * 問題に手で書いた連想や、先に出した連想と同じ（同じ言い方・同じ型）なので、別には出さない。
   * as はその連想の id。辞書の連想どうしなら、このことばを押してもその連想が出る（先に押した方に浮かぶ）
   */
  | { kind: "same"; as: string };

export interface EntryResult {
  entry: LexEntry;
  title: string;
  /** ことばだけで見たときの起こりやすさ */
  stat: Stat;
  outcome: EntryOutcome;
}

export interface FragmentPlan {
  fragmentId: string;
  term: Term;
  results: EntryResult[];
}

interface Termed {
  id: string;
  term: Term;
}

function termedFragments(problem: Problem, lex: LexiconData): Termed[] {
  return [...problem.fragments]
    .sort((a, b) => a.priority - b.priority)
    .flatMap((f) => {
      const t = termOf(f.term, lex);
      return t ? [{ id: f.id, term: t }] : [];
    });
}

/**
 * 設定に書いた着眼点を、問題の着眼点の id にする（問題は spotProblem したもの）。
 * 辞書のことばの着眼点（`w:ことばのid`）は、作る人がそのことばの着眼点を書いていれば、それにあたる。
 */
export function resolveFragment(problem: Problem, id: string): string | undefined {
  if (problem.fragments.some((f) => f.id === id)) return id;
  if (!isWordSpot(id)) return undefined;
  const term = id.slice(wordSpotId("").length);
  return problem.fragments.find((f) => f.term === term)?.id;
}

/**
 * 消せる理由のきっかけの着眼点を設定に書くときの id。辞書のことばの着眼点は `w:ことばのid` にする
 * （作る人がそのことばの着眼点を書いたり消したりしても、同じ所をさす）。
 * 同じことばの着眼点を作る人が2つ以上書いているときは、どれか分かるように、その着眼点の id のまま。
 */
export function settingFragmentId(problem: Problem, fragmentId: string): string {
  const term = problem.fragments.find((f) => f.id === fragmentId)?.term;
  if (!term || problem.fragments.filter((f) => f.term === term).length > 1) return fragmentId;
  return wordSpotId(term);
}

/**
 * 辞書のことばにひも付いた着眼点ごとに、辞書の連想の出方を決める（問題の単元の辞書だけを使う）。
 * - 連想はすべて出す。大きさは、ことばからの一般的な起こりやすさ（同じ単元の例で使われることが少ないものほど小さい）。
 *   作る人がその問題で大きさを決めていれば、それ（lexSettings）
 * - 消せる理由は、単元の辞書の決まり（問題文にきっかけのことばがあるもの）と、作る人がその問題で書いたもの。
 *   決まりは、その問題で使う解き方（内蔵の問題の例・組み合わせ・骨組み・解答で使うもの）と、残す理由を書いた連想には付けない
 * - 問題に手で書いた連想や、先の着眼点で出した連想と同じもの（同じ言い方・同じ型）は出さない
 * 数えるときは、その問題自身の例は除く。
 */
export function planProblem(raw: Problem, all: LexiconData = activeLexicon()): FragmentPlan[] {
  const lex = unitLexicon(all, problemUnits(raw));
  const problem = spotProblem(raw, all);
  const termed = termedFragments(problem, lex);
  const settings = new Map((problem.lexSettings ?? []).map((s) => [s.entry, s]));
  // 言い方の中心・型 → その連想の id（先に書いたもの・先に出したものを残す）
  const titles = new Map<string, string>();
  const patterns = new Map<string, string>();
  const keep = (title: string, patternId: string | undefined, id: string) => {
    if (!titles.has(core(title))) titles.set(core(title), id);
    if (patternId && !patterns.has(patternId)) patterns.set(patternId, id);
  };
  for (const a of problem.associations) keep(a.title, a.patternId, a.id);
  // この問題で使う解き方（内蔵の問題は例に書いてある）と、組み合わせ・骨組み・解答で使う連想には、決まりの消せる理由を付けない
  const usedMethods = new Set(all.examples.filter((x) => x.problem === problem.id).flatMap((x) => x.methods));
  const needed = neededThoughts(problem);
  return termed.map((f) => {
    const own = entriesOf(f.term.id, lex).filter((e) => methodOf(e.method, lex));
    const words = fragmentText(problem, f.id);
    const results: EntryResult[] = own.map((e) => {
      const m = methodOf(e.method, lex)!;
      const title = fillWords(entryTitle(e, lex), words);
      const stat = chance(f.term.id, m.id, lex, problem.id);
      const same = titles.get(core(title)) ?? (m.patternId ? patterns.get(m.patternId) : undefined);
      if (same) return { entry: e, title, stat, outcome: { kind: "same", as: same } };
      const id = lexId(f.id, e.id);
      keep(title, m.patternId, id);
      const setting = settings.get(e.id);
      const likely: Likely = { base: round(logit(stat.p)), ...(setting?.size ? { size: setting.size } : {}) };
      const rejectedBy: Rejection[] = (setting?.rejectedBy ?? []).flatMap((r) => {
        const at = resolveFragment(problem, r.fragmentId);
        return at && at !== f.id ? [{ fragmentId: at, reason: r.reason }] : [];
      });
      const keepReason = setting?.keepReason?.trim();
      const ruled: Rejection[] =
        keepReason || usedMethods.has(m.id) || needed.has(id)
          ? []
          : lex.rules
              .filter((r) => r.method === m.id)
              .flatMap((r) => {
                const clue = termed.find((g) => g.term.id === r.term);
                return clue && clue.id !== f.id && !rejectedBy.some((x) => x.fragmentId === clue.id)
                  ? [{ fragmentId: clue.id, reason: r.reason }]
                  : [];
              });
      return {
        entry: e,
        title,
        stat,
        outcome: { kind: "shown", likely, rejectedBy, ruled, ...(keepReason ? { keepReason } : {}) },
      };
    });
    // 出すもの（起こりやすい順）、出さないものの順
    results.sort((a, b) => Number(a.outcome.kind === "same") - Number(b.outcome.kind === "same") || b.stat.p - a.stat.p);
    return { fragmentId: f.id, term: f.term, results };
  });
}

/**
 * 問題文の辞書のことばを押せるようにし（spotProblem）、辞書のことばにひも付いた着眼点に、辞書の連想を足す
 * （出方は planProblem で決める）。
 */
export function expandProblem(raw: Problem, all: LexiconData = activeLexicon()): Problem {
  const lex = unitLexicon(all, problemUnits(raw));
  const problem = spotProblem(raw, all);
  const plan = planProblem(problem, all);
  if (plan.length === 0) return problem;
  const termed = termedFragments(problem, lex);
  // 手で書いた連想も、同じ型の解き方が着眼点のことばの連想にあれば、その起こりやすさの大きさで出す
  const own: Association[] = problem.associations.map((a) => {
    const f = termed.find((t) => t.id === a.fragmentId);
    if (!f || !a.patternId) return a;
    const entry = entriesOf(f.term.id, lex).find((e) => methodOf(e.method, lex)?.patternId === a.patternId);
    if (!entry) return a;
    return { ...a, likely: { base: round(logit(chance(f.term.id, entry.method, lex, problem.id).p)) } };
  });
  const extra: Association[] = [];
  // 問題文の例に、この問題で使う解き方が書いてあれば、辞書の連想が解答で使うものかが分かる
  const examples = all.examples.filter((x) => x.problem === raw.id);
  const usedMethods = new Set(examples.flatMap((x) => x.methods));
  // 同じ連想が思い浮かぶ、ほかの着眼点（連想の id → 着眼点）
  const also = new Map<string, string[]>();
  for (const f of plan) {
    for (const r of f.results) {
      if (r.outcome.kind === "same") {
        // 辞書の連想どうしは、どちらのことばを押しても出す。作る人が書いていない所（自動で押せるようにしたことば）では、
        // 問題に書いた連想も出す（押しても何も出ない所を作らないため）
        if (isLexId(r.outcome.as) || isWordSpot(f.fragmentId)) {
          also.set(r.outcome.as, [...(also.get(r.outcome.as) ?? []), f.fragmentId]);
        }
        continue;
      }
      const m = methodOf(r.entry.method, lex);
      extra.push({
        id: lexId(f.fragmentId, r.entry.id),
        fragmentId: f.fragmentId,
        ...(m?.patternId ? { patternId: m.patternId } : {}),
        title: r.title,
        detail: fillWords(entryDetail(r.entry, lex), fragmentText(problem, f.fragmentId)),
        ...(m?.graph ? { graph: m.graph } : {}),
        ...(r.outcome.rejectedBy.length + r.outcome.ruled.length > 0
          ? { rejectedBy: [...r.outcome.rejectedBy, ...r.outcome.ruled] }
          : {}),
        ...(r.outcome.keepReason ? { keepReason: r.outcome.keepReason } : {}),
        ...(examples.length > 0 ? { used: usedMethods.has(r.entry.method) } : {}),
        likely: r.outcome.likely,
      });
    }
  }
  const withAlso = (a: Association): Association => {
    const more = [...new Set(also.get(a.id) ?? [])].filter(
      (x) => x !== a.fragmentId && !a.rejectedBy?.some((r) => r.fragmentId === x),
    );
    return more.length > 0 ? { ...a, also: more } : a;
  };
  return { ...problem, associations: [...own, ...extra].map(withAlso) };
}

/** 辞書の連想の設定（lexSettings）で、直すとよいこと。 */
export interface SettingIssue {
  /** 設定した辞書の連想の id */
  entry: string;
  message: string;
  /** 直すまで、問題として使わない方がよいもの（使う解き方に消せる理由を書いた、など） */
  blocking: boolean;
}

/**
 * 辞書の連想の設定を確かめる。いちばん大事なのは、その問題で使う解き方に消せる理由を書いていないこと
 * （内蔵の問題は、問題文の例に書いた「使う解き方」でくらべる）。
 */
export function checkLexSettings(raw: Problem, lex: LexiconData = activeLexicon()): SettingIssue[] {
  const problem = spotProblem(raw, lex);
  const shown = new Map<string, string>();
  for (const f of planProblem(raw, lex)) {
    for (const r of f.results) if (r.outcome.kind === "shown") shown.set(r.entry.id, f.fragmentId);
  }
  const used = new Set(lex.examples.filter((x) => x.problem === raw.id).flatMap((x) => x.methods));
  const issues: SettingIssue[] = [];
  const seen = new Set<string>();
  for (const s of raw.lexSettings ?? []) {
    const add = (message: string, blocking: boolean) => issues.push({ entry: s.entry, message, blocking });
    const e = lex.entries.find((x) => x.id === s.entry);
    if (!e) {
      add("辞書にない連想（辞書から消えた連想）の設定があります。", true);
      continue;
    }
    const title = entryTitle(e, lex);
    if (seen.has(s.entry)) add(`「${title}」の設定が2つあります。`, true);
    seen.add(s.entry);
    const at = shown.get(s.entry);
    if (at === undefined) {
      add(`「${title}」は、この問題では出ないので、設定は使われません。`, false);
      continue;
    }
    for (const r of s.rejectedBy ?? []) {
      const id = resolveFragment(problem, r.fragmentId);
      if (!id) add(`「${title}」の消せる理由のきっかけのことばが、問題文にありません。`, true);
      else if (id === at) add(`「${title}」は、自分のことばを消せる理由のきっかけにはできません。`, true);
      if (r.reason.trim() === "") add(`「${title}」の、消せる理由を書いてください。`, true);
    }
    if ((s.rejectedBy?.length ?? 0) > 0 && used.has(e.method)) {
      add(`「${title}」は、この問題で使う解き方です。消せる理由を書かないでください。`, true);
    }
    if ((s.rejectedBy?.length ?? 0) > 0 && s.keepReason?.trim()) {
      add(`「${title}」に、消せる理由と残す理由の両方が書いてあります。どちらか一方にしてください。`, true);
    }
  }
  return issues;
}

/** あることばについて、例から数えたこと（辞書のページで見せる）。 */
export interface TermProfile {
  /** このことばが出てくる例の数 */
  n: number;
  /** 解き方ごとの起こりやすさ（連想にあるものと、例で使われているもの） */
  methods: { method: Method; entry?: LexEntry; stat: Stat }[];
  /** よく一緒に出てくることば（n は両方出てくる例の数、lift は偶然より何倍多いか） */
  together: { term: Term; n: number; lift: number }[];
  /** 解き方の使われ方が似ていることば（1 に近いほど似ている） */
  similar: { term: Term; score: number }[];
}

/** ことばごとの、解き方の使われ方（例で使われた割合）。 */
function methodVector(term: string, lex: LexiconData): Map<string, number> {
  const docs = corpusOf(lex).byTerm.get(term) ?? [];
  const v = new Map<string, number>();
  for (const d of docs) for (const m of d.methods) v.set(m, (v.get(m) ?? 0) + 1 / docs.length);
  return v;
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [k, x] of a) {
    dot += x * (b.get(k) ?? 0);
    na += x * x;
  }
  for (const x of b.values()) nb += x * x;
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}

export function termProfile(termId: string, lex: LexiconData = activeLexicon()): TermProfile {
  const { docs, byTerm } = corpusOf(lex);
  const mine = byTerm.get(termId) ?? [];
  const entries = entriesOf(termId, lex);
  const used = new Set(mine.flatMap((d) => [...d.methods]));
  const methods = lex.methods
    .filter((m) => entries.some((e) => e.method === m.id) || used.has(m.id))
    .map((m) => ({ method: m, entry: entries.find((e) => e.method === m.id), stat: chance(termId, m.id, lex) }))
    .sort((a, b) => Number(!a.entry) - Number(!b.entry) || b.stat.k - a.stat.k || b.stat.p - a.stat.p);
  const together = lex.terms
    .filter((t) => t.id !== termId)
    .map((t) => {
      const n = mine.filter((d) => d.terms.has(t.id)).length;
      const other = byTerm.get(t.id)?.length ?? 0;
      return { term: t, n, lift: n === 0 ? 0 : (n * docs.length) / (mine.length * other) };
    })
    .filter((x) => x.n >= 2 && x.lift > 1)
    .sort((a, b) => b.n * Math.log(b.lift) - a.n * Math.log(a.lift))
    .slice(0, 6);
  const self = methodVector(termId, lex);
  const similar = lex.terms
    .filter((t) => t.id !== termId && (byTerm.get(t.id)?.length ?? 0) > 0)
    .map((t) => ({ term: t, score: round(cosine(self, methodVector(t.id, lex))) }))
    .filter((x) => x.score >= 0.4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  return { n: mine.length, methods, together, similar };
}

/** ほかのことばと一緒のとき、ある連想の解き方を使う割合がどう変わるか（よく使う・あまり使わない。決まりを書くときの目安）。大きさは変えない。 */
export interface EntryEffect {
  term: Term;
  stat: Stat;
  shift: number;
}

export function entryEffects(entry: LexEntry, lex: LexiconData = activeLexicon()): EntryEffect[] {
  const base = chance(entry.term, entry.method, lex);
  const mine = corpusOf(lex).byTerm.get(entry.term) ?? [];
  const near = new Set(mine.flatMap((d) => [...d.terms]).filter((t) => t !== entry.term));
  return lex.terms
    .filter((t) => near.has(t.id))
    .map((t) => {
      const stat = chanceWith(entry.term, t.id, entry.method, base.p, lex);
      const w = shift(base.p, stat.p);
      return { term: t, stat, shift: w };
    })
    .filter((x) => Math.abs(x.shift) >= 0.3)
    .sort((a, b) => b.shift - a.shift);
}

/** 辞書の中身の検査。問題がなければ空配列。どの連想・ことばのことかは、名前で示す。 */
export function validateLexicon(lex: LexiconData = activeLexicon()): string[] {
  const errors: string[] = [];
  const seen = (list: { id: string }[], what: string) => {
    const ids = new Set<string>();
    for (const x of list) {
      if (ids.has(x.id)) errors.push(`${what}の id が重複しています：${x.id}`);
      ids.add(x.id);
    }
  };
  seen(lex.methods, "解き方");
  seen(lex.terms, "ことば");
  seen(lex.entries, "連想");
  seen(lex.examples, "問題文の例");
  seen(lex.rules ?? [], "決まり");
  const methodIds = new Set(lex.methods.map((m) => m.id));
  const termById = new Map(lex.terms.map((t) => [t.id, t]));
  for (const m of lex.methods) {
    const name = `解き方「${m.title}」`;
    if (m.title.trim() === "") errors.push("名前のない解き方があります。");
    if (m.unit.trim() === "") errors.push(`${name}：単元を入れてください。`);
    if (m.detail.trim() === "") errors.push(`${name}：くわしい説明を入れてください。`);
  }
  const aliasOwner = new Map<string, string>();
  for (const t of lex.terms) {
    const name = `ことば「${t.label}」`;
    if (t.label.trim() === "") errors.push("名前のないことばがあります。");
    if (t.unit.trim() === "") errors.push(`${name}：単元を入れてください。`);
    for (const a of t.aliases) {
      const key = normText(a);
      if (key === "") errors.push(`${name}：空の書き方があります。`);
      const owner = aliasOwner.get(key);
      if (owner !== undefined && owner !== t.label) errors.push(`${name}：書き方「${a}」が、ことば「${owner}」と重なっています。`);
      aliasOwner.set(key, t.label);
    }
  }
  const pairs = new Set<string>();
  for (const e of lex.entries) {
    const own = termById.get(e.term);
    const m = lex.methods.find((x) => x.id === e.method);
    const name = `連想「${e.title ?? m?.title ?? ""}」（${own?.label ?? "ことばなし"}）`;
    if (!own) errors.push(`${name}：ことばがありません。`);
    if (!m) errors.push(`${name}：解き方がありません。`);
    if (e.title !== undefined && e.title.trim() === "") errors.push(`${name}：言い方が空です。`);
    if (e.detail !== undefined && e.detail.trim() === "") errors.push(`${name}：くわしい説明が空です。`);
    const pair = `${e.term} ${e.method}`;
    if (pairs.has(pair)) errors.push(`${name}：同じことばに、同じ解き方の連想が2つあります。`);
    pairs.add(pair);
    if (!Array.isArray(e.units) || e.units.length === 0 || e.units.some((u) => u.trim() === "")) {
      errors.push(`${name}：どの単元の辞書に入れるかを選んでください。`);
    }
  }
  for (const r of lex.rules ?? []) {
    const t = termById.get(r.term);
    const m = lex.methods.find((x) => x.id === r.method);
    const name = `決まり「${t?.label ?? "？"}があれば${m?.title ?? "？"}は使わない」（${r.unit}）`;
    if (!t) errors.push(`${name}：きっかけのことばがありません。`);
    if (!m) errors.push(`${name}：解き方がありません。`);
    if (r.reason.trim() === "") errors.push(`${name}：理由を書いてください。`);
    const inUnit = (e: LexEntry) => e.units.includes(r.unit);
    if (t && !lex.entries.some((e) => e.term === r.term && inUnit(e))) {
      errors.push(`${name}：きっかけのことばが、この単元の辞書にありません（問題文で見つからない）。`);
    }
    if (m && !lex.entries.some((e) => e.method === r.method && inUnit(e))) {
      errors.push(`${name}：この単元の辞書に、この解き方の連想がありません。`);
    }
    if (lex.entries.some((e) => e.term === r.term && e.method === r.method && inUnit(e))) {
      errors.push(`${name}：きっかけのことば自身から、この解き方が出ます。`);
    }
    // 決まりに合わない例（この単元で、きっかけのことばがあって、その解き方を使う問題文の例）があれば、決まりか例がまちがっている
    const against = corpusOf(lex).docs.filter((d) => d.terms.has(r.term) && d.methods.has(r.method) && docUnit(lex, d.id) === r.unit);
    if (against.length > 0) {
      errors.push(`${name}：きっかけのことばがあって、この解き方を使う問題文の例があります（${against.map((d) => d.problem ?? d.id).join("、")}）。`);
    }
  }
  lex.examples.forEach((x, i) => {
    const name = `問題文の例${i + 1}`;
    const text = x.text ?? (x.problem ? builtinProblems.find((p) => p.id === x.problem)?.segments.length : undefined);
    if (x.problem !== undefined && !builtinProblems.some((p) => p.id === x.problem)) {
      errors.push(`${name}：内蔵の問題（${x.problem}）がありません。`);
    } else if (!text) errors.push(`${name}：問題文がありません。`);
    if (x.methods.length === 0) errors.push(`${name}：使う解き方を選んでください。`);
    if (x.problem === undefined && !x.unit?.trim()) errors.push(`${name}：単元を入れてください。`);
    for (const m of x.methods) if (!methodIds.has(m)) errors.push(`${name}：ない解き方（${m}）を使っています。`);
    for (const t of x.terms ?? []) if (!termById.has(t)) errors.push(`${name}：ないことば（${t}）を使っています。`);
  });
  return errors;
}

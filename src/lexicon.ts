import { problems as builtinProblems } from "./data/problems";
import { activeLexicon } from "./lexiconStore";
import { isLexId, lexId } from "./thoughts";
import type { Association, LexEntry, LexiconData, Likely, Method, Problem, Rejection, Term } from "./types";

/*
 * 連想辞書を使うロジック。どの関数も、最後の引数で辞書を選べる（省くと、いま使う辞書）。
 * いま使う辞書は、ふだんはアプリに入っているもの。開発用の機能で辞書を直している端末では、直したもの。
 *
 * 近さは手で決めず、問題文の例（examples）から数える。
 * - ことば e から解き方 m が思い浮かぶ起こりやすさ ＝ e が出てくる例のうち、m を使った割合
 * - ほかのことば v を見つけたときの変化 ＝ e と v が両方出てくる例のうち、m を使った割合とのちがい
 * 例が少ないうちは、ふつうの値（PRIOR）やことばだけの値に寄せる。例を足すたびに計算し直す。
 * 生成AIが、たくさんの文章でことばが一緒に出てくる様子から、ことばどうしの近さを作るのと同じ考え方。
 */

/** 例がないときの起こりやすさ（シャボン玉はふつうの大きさ）。 */
export const PRIOR = 0.3;
/** 例が少ないとき、どれだけふつうの値に寄せるか（例 何問ぶんとして足すか）。 */
const WEIGHT = 2;
/** はじける：ほかのことばを見つけると、起こりやすさがこれ以下になり、 */
export const POP_P = 0.15;
/** それが、少なくともこの数の例から言えるとき。 */
export const POP_MIN = 3;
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

/** 着眼点の問題文の文字。 */
export function fragmentText(problem: Problem, fragmentId: string): string {
  return problem.segments
    .filter((s) => s.fragmentId === fragmentId)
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
  return text
    .normalize("NFKC")
    .replace(/\\(?:quad|qquad|[,;:! ])/g, "")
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

export type BubbleSize = "small" | "medium" | "large";

function sizeOfP(p: number): BubbleSize {
  return p >= LARGE_P ? "large" : p <= SMALL_P ? "small" : "medium";
}

/** いまのシャボン玉の大きさ（見つけた着眼点の分を足す）。起こりやすさがなければ、ふつう。 */
export function likelySize(likely: Likely | undefined, found: string[]): BubbleSize {
  if (!likely) return "medium";
  let z = likely.base;
  for (const [f, w] of Object.entries(likely.by ?? {})) if (found.includes(f)) z += w;
  return sizeOfP(sigmoid(z));
}

/** いちばん大きくなりうる大きさ（大きくなる着眼点をすべて見つけたとき）。置き場所はこの大きさでとる。 */
export function maxSize(likely: Likely | undefined): BubbleSize {
  if (!likely) return "medium";
  let z = likely.base;
  for (const w of Object.values(likely.by ?? {})) if (w > 0) z += w;
  return sizeOfP(sigmoid(z));
}

/** 辞書の連想が、ある問題の着眼点でどうなるか。 */
export type EntryOutcome =
  /** シャボン玉で出る。likely で大きさが決まり、rejectedBy の着眼点を見つけるとはじける */
  | { kind: "shown"; likely: Likely; rejectedBy: Rejection[] }
  /** 問題に手で書いた連想や、先に出した連想と同じ（同じ言い方・同じ型）なので出さない */
  | { kind: "same" };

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

/** はじける理由。数えた例から作る（「〜があると、〜を使うことが多い」）。 */
function popReason(term: Term, other: Term, title: string, s: Stat, best: { title: string; k: number } | undefined): string {
  const pair = `「${term.label}」と「${other.label}」がある${s.n}問`;
  const mine = s.k === 0 ? `「${title}」を使った問題はない。` : `「${title}」を使ったのは${s.k}問だけ。`;
  if (best) {
    const how = best.k * 2 >= s.n ? "を使うことが多い" : "などを使う";
    return `「${other.label}」があると、「${best.title}」${how}（${pair}のうち${best.k}問）。${mine}`;
  }
  return s.k === 0 ? `${pair}では、${mine}` : `${pair}のうち、${mine}`;
}

/** ある着眼点のことばから出る解き方の、起こりやすさと、ほかの着眼点を見つけたときの変化。 */
function likelyOf(
  problem: Problem,
  f: Termed,
  method: string,
  others: Termed[],
  lex: LexiconData,
): { stat: Stat; likely: Likely; low: { g: Termed; s: Stat }[] } {
  const stat = chance(f.term.id, method, lex, problem.id);
  const by: Record<string, number> = {};
  const low: { g: Termed; s: Stat }[] = [];
  for (const g of others) {
    const s = chanceWith(f.term.id, g.term.id, method, stat.p, lex, problem.id);
    const w = shift(stat.p, s.p);
    if (w !== 0) by[g.id] = w;
    if (s.n >= POP_MIN && s.p <= POP_P && w < 0) low.push({ g, s });
  }
  return { stat, likely: { base: round(logit(stat.p)), ...(Object.keys(by).length > 0 ? { by } : {}) }, low };
}

/**
 * 辞書のことばにひも付いた着眼点ごとに、辞書の連想の出方を決める。
 * - 連想はすべて出す。起こりやすさで大きさを変える（例で使われることが少ないものほど小さい）
 * - ほかの着眼点を見つけると、大きさが変わる。そのことばがあるとほとんど使わない連想は、はじける（rejectedBy）
 * - 問題に手で書いた連想や、先の着眼点で出した連想と同じもの（同じ言い方・同じ型）は出さない
 * 数えるときは、その問題自身の例は除く。
 */
export function planProblem(problem: Problem, lex: LexiconData = activeLexicon()): FragmentPlan[] {
  const termed = termedFragments(problem, lex);
  const titles = new Set(problem.associations.map((a) => core(a.title)));
  const patterns = new Set(problem.associations.flatMap((a) => (a.patternId ? [a.patternId] : [])));
  return termed.map((f) => {
    const others = termed.filter((g) => g.term.id !== f.term.id);
    const own = entriesOf(f.term.id, lex).filter((e) => methodOf(e.method, lex));
    const words = fragmentText(problem, f.id);
    const results: EntryResult[] = own.map((e) => {
      const m = methodOf(e.method, lex)!;
      const title = fillWords(entryTitle(e, lex), words);
      if (titles.has(core(title)) || (m.patternId !== undefined && patterns.has(m.patternId))) {
        return { entry: e, title, stat: chance(f.term.id, m.id, lex, problem.id), outcome: { kind: "same" } };
      }
      titles.add(core(title));
      if (m.patternId) patterns.add(m.patternId);
      const { stat, likely, low } = likelyOf(problem, f, m.id, others, lex);
      // ほかの着眼点をすべて見つけても起こりにくいときだけ、はじける。
      // 大きくする着眼点もある（「選ぶ」でも「委員長」があれば順列）ときは、はじけずに大きさだけ変える。
      const all = sigmoid(likely.base + Object.values(likely.by ?? {}).reduce((a, w) => a + w, 0));
      const rejectedBy: Rejection[] = (all <= POP_P ? low : []).map(({ g, s }) => {
        // 同じことばのほかの連想のうち、g があるときにいちばんよく使うもの
        const best = own
          .filter((o) => o !== e)
          .map((o) => ({ title: fillWords(entryTitle(o, lex), words), ...chanceWith(f.term.id, g.term.id, o.method, PRIOR, lex, problem.id) }))
          .filter((o) => o.k > s.k)
          .sort((a, b) => b.k - a.k)[0];
        return { fragmentId: g.id, reason: popReason(f.term, g.term, title, s, best) };
      });
      return { entry: e, title, stat, outcome: { kind: "shown", likely, rejectedBy } };
    });
    // 出すもの（起こりやすい順）、出さないものの順
    results.sort((a, b) => Number(a.outcome.kind === "same") - Number(b.outcome.kind === "same") || b.stat.p - a.stat.p);
    return { fragmentId: f.id, term: f.term, results };
  });
}

/** 辞書のことばにひも付いた着眼点に、辞書の連想を足す（出方は planProblem で決める）。 */
export function expandProblem(problem: Problem, lex: LexiconData = activeLexicon()): Problem {
  const plan = planProblem(problem, lex);
  if (plan.length === 0) return problem;
  const termed = termedFragments(problem, lex);
  // 手で書いた連想も、同じ型の解き方が着眼点のことばの連想にあれば、起こりやすさで大きさを変える
  const own: Association[] = problem.associations.map((a) => {
    const f = termed.find((t) => t.id === a.fragmentId);
    if (!f || !a.patternId) return a;
    const entry = entriesOf(f.term.id, lex).find((e) => methodOf(e.method, lex)?.patternId === a.patternId);
    if (!entry) return a;
    const others = termed.filter((g) => g.term.id !== f.term.id);
    return { ...a, likely: likelyOf(problem, f, entry.method, others, lex).likely };
  });
  const extra: Association[] = [];
  for (const f of plan) {
    for (const r of f.results) {
      if (r.outcome.kind !== "shown") continue;
      const m = methodOf(r.entry.method, lex);
      extra.push({
        id: lexId(f.fragmentId, r.entry.id),
        fragmentId: f.fragmentId,
        ...(m?.patternId ? { patternId: m.patternId } : {}),
        title: r.title,
        detail: fillWords(entryDetail(r.entry, lex), fragmentText(problem, f.fragmentId)),
        ...(m?.graph ? { graph: m.graph } : {}),
        ...(r.outcome.rejectedBy.length > 0 ? { rejectedBy: r.outcome.rejectedBy } : {}),
        likely: r.outcome.likely,
      });
    }
  }
  return { ...problem, associations: [...own, ...extra] };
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

/** ある連想が、ほかのことばがあるとどう変わるか（大きくなる・小さくなる・はじける）。 */
export interface EntryEffect {
  term: Term;
  stat: Stat;
  shift: number;
  pops: boolean;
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
      return { term: t, stat, shift: w, pops: stat.n >= POP_MIN && stat.p <= POP_P && w < 0 };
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
  }
  lex.examples.forEach((x, i) => {
    const name = `問題文の例${i + 1}`;
    const text = x.text ?? (x.problem ? builtinProblems.find((p) => p.id === x.problem)?.segments.length : undefined);
    if (x.problem !== undefined && !builtinProblems.some((p) => p.id === x.problem)) {
      errors.push(`${name}：内蔵の問題（${x.problem}）がありません。`);
    } else if (!text) errors.push(`${name}：問題文がありません。`);
    if (x.methods.length === 0) errors.push(`${name}：使う解き方を選んでください。`);
    for (const m of x.methods) if (!methodIds.has(m)) errors.push(`${name}：ない解き方（${m}）を使っています。`);
    for (const t of x.terms ?? []) if (!termById.has(t)) errors.push(`${name}：ないことば（${t}）を使っています。`);
  });
  return errors;
}

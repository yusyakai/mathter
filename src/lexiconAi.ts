import katex from "katex";
import { patterns as appPatterns } from "./data/patterns";
import { problems as builtinProblems } from "./data/problems";
import { exampleUnit, findTerms, likelySize, normText, planProblem, problemText, termHits, wordSpans } from "./lexicon";
import type { EntryResult } from "./lexicon";
import type { LexEntry, LexiconData, Method, Pattern, Problem, Term } from "./types";
import { mathRanges } from "./words";

/*
 * 資料からAIで作った「足す分」（docs/lexicon-ai/prompt.md 6章の additions.json）を扱う道具。
 * 今の辞書の書き出し、確かめ（形・根拠・写し）、予測テスト、今の辞書とのくらべ。
 * アプリでは使わない（scripts/lexicon-ai.mjs から使う）。
 */

/** いまの指示（prompt.md）の版。 */
export const PROMPT_VERSION = "v4";
/** どの単元にも置くことば。 */
export const CROSS_UNIT = "単元をまたぐことば";

// ---- 形 ----

export interface AddTerm {
  id: string;
  label?: string;
  unit?: string;
  aliases: string[];
}
export interface AddMethod {
  id: string;
  unit: string;
  title: string;
  detail: string;
  patternId?: string;
}
export interface AddEntry {
  term: string;
  method: string;
  title?: string;
  detail?: string;
}
export interface Tempting {
  method: string;
  why: string;
}
export interface AddExample {
  source: string;
  text: string;
  methods: string[];
  tempting?: Tempting[];
  terms?: string[];
  answer?: string;
}
export interface Proposal {
  about: string;
  text: string;
  why: string;
}
/** AIが出す足す分。 */
export interface Additions {
  version: string;
  unit: string;
  terms: AddTerm[];
  methods: AddMethod[];
  entries: AddEntry[];
  examples: AddExample[];
  proposals: Proposal[];
}

/** AIに渡す、今の辞書の一覧（current.json）。問題文の例は入れない。 */
export interface Current {
  unit: string;
  terms: Term[];
  methods: Omit<Method, "graph">[];
  entries: Omit<LexEntry, "id">[];
  patterns: Pick<Pattern, "id" | "unit" | "trigger" | "idea">[];
}

/** source.md の問い1つ（小問。共通の文＋小問の文）。 */
export interface SourceQuestion {
  label: string;
  text: string;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const str = (x: unknown) => (typeof x === "string" ? x : "");
const strs = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);
const list = (x: unknown) => (Array.isArray(x) ? x.filter(isObj) : []);

/**
 * JSON の中で、バックスラッシュを1つしか書いていない LaTeX（\\dfrac など）を、2つに直す。
 * JSON の書き方（\\n などの1文字のもの、\\uXXXX、\\\\、\\"）はそのまま。
 */
export function repairBackslashes(text: string): string {
  return text.replace(/\\(\\|u[0-9a-fA-F]{4}|[a-zA-Z]+|[^])/g, (m, x: string) => {
    if (x === "\\" || x === '"' || x === "/" || /^u[0-9a-fA-F]{4}$/.test(x) || /^[bfnrt]$/.test(x)) return m;
    return "\\\\" + x;
  });
}

/** 読んだ JSON の中の文字列すべて。 */
function stringsOf(x: unknown): string[] {
  if (typeof x === "string") return [x];
  if (Array.isArray(x)) return x.flatMap(stringsOf);
  if (isObj(x)) return Object.values(x).flatMap(stringsOf);
  return [];
}

/**
 * AIが書いた足す分を読む。チャットのAIが付けがちな ```json の囲みは外す。
 * LaTeX のバックスラッシュを1つしか書いていないとき（読めない、または \\frac が改ページ文字になる）は、直して読み、notes に書く。
 * 欄が少し欠けていても読めるだけ読み、読めないときは理由を返す。
 */
export function parseAdditions(text: string): { add: Additions; notes: string[] } | string {
  const body = text.replace(/^\s*```(?:json)?\s*\n/, "").replace(/\n\s*```\s*$/, "");
  const notes: string[] = [];
  const tryParse = (t: string): unknown => {
    try {
      return JSON.parse(t);
    } catch {
      return undefined;
    }
  };
  let raw = tryParse(body);
  const broken = raw === undefined || stringsOf(raw).some((s) => /[\b\f\t\r]|\n[a-zA-Z]{2,}/.test(s));
  if (broken) {
    const fixed = tryParse(repairBackslashes(body));
    if (fixed !== undefined) {
      raw = fixed;
      notes.push("数式のバックスラッシュが1つの所（\\dfrac など）を、2つに直して読みました（JSON の中では2つ重ねる決まり）。");
    }
  }
  if (raw === undefined) {
    try {
      JSON.parse(body);
    } catch (e) {
      return `JSON として読めません（${(e as Error).message}）。`;
    }
  }
  if (!isObj(raw)) return "JSON のいちばん外側が { } になっていません。";
  const add: Additions = {
    version: str(raw.version),
    unit: str(raw.unit),
    terms: list(raw.terms).map((t) => ({
      id: str(t.id),
      ...(t.label !== undefined ? { label: str(t.label) } : {}),
      ...(t.unit !== undefined ? { unit: str(t.unit) } : {}),
      aliases: strs(t.aliases),
    })),
    methods: list(raw.methods).map((m) => ({
      id: str(m.id),
      unit: str(m.unit),
      title: str(m.title),
      detail: str(m.detail),
      // 指示の前の版で使っていた pattern も読む
      patternId: str(m.patternId ?? m.pattern),
    })),
    entries: list(raw.entries).map((e) => ({
      term: str(e.term),
      method: str(e.method),
      ...(e.title !== undefined ? { title: str(e.title) } : {}),
      ...(e.detail !== undefined ? { detail: str(e.detail) } : {}),
    })),
    examples: list(raw.examples).map((x) => ({
      source: str(x.source),
      text: str(x.text),
      methods: strs(x.methods),
      tempting: list(x.tempting).map((t) => ({ method: str(t.method), why: str(t.why) })),
      terms: strs(x.terms),
      answer: str(x.answer),
    })),
    proposals: list(raw.proposals).map((p) => ({ about: str(p.about), text: str(p.text), why: str(p.why) })),
  };
  return { add, notes };
}

// ---- 今の辞書の書き出し ----

/**
 * 今の辞書から、AIに渡す一覧を作る。ことば・解き方・連想・型はすべて
 * （ほかの単元のことばも資料の問いに出る。「または」の連想を知らないと、同じ連想を作り直す）。
 * withoutUnit なら、この単元のことば・解き方・型と、それにかかわる連想を除く（ゼロから作ってくらべるため）。
 */
export function exportCurrent(lex: LexiconData, patterns: Pattern[], unit: string, withoutUnit = false): Current {
  const drop = (u: string) => withoutUnit && u === unit;
  const terms = lex.terms.filter((t) => !drop(t.unit));
  const methods = lex.methods.filter((m) => !drop(m.unit));
  const pats = patterns.filter((p) => !drop(p.unit));
  const termIds = new Set(terms.map((t) => t.id));
  const methodIds = new Set(methods.map((m) => m.id));
  const patternIds = new Set(pats.map((p) => p.id));
  return {
    unit,
    terms: terms.map(({ id, label, unit, aliases }) => ({ id, label, unit, aliases })),
    methods: methods.map(({ id, unit, title, detail, patternId }) => ({
      id,
      unit,
      title,
      detail,
      ...(patternId && patternIds.has(patternId) ? { patternId } : {}),
    })),
    entries: lex.entries
      .filter((e) => termIds.has(e.term) && methodIds.has(e.method))
      .map(({ term, method, units, title, detail }) => ({
        term,
        method,
        units: [...units],
        ...(title !== undefined ? { title } : {}),
        ...(detail !== undefined ? { detail } : {}),
      })),
    patterns: pats.map(({ id, unit, trigger, idea }) => ({ id, unit, trigger, idea })),
  };
}

/** アプリに入っている型と、内蔵の問題の文（ヒントに問題の式が入っていないかを見るのに使う）。 */
export const builtin = {
  patterns: appPatterns,
  problemTexts: () => builtinProblems.map(problemText),
};

/** current.json の文字列。1つ1行にする（AIにも人にも読みやすく、短い）。 */
export function formatCurrent(c: Current): string {
  const rows = (items: unknown[]) => items.map((x) => "    " + JSON.stringify(x)).join(",\n");
  return (
    `{\n  "unit": ${JSON.stringify(c.unit)},\n  "terms": [\n${rows(c.terms)}\n  ],\n  "methods": [\n${rows(c.methods)}\n  ],\n` +
    `  "entries": [\n${rows(c.entries)}\n  ],\n  "patterns": [\n${rows(c.patterns)}\n  ]\n}\n`
  );
}

// ---- 資料の文字のファイル ----

/** source.md を問いごとに分ける。小問は、大問（中問）の共通の文＋小問の文。 */
export function parseSource(md: string): SourceQuestion[] {
  const groups: { label: string; stem: string[]; subs: { label: string; lines: string[] }[] }[] = [];
  let into: string[] | undefined;
  for (const line of md.split(/\r?\n/)) {
    const h3 = /^###\s+(.+?)\s*$/.exec(line);
    const h2 = /^##\s+(.+?)\s*$/.exec(line);
    if (h3) {
      const g = groups[groups.length - 1];
      if (!g) continue;
      const sub = { label: h3[1], lines: [] as string[] };
      g.subs.push(sub);
      into = sub.lines;
    } else if (h2) {
      const g = { label: h2[1], stem: [] as string[], subs: [] };
      groups.push(g);
      into = g.stem;
    } else if (/^#\s/.test(line)) into = undefined;
    else into?.push(line);
  }
  return groups.flatMap((g) => {
    const stem = g.stem.join("\n").trim();
    if (g.subs.length === 0) return [{ label: g.label, text: stem }];
    return g.subs.map((s) => ({ label: s.label, text: [stem, s.lines.join("\n").trim()].filter((t) => t !== "").join("\n") }));
  });
}

/** 図の説明（段階0のAIが書いたもの）は、資料の文ではないので根拠に使わない。 */
const withoutFigures = (text: string) => text.replace(/［図[：:][^］]*］/g, "");

// ---- 足す分を辞書にする ----

const slug = (id: string) => id.replace(/^new:/, "").replace(/^[tm]-/, "");
/** 連想の id（ことばと解き方の id から作る。「t-root」「m-rationalize」なら「root.rationalize」）。 */
export const entryIdOf = (term: string, method: string) => `${slug(term)}.${slug(method)}`;

/** current.json を、例のない辞書にする。 */
export function currentLexicon(c: Current): LexiconData {
  return {
    methods: c.methods.map((m) => ({ ...m })),
    terms: c.terms.map((t) => ({ ...t, aliases: [...t.aliases] })),
    entries: c.entries.map((e) => ({ id: entryIdOf(e.term, e.method), ...e, units: [...(e.units ?? [c.unit])] })),
    examples: [],
    rules: [],
  };
}

/**
 * 辞書に足す分を足す（確かめ・予測テスト用。new: の仮の名前のまま）。
 * 足す分の例の id は add-1, add-2 …（足す分の並びの順）。
 */
export function withAdditions(base: LexiconData, add: Additions): LexiconData {
  const more = new Map<string, string[]>();
  for (const t of add.terms) if (!t.id.startsWith("new:")) more.set(t.id, [...(more.get(t.id) ?? []), ...t.aliases]);
  const terms = base.terms.map((t) => {
    const extra = (more.get(t.id) ?? []).filter((a) => !t.aliases.some((b) => normText(b) === normText(a)));
    return extra.length > 0 ? { ...t, aliases: [...t.aliases, ...extra] } : t;
  });
  for (const t of add.terms) {
    if (t.id.startsWith("new:") && !terms.some((x) => x.id === t.id)) {
      terms.push({ id: t.id, label: t.label ?? t.id, unit: t.unit ?? add.unit, aliases: t.aliases });
    }
  }
  const methods = [...base.methods];
  for (const m of add.methods) {
    if (!methods.some((x) => x.id === m.id)) {
      methods.push({ id: m.id, unit: m.unit, title: m.title, detail: m.detail, ...(m.patternId ? { patternId: m.patternId } : {}) });
    }
  }
  const entries = [...base.entries];
  for (const e of add.entries) {
    // 今の辞書にある連想は、この単元の辞書にも入れる
    const k = entries.findIndex((x) => x.term === e.term && x.method === e.method);
    if (k >= 0) {
      if (!entries[k].units.includes(add.unit)) entries[k] = { ...entries[k], units: [...entries[k].units, add.unit] };
      continue;
    }
    let id = entryIdOf(e.term, e.method);
    for (let n = 2; entries.some((x) => x.id === id); n++) id = `${entryIdOf(e.term, e.method)}-${n}`;
    entries.push({ id, ...e, units: [add.unit] });
  }
  const examples = [
    ...base.examples,
    ...add.examples.map((x, i) => ({
      id: `add-${i + 1}`,
      unit: add.unit,
      text: x.text,
      ...(x.terms && x.terms.length > 0 ? { terms: x.terms } : {}),
      methods: x.methods,
      source: x.source,
    })),
  ];
  return { methods, terms, entries, examples, rules: base.rules ?? [] };
}

// ---- 確かめ ----

export type IssueKind = "term" | "method" | "entry" | "example" | "all";
export interface Issue {
  kind: IssueKind;
  /** 足す分の中の何番目か（0から）。全体のことなら -1 */
  index: number;
  where: string;
  what: string;
}
export interface CheckResult {
  errors: Issue[];
  warnings: Issue[];
  counts: {
    newTerms: number;
    addedAliases: number;
    newMethods: number;
    entries: number;
    examples: number;
    proposals: number;
    questions: number;
    questionsWithExample: number;
  };
}

/** 画面での題の長さ（数式は記号1つを1字として、ざっと数える）。 */
export function displayLength(text: string): number {
  return text
    .replace(/\$/g, "")
    .replace(/\\[a-zA-Z]+/g, "#")
    .replace(/[{}^_\s\\]/g, "").length;
}

/** 数式（$...$）が KaTeX で表示できないもの。 */
function badMath(text: string): string[] {
  return text
    .split("$")
    .filter((_, i) => i % 2 === 1)
    .filter((part) => {
      try {
        katex.renderToString(part, { throwOnError: true });
        return false;
      } catch {
        return true;
      }
    });
}

/** $ で囲んでいない数式（\frac や x^2 など）。アプリでは記号のまま出てしまう。 */
function bareMath(text: string): string[] {
  const outside = text.split("$").filter((_, i) => i % 2 === 0);
  const found = outside.flatMap((part) => [...part.matchAll(/\\[a-zA-Z]+(?:\{[^{}]*\})?|[_^]\{?[A-Za-z0-9]+\}?/g)].map((m) => m[0]));
  return [...new Set(found)];
}

/** 文字の2つ組の重なり（0〜1）。似た題を見つけるのに使う。 */
function similarity(a: string, b: string): number {
  const grams = (s: string) => {
    const n = normText(s);
    const out = new Set<string>();
    for (let i = 0; i + 1 < n.length; i++) out.add(n.slice(i, i + 2));
    return out;
  };
  const x = grams(a);
  const y = grams(b);
  if (x.size === 0 || y.size === 0) return 0;
  let both = 0;
  for (const g of x) if (y.has(g)) both++;
  return (2 * both) / (x.size + y.size);
}

/** 数式の命令の名前と {}^_ を除いた文字の位置（写しは、画面で見える形に近い文字でくらべる。「\mathrm{A}」は「A」）。 */
function shownIndexes(s: string): number[] {
  const drop = new Array<boolean>(s.length).fill(false);
  for (const m of s.matchAll(/\\[a-zA-Z]+|[{}^_\\]/g)) for (let i = m.index ?? 0; i < (m.index ?? 0) + m[0].length; i++) drop[i] = true;
  return Array.from({ length: s.length }, (_, i) => i).filter((i) => !drop[i]);
}

/**
 * 写していないかを見る。例の5文字の並びのうち、もとの文にもある割合と、いちばん長い同じ文の長さ（どちらも、数式は見える文字で数える）。
 * 辞書を渡すと、割合は例の中の辞書のことばを除いた所で数える（類題でも辞書のことばはそのまま残すので、短い例ほど割合が上がってしまうため）。
 */
export function copyScore(example: string, original: string, lex?: LexiconData): { shared: number; longest: number } {
  const na = normText(example);
  const inWord = new Array<boolean>(na.length).fill(false);
  if (lex) for (const h of termHits(example, lex)) for (let i = h.start; i < h.end; i++) inWord[i] = true;
  const shownA = shownIndexes(na);
  const a = shownA.map((i) => na[i]).join("");
  const word = shownA.map((i) => inWord[i]);
  const nb = normText(original);
  const b = shownIndexes(nb)
    .map((i) => nb[i])
    .join("");
  const grams = new Set<string>();
  for (let i = 0; i + 5 <= b.length; i++) grams.add(b.slice(i, i + 5));
  let total = 0;
  let hit = 0;
  for (let i = 0; i + 5 <= a.length; i++) {
    if (word.slice(i, i + 5).some(Boolean)) continue;
    total++;
    if (grams.has(a.slice(i, i + 5))) hit++;
  }
  // いちばん長い同じ文（動的計画法。文は数百字なので足りる）
  let longest = 0;
  let prev = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const row = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] === b[j - 1]) {
        row[j] = prev[j - 1] + 1;
        if (row[j] > longest) longest = row[j];
      }
    }
    prev = row;
  }
  return { shared: total === 0 ? 0 : hit / total, longest };
}
/** これを超えたら、写しに近い。 */
export const COPY_SHARED = 0.4;
export const COPY_LONGEST = 20;

/** ヒントに入れてよい、ありふれた数。 */
const COMMON_NUMBERS = new Set(["0", "1", "2", "3", "10", "90", "100", "180", "360"]);

function sentences(text: string): number {
  return text.split("。").filter((s) => s.trim() !== "").length;
}

const isExam = (source: string) => /^(共テ|セ)-/.test(source);

/**
 * 足す分を確かめる。errors は取り込まないもの、warnings は人が見るとよいもの。
 * 根拠：新しい書き方は資料の文（source.md）にあること。連想は、そのことばが出てくる例で、その解き方を使ったか、
 * 思い浮かびやすいが使わなかったものであること。
 */
export function checkAdditions(
  add: Additions,
  current: Current,
  questions: SourceQuestion[],
  opts: { forbidden?: string[]; problemTexts?: string[] } = {},
): CheckResult {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const err = (kind: IssueKind, index: number, where: string, what: string) => errors.push({ kind, index, where, what });
  const warn = (kind: IssueKind, index: number, where: string, what: string) => warnings.push({ kind, index, where, what });

  const lex = withAdditions(currentLexicon(current), add);
  const termById = new Map(lex.terms.map((t) => [t.id, t]));
  const methodById = new Map(lex.methods.map((m) => [m.id, m]));
  const currentTerms = new Map(current.terms.map((t) => [t.id, t]));
  const patternIds = new Set(current.patterns.map((p) => p.id));
  const termName = (id: string) => termById.get(id)?.label ?? id;
  const methodName = (id: string) => methodById.get(id)?.title ?? id;
  const evidence = questions.map((q) => withoutFigures(q.text));
  const one = (alias: string): LexiconData => ({
    methods: [],
    entries: [],
    examples: [],
    rules: [],
    terms: [{ id: "x", label: "", unit: "", aliases: [alias] }],
  });

  if (add.version !== PROMPT_VERSION) warn("all", -1, "全体", `指示の版が「${add.version}」です（いまは ${PROMPT_VERSION}）。`);
  if (add.unit !== current.unit) warn("all", -1, "全体", `単元が「${add.unit}」です（渡したのは「${current.unit}」）。`);

  // ことば（書き方の持ち主は、今の辞書から始めて、足す分を順に足していく）
  const owner = new Map<string, string>();
  for (const t of current.terms) for (const a of t.aliases) if (!owner.has(normText(a))) owner.set(normText(a), t.id);
  let addedAliases = 0;
  add.terms.forEach((t, i) => {
    const where = `ことば「${t.label ?? termName(t.id)}」`;
    const isNew = t.id.startsWith("new:");
    if (isNew) {
      if (!/^new:[a-z0-9-]+$/.test(t.id)) err("term", i, where, "仮の名前は、new: のあとに英小文字・数字・ハイフンで書きます。");
      if (!t.label) err("term", i, where, "ことばの名前（label）がありません。");
      if (!t.unit) err("term", i, where, "単元（unit）がありません。");
      if (add.terms.findIndex((x) => x.id === t.id) !== i) err("term", i, where, "同じ仮の名前が2つあります。");
    } else if (!currentTerms.has(t.id)) {
      err("term", i, where, `今の辞書にない id（${t.id}）です。`);
      return;
    }
    if (t.aliases.length === 0) err("term", i, where, "書き方（aliases）がありません。");
    for (const a of t.aliases) {
      const key = normText(a);
      if (key === "") {
        err("term", i, where, "空の書き方があります。");
        continue;
      }
      if (!isNew && currentTerms.get(t.id)!.aliases.some((b) => normText(b) === key)) {
        warn("term", i, where, `書き方「${a}」は、もうあります。`);
        continue;
      }
      if (!isNew) addedAliases++;
      const holder = owner.get(key);
      if (holder !== undefined && holder !== t.id) err("term", i, where, `書き方「${a}」は、ほかのことば「${termName(holder)}」にもあります。`);
      else owner.set(key, t.id);
      if (!evidence.some((text) => wordSpans(text, one(a)).length > 0)) {
        const partial = evidence.some((text) => findTerms(text, one(a)).length > 0);
        err(
          "term",
          i,
          where,
          partial ? `書き方「${a}」は、資料では数式の一部にしかなく、押せる所になりません。` : `書き方「${a}」が、資料の文に見つかりません。`,
        );
      }
      // 1文字の書き方は、ほかのことばの中にも見つかりやすい（「目」が「1枚目」にも）。ほかのことばで押せない所のうち、この書き方で押せる所を見せる
      if ([...key].length === 1) {
        const rest = lex.terms.map((x) => (x.id === t.id ? { ...x, aliases: x.aliases.filter((b) => normText(b) !== key) } : x));
        const solo: LexiconData = { ...lex, terms: [...rest, { id: "x", label: "", unit: "", aliases: [a] }] };
        const spots = new Set<string>();
        for (const text of evidence) for (const s of wordSpans(text, solo)) if (s.term === "x") spots.add(text.slice(Math.max(0, s.start - 2), s.end + 2).replace(/\s+/g, " "));
        if (spots.size > 0) {
          const shown = [...spots].slice(0, 4).map((x) => `「${x}」`).join("");
          warn("term", i, where, `書き方「${a}」は1文字なので、ほかのことばの中でも見つかります。この書き方で押せる所：${shown}${spots.size > 4 ? ` ほか${spots.size - 4}か所` : ""}`);
        }
      }
    }
  });

  // 解き方
  const hintChecks = (kind: IssueKind, i: number, where: string, title: string | undefined, detail: string | undefined) => {
    for (const [what, text] of [
      ["題", title],
      ["説明", detail],
    ] as const) {
      if (text === undefined) continue;
      for (const m of badMath(text)) err(kind, i, where, `${what}の数式「${m}」が表示できません。`);
      const bare = bareMath(text);
      if (bare.length > 0) err(kind, i, where, `${what}に、$ で囲んでいない数式（${bare.slice(0, 3).map((m) => `「${m}」`).join("")}）があります。`);
      // その問題の式・数を書いていないか
      for (const [s, e] of mathRanges(text)) {
        const m = normText(text.slice(s, e));
        if (m.length >= 4 && /\d/.test(m)) {
          const same = [...questions.map((q) => q.text), ...(opts.problemTexts ?? [])].some((q) => normText(q).includes(m));
          if (same) err(kind, i, where, `${what}の数式「${text.slice(s, e)}」が、資料か内蔵の問題の式と同じです。`);
        }
      }
      const numbers = [...normText(text).matchAll(/\d+(?:\.\d+)?/g)].map((x) => x[0]).filter((n) => !COMMON_NUMBERS.has(n));
      if (numbers.length > 0) warn(kind, i, where, `${what}に数（${[...new Set(numbers)].join("、")}）があります。ほかの問題でも通じる書き方か確かめてください。`);
    }
    if (title !== undefined) {
      const len = displayLength(title);
      if (len > 20) err(kind, i, where, `題が長すぎます（${len}字。20字まで）。`);
      else if (len > 15) warn(kind, i, where, `題が少し長めです（${len}字。15字くらいまで）。`);
      if (/→|⇒/.test(title)) err(kind, i, where, "題を「〜 → 〜」の説明の形にしないでください。");
    }
    if (detail !== undefined && sentences(detail) > 2) warn(kind, i, where, `説明が${sentences(detail)}文あります（1〜2文）。`);
  };
  add.methods.forEach((m, i) => {
    const where = `解き方「${m.title}」`;
    if (!m.id.startsWith("new:")) {
      err("method", i, where, "methods には新しい解き方だけを書きます（id は new: で始める）。");
      return;
    }
    if (!/^new:[a-z0-9-]+$/.test(m.id)) err("method", i, where, "仮の名前は、new: のあとに英小文字・数字・ハイフンで書きます。");
    if (add.methods.findIndex((x) => x.id === m.id) !== i) err("method", i, where, "同じ仮の名前が2つあります。");
    if (!m.unit) err("method", i, where, "単元（unit）がありません。");
    if (!m.title) err("method", i, where, "題（title）がありません。");
    if (!m.detail) err("method", i, where, "説明（detail）がありません。");
    if (m.patternId && !patternIds.has(m.patternId)) err("method", i, where, `ない型（${m.patternId}）です。`);
    hintChecks("method", i, where, m.title, m.detail);
    for (const c of current.methods) {
      if (normText(c.title) === normText(m.title)) err("method", i, where, `今の辞書に同じ題の解き方「${c.title}」（${c.unit}）があります。`);
      else if (similarity(c.title, m.title) >= 0.75) warn("method", i, where, `今の辞書の「${c.title}」（${c.unit}）と似ています。`);
    }
    for (const [j, o] of add.methods.entries()) {
      if (j < i && normText(o.title) === normText(m.title)) err("method", i, where, `足す分の中に、同じ題の解き方「${o.title}」があります。`);
    }
  });

  // 例のことばと解き方（取り込んだあと、アプリが数えるのと同じ見つけ方）
  const docs = add.examples.map((x) => ({
    terms: new Set([...findTerms(x.text, lex), ...(x.terms ?? [])]),
    methods: new Set(x.methods),
    tempting: new Set((x.tempting ?? []).map((t) => t.method)),
  }));
  const hasEntry = (term: string, method: string) => lex.entries.some((e) => e.term === term && e.method === method);

  // 連想
  // この単元の辞書にもうある連想（ほかの単元の辞書だけにある連想は、この単元の辞書にも入れる）
  const pairs = new Set(current.entries.filter((e) => (e.units ?? [current.unit]).includes(current.unit)).map((e) => `${e.term} ${e.method}`));
  add.entries.forEach((e, i) => {
    const where = `連想「${termName(e.term)} → ${methodName(e.method)}」`;
    if (!termById.has(e.term)) err("entry", i, where, `ないことば（${e.term}）です。`);
    if (!methodById.has(e.method)) err("entry", i, where, `ない解き方（${e.method}）です。`);
    const pair = `${e.term} ${e.method}`;
    if (pairs.has(pair)) {
      warn("entry", i, where, "この単元の辞書か、足す分の前のほうに、もうあります。");
      return;
    }
    pairs.add(pair);
    if (!docs.some((d) => d.terms.has(e.term) && (d.methods.has(e.method) || d.tempting.has(e.method)))) {
      err("entry", i, where, "根拠の例がありません（このことばが出てくる例で、この解き方を使ったものも、使わなかったものもない）。");
    }
    if (e.title !== undefined || e.detail !== undefined) hintChecks("entry", i, where, e.title, e.detail);
  });

  // 問題文の例
  const byLabel = new Map(questions.map((q) => [q.label, q]));
  const used = new Map<string, number>();
  add.examples.forEach((x, i) => {
    const where = `例（${x.source || i + 1}）`;
    const q = byLabel.get(x.source);
    if (!q) err("example", i, where, "出どころが、source.md の問いの見出しにありません。");
    used.set(x.source, (used.get(x.source) ?? 0) + 1);
    if (!x.text.trim()) err("example", i, where, "問題文がありません。");
    for (const m of badMath(x.text)) err("example", i, where, `数式「${m}」が表示できません。`);
    const bare = bareMath(x.text);
    if (bare.length > 0) err("example", i, where, `$ で囲んでいない数式（${bare.slice(0, 3).map((m) => `「${m}」`).join("")}）があります。`);
    if (x.methods.length === 0) err("example", i, where, "使った解き方がありません。");
    const d = docs[i];
    for (const m of x.methods) {
      if (!methodById.has(m)) err("example", i, where, `ない解き方（${m}）を使っています。`);
      else if (![...d.terms].some((t) => hasEntry(t, m))) {
        warn("example", i, where, `使った解き方「${methodName(m)}」が、この例のどのことばからも出ません。`);
      }
    }
    for (const t of x.tempting ?? []) {
      if (!methodById.has(t.method)) {
        err("example", i, where, `ない解き方（${t.method}）を、使わない解き方に書いています。`);
        continue;
      }
      if (x.methods.includes(t.method)) err("example", i, where, `「${methodName(t.method)}」が、使った解き方と使わない解き方の両方にあります。`);
      if (!t.why.trim()) warn("example", i, where, `使わない解き方「${methodName(t.method)}」に理由がありません。`);
      if (![...d.terms].some((term) => hasEntry(term, t.method))) {
        err("example", i, where, `使わない解き方「${methodName(t.method)}」が、この例のどのことばからの連想にもありません（辞書の決まりで消せるようになりません）。`);
      }
    }
    for (const t of x.terms ?? []) if (!termById.has(t)) err("example", i, where, `ないことば（${t}）を使っています。`);
    if (q && isExam(x.source)) {
      // 類題：辞書のことばの組は、もとの問いと同じ。ほかの辞書のことばを入れない
      const before = new Set(findTerms(q.text, lex));
      const after = new Set(findTerms(x.text, lex));
      const added = [...after].filter((t) => !before.has(t)).map(termName);
      const lost = [...before].filter((t) => !after.has(t)).map(termName);
      if (added.length > 0) err("example", i, where, `もとの問いにない辞書のことばが入っています（${added.join("、")}）。`);
      if (lost.length > 0) warn("example", i, where, `もとの問いにある辞書のことばがありません（${lost.join("、")}）。`);
      const c = copyScore(x.text, q.text, lex);
      if (c.shared > COPY_SHARED || c.longest >= COPY_LONGEST) {
        err("example", i, where, `もとの問いの文に近すぎます（同じ5文字の並び ${Math.round(c.shared * 100)}%、同じ文の長さ ${c.longest}字）。`);
      }
    }
  });
  for (const q of questions) {
    const n = used.get(q.label) ?? 0;
    if (n === 0) warn("example", -1, `問い ${q.label}`, "この問いの例がありません。");
    if (n > 1) warn("example", -1, `問い ${q.label}`, `この問いの例が${n}つあります（1つにする）。`);
  }

  // 出してはいけないことば
  const all = JSON.stringify(add);
  for (const w of opts.forbidden ?? []) if (w.trim() !== "" && all.includes(w.trim())) err("all", -1, "全体", `出してはいけないことば「${w.trim()}」が入っています。`);

  return {
    errors,
    warnings,
    counts: {
      newTerms: add.terms.filter((t) => t.id.startsWith("new:")).length,
      addedAliases,
      newMethods: add.methods.length,
      entries: add.entries.length,
      examples: add.examples.length,
      proposals: add.proposals.length,
      questions: questions.length,
      questionsWithExample: questions.filter((q) => used.has(q.label)).length,
    },
  };
}

// ---- 予測テスト ----

export interface PredictCase {
  /** 辞書の中の例の id（隠す例） */
  id: string;
  label: string;
  /** その問題の単元（この単元の辞書で出す） */
  unit: string;
  text: string;
  terms: string[];
  methods: string[];
  tempting: string[];
}

export interface CaseResult {
  label: string;
  /** 使う解き方のうち、出なかったもの・辞書の決まりで消せるとしたもの */
  missing: string[];
  popped: string[];
  /** 使わない解き方のうち、出たのに辞書の決まりで消せないもの */
  kept: string[];
  bubbles: number;
}

export interface PredictScore {
  cases: number;
  used: number;
  usedShown: number;
  usedLarge: number;
  usedPopped: number;
  tempting: number;
  temptingShown: number;
  temptingPopped: number;
  bubbles: number;
  large: number;
  largeUsed: number;
  results: CaseResult[];
}

/** 例の問題文を、着眼点のない問題にする（辞書のことばは、アプリと同じく自動で押せる所になる）。 */
function asProblem(text: string, terms: string[], unit: string): Problem {
  return {
    id: "__held_out__",
    title: "",
    unit,
    segments: [{ text }],
    fragments: terms.map((t, i) => ({ id: `f-${i + 1}`, priority: i + 1, term: t })),
    associations: [],
    combinations: [],
    skeleton: [],
    solution: [],
  };
}

/**
 * 予測テスト：例を1つずつ隠し、残りの例から数えた辞書で、その問題文のシャボン玉を出す。
 * 使う解き方が出るか・大きいか（一般的な大きさ）・辞書の決まりで消せるとしていないか、使わない解き方を決まりで消せるとしたかを数える。
 * ことばをすべて見つけたときで数える（決まりのきっかけのことばも、みな見つけてある）。
 */
export function predict(lex: LexiconData, cases: PredictCase[]): PredictScore {
  const s: PredictScore = {
    cases: cases.length,
    used: 0,
    usedShown: 0,
    usedLarge: 0,
    usedPopped: 0,
    tempting: 0,
    temptingShown: 0,
    temptingPopped: 0,
    bubbles: 0,
    large: 0,
    largeUsed: 0,
    results: [],
  };
  for (const c of cases) {
    const rest: LexiconData = { ...lex, examples: lex.examples.filter((x) => x.id !== c.id) };
    const plan = planProblem(asProblem(c.text, c.terms, c.unit), rest);
    const results = plan.flatMap((f) => f.results);
    const shown = (m: string): EntryResult[] => results.filter((r) => r.entry.method === m && r.outcome.kind === "shown");
    const appears = (m: string) => results.some((r) => r.entry.method === m);
    const isLarge = (m: string) => shown(m).some((r) => r.outcome.kind === "shown" && likelySize(r.outcome.likely) === "large");
    // 辞書の決まりで消せるのは、出したシャボン玉に、見つけた着眼点の決まりの消せる理由があるとき（ことばをすべて見つけているので、きっかけはみな見つけてある）
    const isPopped = (m: string) => {
      const rs = shown(m);
      return rs.length > 0 && rs.every((r) => r.outcome.kind === "shown" && r.outcome.ruled.length > 0);
    };
    const title = (m: string) => lex.methods.find((x) => x.id === m)?.title ?? m;
    const r: CaseResult = { label: c.label, missing: [], popped: [], kept: [], bubbles: 0 };
    for (const m of c.methods) {
      s.used++;
      if (!appears(m)) {
        r.missing.push(title(m));
        continue;
      }
      s.usedShown++;
      if (isLarge(m)) s.usedLarge++;
      if (isPopped(m)) {
        s.usedPopped++;
        r.popped.push(title(m));
      }
    }
    for (const m of c.tempting) {
      if (c.methods.includes(m)) continue;
      s.tempting++;
      if (!appears(m)) continue;
      s.temptingShown++;
      if (isPopped(m)) s.temptingPopped++;
      else r.kept.push(title(m));
    }
    // 決まりで消せるものを消したときに残るシャボン玉と、そのうち大きいもの
    const left = [...new Set(results.filter((x) => x.outcome.kind === "shown").map((x) => x.entry.method))].filter((m) => !isPopped(m));
    r.bubbles = left.length;
    s.bubbles += left.length;
    for (const m of left) {
      if (!isLarge(m)) continue;
      s.large++;
      if (c.methods.includes(m)) s.largeUsed++;
    }
    s.results.push(r);
  }
  return s;
}

/** 足す分の例から、予測テストのもとを作る（例の id は withAdditions と同じ）。 */
export function casesOfAdditions(add: Additions): PredictCase[] {
  return add.examples.map((x, i) => ({
    id: `add-${i + 1}`,
    label: x.source,
    unit: add.unit,
    text: x.text,
    terms: x.terms ?? [],
    methods: x.methods,
    tempting: (x.tempting ?? []).map((t) => t.method),
  }));
}

const pct = (k: number, n: number) => (n === 0 ? "—" : `${Math.round((100 * k) / n)}%`);

/** 予測テストの4つの割合と、大きいシャボン玉の当たり、1問あたりのシャボン玉の数。 */
export function scoreRows(s: PredictScore): [string, string][] {
  return [
    ["使う解き方が出た", pct(s.usedShown, s.used)],
    ["使う解き方が大きく出た", pct(s.usedLarge, s.used)],
    ["使う解き方を、辞書の決まりで消せるとした（低いほどよい）", pct(s.usedPopped, s.used)],
    ["使わない解き方を、辞書の決まりで消せるとした（高いほどよい）", pct(s.temptingPopped, s.tempting)],
    ["大きいシャボン玉のうち、使う解き方", pct(s.largeUsed, s.large)],
    ["1問あたりに残るシャボン玉（決まりで消せるものを消したとき）", s.cases === 0 ? "—" : (s.bubbles / s.cases).toFixed(1)],
  ];
}

// ---- 報告 ----

/** 確かめの結果を Markdown にする（資料の文は入れない）。 */
export function checkReport(name: string, add: Additions, result: CheckResult, score: PredictScore, lex?: LexiconData): string {
  const c = result.counts;
  const lines = [
    `# 確かめの結果：${name}`,
    "",
    `- 単元：${add.unit}　指示の版：${add.version || "（なし）"}`,
    `- 足した数：ことば ${c.newTerms}（新しい）・書き方 ${c.addedAliases}（今のことばに足した）、解き方 ${c.newMethods}、連想 ${c.entries}、例 ${c.examples}、提案 ${c.proposals}`,
    `- 例がある問い：${c.questionsWithExample} / ${c.questions}`,
    `- 通らないもの：${result.errors.length}　見るとよいもの：${result.warnings.length}`,
    "",
    "## 予測テスト",
    "",
    "| 見るもの | 割合 |",
    "| --- | --- |",
    ...scoreRows(score).map(([k, v]) => `| ${k} | ${v} |`),
    "",
  ];
  const bad = score.results.filter((r) => r.missing.length > 0 || r.popped.length > 0);
  if (bad.length > 0) {
    lines.push("成績の悪い問い（使う解き方が出ない・決まりで消せるとした）", "");
    for (const r of bad) {
      const parts = [
        r.missing.length > 0 ? `出ない：${r.missing.join("、")}` : "",
        r.popped.length > 0 ? `決まりで消せる：${r.popped.join("、")}` : "",
      ].filter((p) => p !== "");
      lines.push(`- ${r.label}：${parts.join("／")}`);
    }
    lines.push("");
  }
  const issues = (title: string, list: Issue[]) => {
    if (list.length === 0) return;
    lines.push(`## ${title}`, "");
    for (const x of list) lines.push(`- ${x.where}：${x.what}`);
    lines.push("");
  };
  issues("通らないもの（取り込まない）", result.errors);
  issues("見るとよいもの", result.warnings);
  if (add.proposals.length > 0) {
    lines.push("## 提案", "");
    for (const p of add.proposals) lines.push(`- ［${p.about}］${p.text}（${p.why}）`);
    lines.push("");
  }
  if (lex) lines.push(...contentsOf(add, lex));
  return lines.join("\n");
}

/** 足す分の中身を、人が読む形で並べる（ことば・解き方・連想・例）。名前は lex から引く。 */
function contentsOf(add: Additions, lex: LexiconData): string[] {
  const term = (id: string) => lex.terms.find((t) => t.id === id)?.label ?? id;
  const method = (id: string) => lex.methods.find((m) => m.id === id)?.title ?? id;
  const lines = ["## 中身", "", "### ことば", ""];
  for (const t of add.terms) lines.push(`- ${t.label ?? term(t.id)}${t.id.startsWith("new:") ? "" : "（今のことばに書き方を足す）"}：${t.aliases.join("、")}`);
  lines.push("", "### 解き方", "");
  for (const m of add.methods) lines.push(`- **${m.title}**：${m.detail}`);
  lines.push("", "### 連想（ことば → 解き方）", "");
  const byTerm = new Map<string, string[]>();
  for (const e of add.entries) byTerm.set(e.term, [...(byTerm.get(e.term) ?? []), e.title ?? method(e.method)]);
  for (const [t, titles] of byTerm) lines.push(`- ${term(t)} → ${titles.join("・")}`);
  lines.push("", "### 例", "");
  for (const x of add.examples) {
    lines.push(`#### ${x.source}`, "", x.text.replace(/\n/g, "  \n"), "", `- 使う：${x.methods.map(method).join("・") || "—"}`);
    for (const t of x.tempting ?? []) lines.push(`- 使わない：${method(t.method)}（${t.why}）`);
    if (x.terms && x.terms.length > 0) lines.push(`- 数式の中のことば：${x.terms.map(term).join("・")}`);
    if (x.answer) lines.push(`- 答え：${x.answer}`);
    lines.push("");
  }
  return lines;
}

// ---- 今の辞書とのくらべ ----

/** くらべる相手（AIごとの結果）。lex は current.json に足す分を足した辞書。 */
export interface Rival {
  name: string;
  add: Additions;
  lex: LexiconData;
  check: CheckResult;
  score: PredictScore;
}

/** 起こりやすさの印（◎ 大きい、○ ふつう、△ 小さい）。 */
function mark(p: number): string {
  return p >= LARGE ? "◎" : p <= SMALL ? "△" : "○";
}
const LARGE = 0.5;
const SMALL = 0.2;

/** ことば term の連想を、起こりやすい順に「題◎・題△」の形で並べる。 */
function entryLine(lex: LexiconData, terms: string[]): string {
  const docs = lex.examples.map((x) => ({ terms: new Set([...findTerms(x.text ?? "", lex), ...(x.terms ?? [])]), methods: new Set(x.methods) }));
  const rows: { title: string; p: number }[] = [];
  for (const term of terms) {
    const mine = docs.filter((d) => d.terms.has(term));
    for (const e of lex.entries.filter((x) => x.term === term)) {
      const k = mine.filter((d) => d.methods.has(e.method)).length;
      const p = (k + 2 * 0.3) / (mine.length + 2);
      const title = e.title ?? lex.methods.find((m) => m.id === e.method)?.title ?? e.method;
      rows.push({ title, p });
    }
  }
  rows.sort((a, b) => b.p - a.p);
  return rows.map((r) => `${r.title}${mark(r.p)}`).join("・") || "（連想なし）";
}

/** 辞書の決まりの候補：ことばAの解き方Mを、ことばBがあると使わない組（例が3問以上あり、そこで15%以下）。決まりにするかは人が確かめる。 */
function popRules(lex: LexiconData, terms: Set<string>): string[] {
  const docs = lex.examples.map((x) => ({ terms: new Set([...findTerms(x.text ?? "", lex), ...(x.terms ?? [])]), methods: new Set(x.methods) }));
  const label = (id: string) => lex.terms.find((t) => t.id === id)?.label ?? id;
  const rules: { text: string; n: number }[] = [];
  for (const e of lex.entries) {
    if (!terms.has(e.term)) continue;
    const mine = docs.filter((d) => d.terms.has(e.term));
    const base = (mine.filter((d) => d.methods.has(e.method)).length + 2 * 0.3) / (mine.length + 2);
    const others = new Set(mine.flatMap((d) => [...d.terms]).filter((t) => t !== e.term));
    for (const b of others) {
      const both = mine.filter((d) => d.terms.has(b));
      const k = both.filter((d) => d.methods.has(e.method)).length;
      const p = (k + 2 * base) / (both.length + 2);
      if (both.length >= 3 && p <= 0.15) {
        const title = e.title ?? lex.methods.find((m) => m.id === e.method)?.title ?? e.method;
        rules.push({ text: `「${label(e.term)}」の「${title}」は、「${label(b)}」があれば使わない候補（${both.length}問のうち${k}問で使う）`, n: both.length });
      }
    }
  }
  return rules.sort((a, b) => b.n - a.n).map((r) => r.text);
}

interface QuestionBubbles {
  words: string;
  kept: string;
  popped: string;
  /** 数（押せることば・残る玉・そのうち大きい玉・決まりで消せる玉、✓ の解き方の数と、そのうち大きく残る・決まりで消せる・出ない数） */
  n: { words: number; kept: number; large: number; largeUsed: number; popped: number; used: number; usedLarge: number; usedPopped: number; usedMissing: number };
}

const SIZE_MARK = { large: "◎", medium: "○", small: "△" } as const;
const SIZE_RANK = { large: 0, medium: 1, small: 2 } as const;
const cellText = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");

/**
 * 問題文で辞書のことばをすべて見つけたときの、押せることば・残るシャボン玉（大きい順）・
 * 辞書の決まりで消せるシャボン玉。used の解き方に ✓ を付ける。
 */
function bubblesOf(lex: LexiconData, text: string, used: Set<string>, unit: string): QuestionBubbles {
  const plan = planProblem(asProblem(text, [], unit), lex);
  const word = new Map(plan.map((f) => [f.fragmentId, f.term.label]));
  const kept: { s: string; rank: number; method: string }[] = [];
  const popped: { s: string; method: string }[] = [];
  const appears = new Set<string>();
  for (const f of plan) {
    for (const r of f.results) {
      appears.add(r.entry.method);
      if (r.outcome.kind !== "shown") continue;
      const tick = used.has(r.entry.method) ? "✓" : "";
      if (r.outcome.ruled.length > 0) {
        popped.push({ s: `${r.title}${tick}（${r.outcome.ruled.map((x) => `「${word.get(x.fragmentId) ?? ""}」`).join("")}で）`, method: r.entry.method });
      } else {
        const size = likelySize(r.outcome.likely);
        kept.push({ s: `${r.title}${SIZE_MARK[size]}${tick}`, rank: SIZE_RANK[size], method: r.entry.method });
      }
    }
  }
  kept.sort((a, b) => a.rank - b.rank);
  const keptMethods = new Set(kept.map((k) => k.method));
  const largeMethods = new Set(kept.filter((k) => k.rank === 0).map((k) => k.method));
  const words = [...new Set(plan.map((f) => f.term.label))];
  return {
    words: words.join("・") || "—",
    kept: kept.map((k) => k.s).join("・") || "—",
    popped: popped.map((p) => p.s).join("・") || "—",
    n: {
      words: words.length,
      kept: kept.length,
      large: kept.filter((k) => k.rank === 0).length,
      largeUsed: kept.filter((k) => k.rank === 0 && used.has(k.method)).length,
      popped: popped.length,
      used: used.size,
      usedLarge: [...used].filter((m) => largeMethods.has(m)).length,
      usedPopped: [...used].filter((m) => !keptMethods.has(m) && popped.some((p) => p.method === m)).length,
      usedMissing: [...used].filter((m) => !appears.has(m)).length,
    },
  };
}

/**
 * 今の辞書と、AIごとの結果をくらべる Markdown（資料の文は入れない）。
 * ことばの対応は、資料の問いの文で、同じ所を押せる所にしたかどうかで決める。
 */
export function compareReport(unit: string, questions: SourceQuestion[], now: LexiconData, nowScore: PredictScore, rivals: Rival[]): string {
  const unitTerms = now.terms.filter((t) => t.unit === unit);
  const unitTermIds = new Set(unitTerms.map((t) => t.id));
  const label = (lex: LexiconData, id: string) => lex.terms.find((t) => t.id === id)?.label ?? id;
  const spans = (lex: LexiconData) => questions.map((q) => wordSpans(withoutFigures(q.text), lex));
  const nowSpans = spans(now);
  const rivalSpans = rivals.map((r) => spans(r.lex));
  const own = (r: Rival, id: string) => id.startsWith("new:") || r.add.terms.some((t) => t.id === id);
  const overlap = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end;
  const questionsOf = (sp: ReturnType<typeof spans>, ids: Set<string>) => sp.filter((s) => s.some((w) => ids.has(w.term))).length;

  const lines: string[] = [`# 今の辞書とのくらべ：${unit}`, "", `資料の問い：${questions.length}`, ""];

  // まとめ
  const nowEntries = now.entries.filter((e) => unitTermIds.has(e.term));
  const nowExamples = now.examples.filter((x) => findTerms(x.text ?? "", now).some((t) => unitTermIds.has(t)) || (x.terms ?? []).some((t) => unitTermIds.has(t)));
  const nowFound = unitTerms.filter((t) => questionsOf(nowSpans, new Set([t.id])) > 0).length;
  const head = ["見るもの", "今の辞書", ...rivals.map((r) => r.name)];
  const row = (k: string, nowV: string, f: (r: Rival, i: number) => string) => `| ${k} | ${nowV} | ${rivals.map(f).join(" | ")} |`;
  lines.push(
    "## まとめ",
    "",
    `| ${head.join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    row("ことば（新しい）", `${unitTerms.length}`, (r) => `${r.check.counts.newTerms}（書き方を足した ${r.check.counts.addedAliases}）`),
    row("そのうち資料に出てくる", `${nowFound}`, (r, i) => {
      const ids = new Set(r.lex.terms.filter((t) => t.id.startsWith("new:")).map((t) => t.id));
      return `${[...ids].filter((id) => questionsOf(rivalSpans[i], new Set([id])) > 0).length}`;
    }),
    row("解き方（新しい）", `${now.methods.filter((m) => m.unit === unit).length}`, (r) => `${r.check.counts.newMethods}`),
    row("連想", `${nowEntries.length}`, (r) => `${r.check.counts.entries}`),
    row("問題文の例", `${nowExamples.length}`, (r) => `${r.check.counts.examples}`),
    row("提案", "—", (r) => `${r.check.counts.proposals}`),
    row("通らないもの", "—", (r) => `${r.check.errors.length}`),
    ...scoreRows(nowScore).map(([k], j) => row(`予測：${k}`, scoreRows(nowScore)[j][1], (r) => scoreRows(r.score)[j][1])),
    "",
    "今の辞書の予測テストは、今の辞書の例（この単元のことばが出てくるもの）で数えた。使わない解き方は記録がないので数えない。",
    "",
  );

  // ことばの対応
  lines.push(
    "## ことばの対応",
    "",
    "資料の問いの文で、同じ所を押せる所にしたことばを並べた。（　）の数は、そのことばが出てくる資料の問いの数。＊は、今の辞書のほかの単元のことばに書き方を足したもの。",
    "",
    `| 今の辞書 | ${rivals.map((r) => r.name).join(" | ")} |`,
    `| --- | ${rivals.map(() => "---").join(" | ")} |`,
  );
  const matched = rivals.map(() => new Set<string>());
  const cell = (r: Rival, i: number, ids: Set<string>) => {
    const out = [...ids].map((id) => `${label(r.lex, id)}${own(r, id) && !id.startsWith("new:") ? "＊" : ""}（${questionsOf(rivalSpans[i], new Set([id]))}）`);
    return out.join("・") || "—";
  };
  const termRows = unitTerms
    .map((t) => ({ t, n: questionsOf(nowSpans, new Set([t.id])) }))
    .sort((a, b) => b.n - a.n);
  for (const { t, n } of termRows) {
    const cells = rivals.map((r, i) => {
      const ids = new Set<string>();
      questions.forEach((_, q) => {
        for (const a of nowSpans[q].filter((w) => w.term === t.id)) {
          for (const b of rivalSpans[i][q]) if (overlap(a, b) && own(r, b.term)) ids.add(b.term);
        }
      });
      for (const id of ids) matched[i].add(id);
      return cell(r, i, ids);
    });
    lines.push(`| ${t.label}（${n}） | ${cells.join(" | ")} |`);
  }
  // 今の辞書にないことば（AIどうしで、同じ所のものを1行にまとめる）
  const rest = rivals.flatMap((r, i) =>
    r.lex.terms.filter((t) => own(r, t.id) && !matched[i].has(t.id)).map((t) => ({ i, id: t.id })),
  );
  const parent = rest.map((_, k) => k);
  const find = (k: number): number => (parent[k] === k ? k : (parent[k] = find(parent[k])));
  for (let a = 0; a < rest.length; a++) {
    for (let b = a + 1; b < rest.length; b++) {
      const touch = questions.some((_, q) =>
        rivalSpans[rest[a].i][q].some((x) => x.term === rest[a].id && rivalSpans[rest[b].i][q].some((y) => y.term === rest[b].id && overlap(x, y))),
      );
      if (touch) parent[find(a)] = find(b);
    }
  }
  const groups = new Map<number, typeof rest>();
  rest.forEach((x, k) => groups.set(find(k), [...(groups.get(find(k)) ?? []), x]));
  for (const g of groups.values()) {
    const cells = rivals.map((r, i) => cell(r, i, new Set(g.filter((x) => x.i === i).map((x) => x.id))));
    lines.push(`| （今の辞書にない） | ${cells.join(" | ")} |`);
  }
  lines.push("");

  // ことばごとの連想
  lines.push("## ことばごとの連想", "", "◎ 大きい（起こりやすさ50%以上）、○ ふつう、△ 小さい（20%以下）。それぞれの辞書の例から数えた。", "");
  for (const { t } of termRows) {
    lines.push(`### ${t.label}`, "", `- 今の辞書：${entryLine(now, [t.id])}`);
    rivals.forEach((r, i) => {
      const ids = new Set<string>();
      questions.forEach((_, q) => {
        for (const a of nowSpans[q].filter((w) => w.term === t.id)) for (const b of rivalSpans[i][q]) if (overlap(a, b) && own(r, b.term)) ids.add(b.term);
      });
      const names = [...ids].map((id) => label(r.lex, id)).join("・");
      lines.push(`- ${r.name}${names ? `（${names}）` : ""}：${ids.size > 0 ? entryLine(r.lex, [...ids]) : "—"}`);
    });
    lines.push("");
  }
  for (const g of groups.values()) {
    const names = g.map((x) => label(rivals[x.i].lex, x.id));
    lines.push(`### （今の辞書にない）${[...new Set(names)].join("・")}`, "");
    rivals.forEach((r, i) => {
      const ids = g.filter((x) => x.i === i).map((x) => x.id);
      if (ids.length > 0) lines.push(`- ${r.name}（${ids.map((id) => label(r.lex, id)).join("・")}）：${entryLine(r.lex, ids)}`);
    });
    lines.push("");
  }

  // 資料の問いでの出方
  lines.push(
    "## 資料の問いでの出方",
    "",
    "資料の問いの文で、辞書のことばをすべて見つけたときのシャボン玉。◎ 大きい、○ ふつう、△ 小さい。✓ は、そのAIがその問いの例で使うとした解き方。AIの辞書は、その問いから作った例を除いて数えた（ほかの問いの例だけで決まる出方）。",
    "",
  );
  const nowRows = questions.map((q) => bubblesOf(now, withoutFigures(q.text), new Set(), unit));
  const rivalRows = rivals.map((r) =>
    questions.map((q) => {
      const held: LexiconData = { ...r.lex, examples: r.lex.examples.filter((x) => x.source !== q.label) };
      const used = new Set(r.add.examples.filter((x) => x.source === q.label).flatMap((x) => x.methods));
      return bubblesOf(held, withoutFigures(q.text), used, unit);
    }),
  );
  // どの辞書も同じ資料の問いで数えるので、AIどうし・今の辞書とくらべられる
  const total = (rows: QuestionBubbles[], f: (n: QuestionBubbles["n"]) => number) => rows.reduce((a, x) => a + f(x.n), 0);
  const avg = (rows: QuestionBubbles[], f: (n: QuestionBubbles["n"]) => number) => (total(rows, f) / Math.max(1, rows.length)).toFixed(1);
  const share = (rows: QuestionBubbles[], f: (n: QuestionBubbles["n"]) => number) => pct(total(rows, f), total(rows, (n) => n.used));
  lines.push(
    "1問あたりの数（資料の問いで数えたので、辞書どうしでくらべられる）。大きさは一般的な大きさで、残る玉は、決まりで消せるものを消したとき。✓ の割合は、そのAIが使うとした解き方のうち、大きく残る・決まりで消せる・出ないもの。最後の列は、大きい玉のうち ✓ のもの。",
    "",
    "| 辞書 | 押せることば | 残る玉 | うち大きい玉 | 決まりで消せる | ✓が大きく残る | ✓が決まりで消せる | ✓が出ない | 大きい玉のうち✓ |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...[["今の辞書", nowRows] as const, ...rivals.map((r, i) => [r.name, rivalRows[i]] as const)].map(([name, rows]) => {
      const ticks =
        name === "今の辞書"
          ? ["—", "—", "—", "—"]
          : [share(rows, (n) => n.usedLarge), share(rows, (n) => n.usedPopped), share(rows, (n) => n.usedMissing), pct(total(rows, (n) => n.largeUsed), total(rows, (n) => n.large))];
      return `| ${name} | ${avg(rows, (n) => n.words)} | ${avg(rows, (n) => n.kept)} | ${avg(rows, (n) => n.large)} | ${avg(rows, (n) => n.popped)} | ${ticks.join(" | ")} |`;
    }),
    "",
  );
  questions.forEach((q, k) => {
    lines.push(`### ${q.label}`, "", "| 辞書 | 押せることば | 残るシャボン玉 | 決まりで消せる |", "| --- | --- | --- | --- |");
    const put = (name: string, x: QuestionBubbles) => lines.push(`| ${[name, x.words, x.kept, x.popped].map(cellText).join(" | ")} |`);
    put("今の辞書", nowRows[k]);
    rivals.forEach((r, i) => put(r.name, rivalRows[i][k]));
    lines.push("");
  });

  // 辞書の決まりの候補
  lines.push("## 辞書の決まりの候補（例から言えるもの。決まりにするかは人が確かめる）", "");
  const nowRules = popRules(now, unitTermIds);
  lines.push(`### 今の辞書（${nowRules.length}）`, "", ...nowRules.map((x) => `- ${x}`), "");
  rivals.forEach((r) => {
    const rules = popRules(r.lex, new Set(r.lex.terms.filter((t) => own(r, t.id) || unitTermIds.has(t.id)).map((t) => t.id)));
    lines.push(`### ${r.name}（${rules.length}）`, "", ...rules.map((x) => `- ${x}`), "");
  });

  // 解き方
  lines.push("## 解き方", "", `### 今の辞書（${unit}）`, "");
  for (const m of now.methods.filter((x) => x.unit === unit)) lines.push(`- ${m.title}：${m.detail}`);
  lines.push("");
  for (const r of rivals) {
    lines.push(`### ${r.name}`, "");
    for (const m of r.add.methods) lines.push(`- ${m.title}：${m.detail}${m.patternId ? `［型：${m.patternId}］` : ""}`);
    lines.push("");
  }

  // 提案・通らないもの
  for (const r of rivals) {
    lines.push(`## ${r.name}の提案と、通らないもの`, "");
    for (const p of r.add.proposals) lines.push(`- 提案［${p.about}］${p.text}（${p.why}）`);
    for (const e of r.check.errors) lines.push(`- 通らない：${e.where}：${e.what}`);
    lines.push("");
  }
  return lines.join("\n");
}

/** 今の辞書の、この単元の例から予測テストのもとを作る（使わない解き方は記録がない）。 */
export function casesOfLexicon(lex: LexiconData, unit: string): PredictCase[] {
  const ids = new Set(lex.terms.filter((t) => t.unit === unit).map((t) => t.id));
  return lex.examples
    .filter((x) => x.text !== undefined)
    .filter((x) => findTerms(x.text!, lex).some((t) => ids.has(t)) || (x.terms ?? []).some((t) => ids.has(t)))
    .map((x) => ({ id: x.id, label: x.id, unit: exampleUnit(x) ?? unit, text: x.text!, terms: x.terms ?? [], methods: x.methods, tempting: [] }));
}

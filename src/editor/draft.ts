import katex from "katex";
import { prepare } from "../graph/spec";
import { suggestTerm } from "../lexicon";
import { MAX_ASSOCIATIONS, sourcesOf, validateProblem } from "../thoughts";
import { mathRanges } from "../words";
import type {
  Association,
  BubbleSize,
  Combination,
  GraphSpec,
  LexSetting,
  Problem,
  SkeletonStep,
  SolutionStep,
} from "../types";

/** 問題文の中の着眼点の位置（文字数で数えた始まりと終わり）。 */
export interface Mark {
  id: string;
  start: number;
  end: number;
  /** 連想辞書のことば（あれば辞書の連想が自動で出る） */
  term?: string;
}

/**
 * 問題を作る画面で編集する形。問題文を1本の文字列で持ち、着眼点は位置で持つ。
 * marks の並び順が「見る順番」。保存するときは toProblem で Problem に直す。
 */
export interface Draft {
  id: string;
  title: string;
  unit: string;
  /** ほかに使う単元（その単元の辞書の連想も出る） */
  extraUnits: string[];
  text: string;
  marks: Mark[];
  associations: Association[];
  combinations: Combination[];
  skeleton: SkeletonStep[];
  solution: SolutionStep[];
  /** 辞書から出る連想の、この問題での設定（大きさ・消せる理由・残す理由） */
  lexSettings: LexSetting[];
}

/** ほかに使う単元（主な単元と同じもの・空のものは除く）。 */
const extraOf = (d: Draft) => [...new Set(d.extraUnits ?? [])].filter((u) => u.trim() !== "" && u !== d.unit);

export function emptyDraft(id: string): Draft {
  return {
    id,
    title: "",
    unit: "",
    extraUnits: [],
    text: "",
    marks: [],
    associations: [],
    combinations: [],
    skeleton: [],
    solution: [],
    lexSettings: [],
  };
}

/**
 * 消せる理由・残す理由は書かなくてよい。書きかけてきっかけのことばを選んでいない消せる理由（空の行）や、
 * 空の残す理由は、問題データに入れない（正しい連想を足したときに、理由を書かされないように）。
 */
function withWrittenReasons(a: Association): Association {
  const chosen = a.rejectedBy?.filter((r) => r.fragmentId !== "") ?? [];
  const keep = a.keepReason?.trim() ? a.keepReason : undefined;
  if (chosen.length === (a.rejectedBy?.length ?? 0) && keep === a.keepReason) return a;
  const { rejectedBy: _, keepReason: __, ...rest } = a;
  return { ...rest, ...(chosen.length > 0 ? { rejectedBy: chosen } : {}), ...(keep ? { keepReason: keep } : {}) };
}

/** 辞書の連想の設定から、空の残す理由を除く（書きかけの欄を開いたままにするため、下書きでは空も持つ）。 */
function withWrittenKeep(s: LexSetting): LexSetting[] {
  if (s.keepReason === undefined || s.keepReason.trim() !== "") return [s];
  const { keepReason: _, ...rest } = s;
  return rest.size || rest.rejectedBy?.length ? [rest] : [];
}

export function toProblem(d: Draft): Problem {
  const segments: Problem["segments"] = [];
  let at = 0;
  for (const m of [...d.marks].sort((a, b) => a.start - b.start)) {
    if (m.start > at) segments.push({ text: d.text.slice(at, m.start) });
    segments.push({ text: d.text.slice(m.start, m.end), fragmentId: m.id });
    at = m.end;
  }
  if (at < d.text.length) segments.push({ text: d.text.slice(at) });
  return {
    id: d.id,
    title: d.title,
    unit: d.unit,
    ...(extraOf(d).length > 0 ? { extraUnits: extraOf(d) } : {}),
    segments,
    fragments: d.marks.map((m, i) => ({ id: m.id, priority: i + 1, ...(m.term ? { term: m.term } : {}) })),
    associations: d.associations.map(withWrittenReasons),
    combinations: d.combinations,
    skeleton: d.skeleton,
    solution: d.solution,
    ...(() => {
      const lexSettings = d.lexSettings.flatMap(withWrittenKeep);
      return lexSettings.length > 0 ? { lexSettings } : {};
    })(),
  };
}

export function fromProblem(p: Problem): Draft {
  const positions = new Map<string, Mark>();
  let at = 0;
  for (const s of p.segments) {
    if (s.fragmentId) {
      const term = p.fragments.find((f) => f.id === s.fragmentId)?.term;
      positions.set(s.fragmentId, {
        id: s.fragmentId,
        start: at,
        end: at + s.text.length,
        ...(term ? { term } : {}),
      });
    }
    at += s.text.length;
  }
  const ordered = [...p.fragments].sort((a, b) => a.priority - b.priority).map((f) => f.id);
  const marks = [
    ...ordered.flatMap((id) => positions.get(id) ?? []),
    ...[...positions.values()].filter((m) => !ordered.includes(m.id)),
  ];
  return {
    id: p.id,
    title: p.title,
    unit: p.unit,
    extraUnits: p.extraUnits ?? [],
    text: p.segments.map((s) => s.text).join(""),
    marks,
    associations: p.associations,
    combinations: p.combinations,
    skeleton: p.skeleton,
    solution: p.solution,
    lexSettings: p.lexSettings ?? [],
  };
}

/** まだ使っていない id を作る（f1, f2, … など）。 */
export function nextId(prefix: string, existing: string[]): string {
  for (let n = 1; ; n++) {
    if (!existing.includes(`${prefix}${n}`)) return `${prefix}${n}`;
  }
}

/** 選んだ範囲を整える。前後の空白を除き、数式の途中で切れていたら数式全体に広げる。 */
export function snapSelection(
  text: string,
  start: number,
  end: number,
): { start: number; end: number } | null {
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  if (start >= end) return null;
  for (const [a, b] of mathRanges(text)) {
    if (start > a && start < b) start = a;
    if (end > a && end < b) end = b;
  }
  return { start, end };
}

export function addMark(d: Draft, start: number, end: number): { draft: Draft } | { error: string } {
  const range = snapSelection(d.text, start, end);
  if (!range) return { error: "問題文の中で、着眼点にしたい部分を選んでからボタンを押してください。" };
  if (d.marks.some((m) => range.start < m.end && m.start < range.end)) {
    return { error: "すでにある着眼点と重なっています。重ならない部分を選んでください。" };
  }
  const id = nextId("f", d.marks.map((m) => m.id));
  // 選んだ文字が辞書のことばにあたれば、ひも付けておく（あとで変えられる）
  const term = suggestTerm(d.text.slice(range.start, range.end));
  return { draft: { ...d, marks: [...d.marks, { id, ...range, ...(term ? { term } : {}) }] } };
}

/** 考え（連想・組み合わせ）を消し、それを参照している所からも外す。 */
export function removeThought(d: Draft, id: string): Draft {
  return {
    ...d,
    associations: d.associations.filter((a) => a.id !== id),
    combinations: d.combinations
      .filter((c) => c.id !== id)
      .map((c) => ({ ...c, from: c.from.map((f) => (f === id ? "" : f)) as [string, string] })),
    skeleton: d.skeleton.map((k) => ({ ...k, thoughts: k.thoughts.filter((t) => t !== id) })),
    solution: d.solution.map((s) => ({
      ...s,
      fromThoughts: s.fromThoughts.filter((t) => t !== id),
    })),
  };
}

/** 着眼点を消す。その着眼点の連想も一緒に消す。 */
export function removeMark(d: Draft, id: string): Draft {
  let next: Draft = {
    ...d,
    marks: d.marks.filter((m) => m.id !== id),
    // この着眼点をきっかけにした、消せる理由も外す
    associations: d.associations.map((a) =>
      a.rejectedBy?.some((r) => r.fragmentId === id)
        ? { ...a, rejectedBy: a.rejectedBy.filter((r) => r.fragmentId !== id) }
        : a,
    ),
    solution: d.solution.map((s) => ({
      ...s,
      fromFragments: s.fromFragments.filter((f) => f !== id),
    })),
    // 辞書の連想の、この着眼点をきっかけにした消せる理由も外す（辞書のことばの所は w:ことばのid で書くので残る）
    lexSettings: d.lexSettings.flatMap((s) => {
      if (!s.rejectedBy?.some((r) => r.fragmentId === id)) return [s];
      const rest = s.rejectedBy.filter((r) => r.fragmentId !== id);
      if (rest.length > 0) return [{ ...s, rejectedBy: rest }];
      const { rejectedBy: _, ...other } = s;
      return other.size || other.keepReason !== undefined ? [other] : [];
    }),
  };
  for (const a of d.associations.filter((x) => x.fragmentId === id)) {
    next = removeThought(next, a.id);
  }
  return next;
}

/** 辞書の連想の設定を1つ書きかえる（大きさも理由もなくなった設定は消す）。 */
function withSetting(d: Draft, entry: string, fn: (s: LexSetting) => LexSetting): Draft {
  const at = d.lexSettings.findIndex((s) => s.entry === entry);
  const next = fn(at >= 0 ? d.lexSettings[at] : { entry });
  const clean: LexSetting = {
    entry,
    ...(next.size ? { size: next.size } : {}),
    ...(next.rejectedBy?.length ? { rejectedBy: next.rejectedBy } : {}),
    // 残す理由は、書きかけ（空）でも欄を開いておくために持つ
    ...(next.keepReason !== undefined ? { keepReason: next.keepReason } : {}),
  };
  const empty = !clean.size && !clean.rejectedBy && clean.keepReason === undefined;
  if (at < 0) return empty ? d : { ...d, lexSettings: [...d.lexSettings, clean] };
  return {
    ...d,
    lexSettings: empty ? d.lexSettings.filter((_, i) => i !== at) : d.lexSettings.map((s, i) => (i === at ? clean : s)),
  };
}

/** 辞書の連想の大きさを、この問題で決める（undefined なら、ことばからの一般的な大きさにもどす）。 */
export function setLexSize(d: Draft, entry: string, size: BubbleSize | undefined): Draft {
  return withSetting(d, entry, (s) => ({ ...s, size }));
}

/** 辞書の連想に、消せる理由を書く（fragmentId は、きっかけのことば。settingFragmentId で作った書き方）。 */
export function addLexRejection(d: Draft, entry: string, fragmentId: string, reason: string): Draft {
  return withSetting(d, entry, (s) => ({
    ...s,
    rejectedBy: [...(s.rejectedBy ?? []).filter((r) => r.fragmentId !== fragmentId), { fragmentId, reason }],
  }));
}

/** 消せる理由を書きかえる。 */
export function editLexReason(d: Draft, entry: string, fragmentId: string, reason: string): Draft {
  return withSetting(d, entry, (s) => ({
    ...s,
    rejectedBy: (s.rejectedBy ?? []).map((r) => (r.fragmentId === fragmentId ? { ...r, reason } : r)),
  }));
}

/** 消せる理由を外す。 */
export function removeLexRejection(d: Draft, entry: string, fragmentId: string): Draft {
  return withSetting(d, entry, (s) => ({ ...s, rejectedBy: (s.rejectedBy ?? []).filter((r) => r.fragmentId !== fragmentId) }));
}

/** 辞書の連想に、残す理由を書く（undefined なら外す。空の文字は、書きかけとして欄を開いておく）。 */
export function setLexKeepReason(d: Draft, entry: string, keepReason: string | undefined): Draft {
  return withSetting(d, entry, (s) => ({ ...s, keepReason }));
}

/**
 * 問題文を書きかえたときに、着眼点の位置を合わせ直す。
 * 着眼点の中を直したときは伸び縮みし、着眼点をまるごと消したときだけ着眼点も消える。
 */
export function editText(d: Draft, text: string): Draft {
  const old = d.text;
  let prefix = 0;
  while (prefix < old.length && prefix < text.length && old[prefix] === text[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < old.length - prefix &&
    suffix < text.length - prefix &&
    old[old.length - 1 - suffix] === text[text.length - 1 - suffix]
  ) {
    suffix++;
  }
  const a = prefix;
  const b = old.length - suffix;
  const inserted = text.length - suffix - prefix;
  const delta = text.length - old.length;

  let next: Draft = { ...d, text };
  const removed: string[] = [];
  const marks: Mark[] = [];
  for (const m of d.marks) {
    let { start, end } = m;
    if (end <= a) {
      // 変更より前。そのまま
    } else if (start >= b) {
      start += delta;
      end += delta;
    } else if (a >= start && b <= end) {
      end += delta;
    } else if (a <= start && b >= end) {
      start = end = 0;
    } else if (a < start) {
      start = a + inserted;
      end += delta;
    } else {
      end = a;
    }
    if (end > start) marks.push({ ...m, start, end });
    else removed.push(m.id);
  }
  next.marks = marks;
  for (const id of removed) next = removeMark(next, id);
  return next;
}

/**
 * カードに出したときの、おおよその長さ（字数）。数式は LaTeX の書き方より短く見えるので、少なめに数える。
 * 思考ボードには単語や短い文を出したいので、長すぎないかの目安に使う。
 */
export function displayLength(text: string): number {
  let length = 0;
  let at = 0;
  for (const [a, b] of mathRanges(text)) {
    length += text.slice(at, a).trim().length + Math.min(8, Math.ceil((b - a - 2) / 2));
    at = b;
  }
  return length + text.slice(at).trim().length;
}

/** 思考ボードに出すことばの長さの目安。これを超えると「長めです」と知らせる（直さなくても試せる）。 */
export const TITLE_GUIDE = 20;

/** 一覧や注意書きに出す短い名前（数式の記号は外す）。 */
export function label(text: string, max = 18): string {
  const plain = text.replace(/\$/g, "").trim();
  if (plain === "") return "（未入力）";
  return plain.length > max ? `${plain.slice(0, max)}…` : plain;
}

export type Section = "basic" | "text" | "marks" | "combos" | "skeleton" | "solution";

export interface Issue {
  section: Section;
  message: string;
  /** true なら、直すまで試せない */
  blocking: boolean;
}

function mathProblem(text: string): string | null {
  if ((text.match(/\$/g) ?? []).length % 2 !== 0) return "$ が閉じていません";
  const parts = text.split("$");
  for (let i = 1; i < parts.length; i += 2) {
    try {
      katex.renderToString(parts[i], { throwOnError: true });
    } catch {
      return `数式「${parts[i]}」が正しく書けていません`;
    }
  }
  return null;
}

/** いまの下書きで直す必要があること。空なら、そのまま試せる。 */
export function issues(d: Draft): Issue[] {
  const list: Issue[] = [];
  const add = (section: Section, message: string, blocking = true) =>
    list.push({ section, message, blocking });
  const checkMath = (section: Section, where: string, text: string) => {
    const problem = mathProblem(text);
    if (problem) add(section, `${where}：${problem}`);
  };
  const checkLength = (section: Section, title: string) => {
    if (displayLength(title) > TITLE_GUIDE) {
      add(
        section,
        `「${label(title)}」が長めです。思考ボードには単語や短い文を出し、説明は「くわしい説明」に書くと使いやすくなります（このままでも試せます）。`,
        false,
      );
    }
  };
  const checkGraph = (section: Section, where: string, graph: GraphSpec | undefined) => {
    if (!graph) return;
    const ready = prepare(graph);
    if ("error" in ready) add(section, `${where}：${ready.error}`);
  };
  const markText = (id: string) => label(d.text.slice(...range(d, id)));

  if (d.title.trim() === "") add("basic", "タイトルを入れてください。");
  if (d.unit.trim() === "") add("basic", "単元を入れてください。");

  if (d.text.trim() === "") add("text", "問題文を入れてください。");
  checkMath("text", "問題文", d.text);
  if (d.text.trim() !== "" && d.marks.length === 0) {
    add("text", "着眼点を1つ以上作ってください。");
  }

  for (const m of d.marks) {
    const mine = d.associations.filter((a) => a.fragmentId === m.id);
    if (mine.length === 0 && !m.term) {
      add("marks", `着眼点「${markText(m.id)}」に、連想を1つ以上入れるか、連想辞書のことばを選んでください。`);
    }
    if (mine.length > MAX_ASSOCIATIONS) {
      add("marks", `着眼点「${markText(m.id)}」の連想は${MAX_ASSOCIATIONS}つまでです。`);
    }
    for (const a of mine) {
      if (a.title.trim() === "") add("marks", `着眼点「${markText(m.id)}」に、一言が空の連想があります。`);
      for (const r of a.rejectedBy ?? []) {
        // きっかけのことばを選んでいない行は、使わない（消せる理由は書かなくてよい）
        if (r.fragmentId === "") {
          if (r.reason.trim() !== "") {
            add(
              "marks",
              `連想「${label(a.title)}」：消せる理由の、きっかけのことばを選んでください（選ばないと、この理由は使われません）。`,
              false,
            );
          }
          continue;
        }
        if (!d.marks.some((x) => x.id === r.fragmentId) || r.fragmentId === a.fragmentId) {
          add("marks", `連想「${label(a.title)}」：消せる理由の、きっかけのことばを選んでください。`);
        } else if (r.reason.trim() === "") {
          add("marks", `連想「${label(a.title)}」：消せる理由を入れてください（書かないなら「この理由を外す」を押します）。`);
        }
        checkMath("marks", `連想「${label(a.title)}」の消せる理由`, r.reason);
      }
      if (a.keepReason !== undefined) checkMath("marks", `連想「${label(a.title)}」の残す理由`, a.keepReason);
      if (a.rejectedBy?.some((r) => r.fragmentId !== "") && a.keepReason?.trim()) {
        add("marks", `連想「${label(a.title)}」：消せる理由と残す理由の両方が書いてあります。どちらか一方にしてください。`);
      }
      checkMath("marks", `連想「${label(a.title)}」`, `${a.title} ${a.detail}`);
      checkLength("marks", a.title);
      checkGraph("marks", `連想「${label(a.title)}」`, a.graph);
    }
  }

  const thoughtIds = new Set([...d.associations, ...d.combinations].map((t) => t.id));
  const title = (id: string) =>
    label([...d.associations, ...d.combinations].find((t) => t.id === id)?.title ?? "");
  const used = new Map<string, number>();
  for (const c of d.combinations) {
    const name = `組み合わせ「${label(c.title)}」`;
    if (c.from.some((f) => !thoughtIds.has(f))) add("combos", `${name}：もとになる考えを2つ選んでください。`);
    else if (c.from[0] === c.from[1]) add("combos", `${name}：もとになる考えは、別々の2つを選んでください。`);
    if (c.title.trim() === "") add("combos", "生まれる考えの一言が空の組み合わせがあります。");
    checkMath("combos", name, `${c.title} ${c.detail}`);
    checkLength("combos", c.title);
    checkGraph("combos", name, c.graph);
    for (const f of new Set(c.from)) if (f) used.set(f, (used.get(f) ?? 0) + 1);
  }
  for (const [id, n] of used) {
    if (n > 1) {
      add("combos", `「${title(id)}」が2つ以上の組み合わせで使われています。くっつけた考えは新しい考えに代わるので、使えるのは1回だけです。`);
    }
  }
  const problem = toProblem(d);
  const looped = d.combinations.some((c) => {
    try {
      return sourcesOf(problem, c.id).includes(c.id);
    } catch {
      return true;
    }
  });
  if (looped) add("combos", "組み合わせが輪になっています（自分から生まれた考えを、自分のもとにしています）。");

  if (d.skeleton.length === 0) {
    add(
      "skeleton",
      "模範の骨組みがありません。設定で「配置を確かめる」を使うときだけ必要です（なくても試せます）。",
      false,
    );
  }
  const placed = new Map<string, number>();
  d.skeleton.forEach((k, i) => {
    if (k.thoughts.length === 0) add("skeleton", `${i + 1}段目に置く考えを選んでください。`);
    for (const t of k.thoughts) placed.set(t, (placed.get(t) ?? 0) + 1);
  });
  for (const [id, n] of placed) {
    if (n > 1) add("skeleton", `「${title(id)}」が骨組みの2か所に入っています。`);
  }
  if (!looped) {
    const main = d.skeleton.flatMap((k) => k.thoughts.slice(0, 1));
    for (const t of main) {
      for (const u of main) {
        if (t !== u && sourcesOf(problem, t).includes(u)) {
          add("skeleton", `「${title(u)}」は「${title(t)}」のもとになっているので、両方を骨組みに置けません。どちらか一方にしてください。`);
        }
      }
    }
  }

  if (d.solution.length === 0) add("solution", "模範解答を1行以上入れてください。");
  d.solution.forEach((s, i) => {
    if (s.text.trim() === "") add("solution", `模範解答の${i + 1}行目が空です。`);
    checkMath("solution", `模範解答の${i + 1}行目`, s.text);
    if (s.fromFragments.length === 0 && s.fromThoughts.length === 0) {
      add("solution", `模範解答の${i + 1}行目に、もとになった着眼点や考えが付いていません（付けなくても試せます）。`, false);
    }
  });

  const fading = new Set(d.associations.filter((a) => a.rejectedBy?.some((r) => r.fragmentId !== "")).map((a) => a.id));
  const usesFading = [
    ...d.combinations.flatMap((c) => c.from),
    ...d.skeleton.flatMap((k) => k.thoughts),
    ...d.solution.flatMap((s) => s.fromThoughts),
  ].filter((id) => fading.has(id));
  for (const id of new Set(usesFading)) {
    add(
      "combos",
      `「${title(id)}」には消せる理由が書いてあるので、組み合わせ・骨組み・模範解答には使えません（解くのに使う連想なら、消せる理由を外します）。`,
    );
  }

  if (!list.some((x) => x.blocking) && !looped) {
    for (const message of validateProblem(problem)) add("solution", message);
  }
  return list;
}

function range(d: Draft, markId: string): [number, number] {
  const m = d.marks.find((x) => x.id === markId);
  return m ? [m.start, m.end] : [0, 0];
}

/** 学習画面で試せる状態か。 */
export function isPlayable(p: Problem): boolean {
  return !issues(fromProblem(p)).some((x) => x.blocking);
}

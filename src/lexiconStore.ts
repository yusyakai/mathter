import { useSyncExternalStore } from "react";
import { builtinLexicon } from "./data/lexicon";
import type { LexiconData } from "./types";

/**
 * 開発用の機能（辞書の編集）。
 * 「開発用の機能を使う」を入れた端末でだけ、連想辞書を画面で直せる。直した辞書はこの端末にだけ保存し、
 * 学習画面や問題を作る画面もその辞書で動く。ファイル（lexicon.json）に書き出すと、
 * `src/data/lexicon.json` とそのまま置きかえられる形になる。
 */

const DEV_KEY = "mathter:dev:v1";
const DRAFT_KEY = "mathter:lexicon-draft:v1";

interface Draft {
  /** 編集を始めたときの、アプリに入っている辞書（更新されたか見分けるため） */
  base: string;
  data: LexiconData;
}

const listeners = new Set<() => void>();
let devCache: boolean | null = null;
let draftCache: Draft | null | undefined;

function storage(): Storage | undefined {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

function notify() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isDevMode(): boolean {
  if (devCache === null) devCache = storage()?.getItem(DEV_KEY) === "1";
  return devCache;
}

export function setDevMode(on: boolean): void {
  devCache = on;
  try {
    if (on) storage()?.setItem(DEV_KEY, "1");
    else storage()?.removeItem(DEV_KEY);
  } catch {
    // 保存できなくても、このページを開いている間は効く
  }
  notify();
}

function readDraft(): Draft | null {
  if (draftCache !== undefined) return draftCache;
  draftCache = null;
  try {
    const raw = storage()?.getItem(DRAFT_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Draft;
      const data = parseLexicon(JSON.stringify(saved.data));
      if (typeof data !== "string") draftCache = { base: String(saved.base), data };
    }
  } catch {
    draftCache = null;
  }
  return draftCache;
}

/** 編集中の辞書（なければ undefined）。開発用の機能が切でも残っている。 */
export function lexiconDraft(): LexiconData | undefined {
  return readDraft()?.data;
}

/** 編集を始めたあとで、アプリに入っている辞書が更新されたか。 */
export function draftIsStale(): boolean {
  const d = readDraft();
  return !!d && d.base !== formatLexicon(builtinLexicon);
}

export function saveDraft(data: LexiconData): void {
  const base = readDraft()?.base ?? formatLexicon(builtinLexicon);
  draftCache = { base, data };
  try {
    storage()?.setItem(DRAFT_KEY, JSON.stringify(draftCache));
  } catch {
    // 保存できなくても、このページを開いている間は効く
  }
  notify();
}

export function discardDraft(): void {
  draftCache = null;
  try {
    storage()?.removeItem(DRAFT_KEY);
  } catch {
    // 何もしない
  }
  notify();
}

/** いま使う辞書。開発用の機能が入っていて、編集中の辞書があればそれ、なければアプリに入っている辞書。 */
export function activeLexicon(): LexiconData {
  return (isDevMode() && readDraft()?.data) || builtinLexicon;
}

/** 開発用の機能の入り切りと、編集中の辞書が変わったら描き直す。 */
export function useDevState(): { dev: boolean; draft: LexiconData | undefined; active: LexiconData } {
  const dev = useSyncExternalStore(subscribe, isDevMode, () => false);
  const draft = useSyncExternalStore(subscribe, lexiconDraft, () => undefined);
  return { dev, draft, active: (dev && draft) || builtinLexicon };
}

/**
 * 辞書を `src/data/lexicon.json` の形の文字列にする。
 * 軸・ことば・連想は1つ1行にして、変更したところが差分で見やすいようにする。
 */
export function formatLexicon(data: LexiconData): string {
  const list = (items: unknown[]) => items.map((x) => "    " + JSON.stringify(x)).join(",\n");
  return `{\n  "axes": [\n${list(data.axes)}\n  ],\n  "terms": [\n${list(data.terms)}\n  ],\n  "entries": [\n${list(data.entries)}\n  ]\n}\n`;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === "string";
const isVector = (x: unknown) => isObj(x) && Object.values(x).every((v) => typeof v === "number");

/** 読み込んだファイルを辞書にする。形がちがうときは、その理由を返す。 */
export function parseLexicon(text: string): LexiconData | string {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "ファイルの中身が読めません（JSON の形ではありません）。";
  }
  if (!isObj(raw) || !Array.isArray(raw.axes) || !Array.isArray(raw.terms) || !Array.isArray(raw.entries)) {
    return "辞書のファイルではありません（軸・ことば・連想の3つがありません）。";
  }
  for (const a of raw.axes) if (!isObj(a) || !isStr(a.id) || !isStr(a.label)) return "軸の書き方がちがいます。";
  for (const t of raw.terms) {
    if (!isObj(t) || !isStr(t.id) || !isStr(t.label) || !isStr(t.unit) || !Array.isArray(t.aliases) || !t.aliases.every(isStr) || !isVector(t.vector)) {
      return "ことばの書き方がちがいます。";
    }
  }
  for (const e of raw.entries) {
    if (!isObj(e) || !isStr(e.id) || !isStr(e.term) || !isStr(e.title) || !isStr(e.detail) || !isVector(e.vector)) {
      return "連想の書き方がちがいます。";
    }
    if (e.reasons !== undefined && !(isObj(e.reasons) && Object.values(e.reasons).every(isStr))) return "連想の「消える理由」の書き方がちがいます。";
    if (e.common !== undefined && typeof e.common !== "boolean") return "連想の「よく思い浮かぶ」の書き方がちがいます。";
    if (e.patternId !== undefined && !isStr(e.patternId)) return "連想の型の書き方がちがいます。";
  }
  return raw as unknown as LexiconData;
}

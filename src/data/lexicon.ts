import type { LexiconData } from "../types";
import data from "./lexicon.json";

/**
 * 連想辞書（アプリに入っているもの）。中身は `lexicon.json` にある。
 * よく出ることばと、そこから思い浮かぶ連想を一度だけ書いておき、どの問題でも使い回す。
 * methods（解き方）・terms（問題文の言い方のままのことば）・entries（ことば → 解き方）・
 * examples（問題文の例と、解くときに使った解き方）の4つ。
 * 起こりやすさ（シャボン玉の大きさ）と、はじけるかどうかは手で書かず、examples から数える（`src/lexicon.ts`）。
 * 開発用の機能を入れると、画面で直して `lexicon.json` の形で書き出せる（`src/lexiconStore.ts`）。
 */
export const builtinLexicon: LexiconData = data as unknown as LexiconData;

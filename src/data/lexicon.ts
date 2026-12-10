import type { LexiconData } from "../types";
import data from "./lexicon.json";

/**
 * 連想辞書（アプリに入っているもの）。中身は `lexicon.json` にある。
 * よく出ることばと、そこから思い浮かぶ連想を一度だけ書いておき、どの問題でも使い回す。
 * 近さ（vector）は軸ごとに −1〜1。連想と、問題のほかの着眼点のことばとの近さが
 * −0.5 以下なら、その着眼点を見つけたときにはじけて消える（理由は reasons の、いちばん遠い軸のもの）。
 * 開発用の機能を入れると、画面で直して `lexicon.json` の形で書き出せる（`src/lexiconStore.ts`）。
 */
export const builtinLexicon: LexiconData = data as unknown as LexiconData;

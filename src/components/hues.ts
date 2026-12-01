import type { Problem } from "../types";

/** 色の数。着眼点ごとに、問題文に出てくる順で色を割り当てる（見る順番とは関係させない）。 */
const HUES = 6;

/** 着眼点の色の番号（0〜5）。 */
export function fragmentHue(problem: Problem, fragmentId: string): number {
  const order = problem.segments.flatMap((s) => (s.fragmentId ? [s.fragmentId] : []));
  const i = order.indexOf(fragmentId);
  return i < 0 ? 0 : i % HUES;
}

/** 考えの色のクラス。連想はもとの着眼点の色、くっつけて生まれた考えは金色。 */
export function thoughtHueClass(problem: Problem, thoughtId: string): string {
  const a = problem.associations.find((x) => x.id === thoughtId);
  if (a) return `hue-${fragmentHue(problem, a.fragmentId)}`;
  return problem.combinations.some((c) => c.id === thoughtId) ? "hue-c" : "";
}

/** 解答ボードのことばの色のクラス。もとになった考えか着眼点の色。 */
export function snippetHueClass(
  problem: Problem,
  snippet: { thoughtId?: string; fragmentId?: string },
): string {
  if (snippet.thoughtId) return thoughtHueClass(problem, snippet.thoughtId);
  if (snippet.fragmentId) return `hue-${fragmentHue(problem, snippet.fragmentId)}`;
  return "hue-n";
}

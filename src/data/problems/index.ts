import type { Problem } from "../../types";
import { amgmMin } from "./amgm-min";
import { quadraticMin } from "./quadratic-min";
import { rangeMinMax } from "./quadratic-range-minmax";
import { axisMax } from "./quadratic-axis-max";
import { movingDomain } from "./quadratic-moving-domain";
import { vertexPoint } from "./quadratic-vertex-point";
import { threePoints } from "./quadratic-three-points";
import { tangent } from "./quadratic-tangent";
import { inequality } from "./quadratic-inequality";
import { alwaysPositive } from "./quadratic-always-positive";
import { wordArea } from "./quadratic-word-area";
import { intPart } from "./numbers-intpart";
import { systemInequality } from "./numbers-system-inequality";
import { condition } from "./logic-condition";
import { setCount } from "./logic-set-count";
import { cosineArea } from "./trig-cosine-area";
import { sineLaw } from "./trig-sine-law";
import { meanVariance } from "./data-mean-variance";
import { correlation } from "./data-correlation";
import { atLeast } from "./probability-at-least";
import { conditional } from "./probability-conditional";
import { countAtLeast } from "./counting-at-least";
import { bisector } from "./geometry-bisector";
import { powerOfPoint } from "./geometry-power-of-point";
import { remainder } from "./integer-remainder";
import { binary } from "./integer-binary";

/** アプリに内蔵する問題。追加したらここに並べる。 */
export const problems: Problem[] = [
  // 数学Ⅰ 数と式・集合と命題
  intPart,
  systemInequality,
  condition,
  setCount,
  // 数学Ⅰ 2次関数
  rangeMinMax,
  quadraticMin,
  axisMax,
  movingDomain,
  vertexPoint,
  threePoints,
  inequality,
  tangent,
  alwaysPositive,
  wordArea,
  // 数学Ⅰ 図形と計量・データの分析
  cosineArea,
  sineLaw,
  meanVariance,
  correlation,
  // 数学Ａ
  atLeast,
  conditional,
  countAtLeast,
  bisector,
  powerOfPoint,
  remainder,
  binary,
  // 数学Ⅱ
  amgmMin,
];

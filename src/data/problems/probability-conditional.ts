import type { Problem } from "../../types";

export const conditional: Problem = {
  "id": "probability-conditional",
  "title": "取り出した玉の条件付き確率",
  "unit": "数学Ａ 場合の数と確率",
  "segments": [
    {
      "text": "袋の中に "
    },
    {
      "text": "赤玉3個と白玉2個",
      "fragmentId": "f1"
    },
    {
      "text": " が入っている。この袋から "
    },
    {
      "text": "玉を1個ずつ2回、もとに戻さずに取り出す",
      "fragmentId": "f2"
    },
    {
      "text": "。"
    },
    {
      "text": "1回目が赤玉であったとき",
      "fragmentId": "f3"
    },
    {
      "text": "、2回目も赤玉である "
    },
    {
      "text": "確率",
      "fragmentId": "f4"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f3",
      "priority": 1,
      "term": "t-cond"
    },
    {
      "id": "f2",
      "priority": 2,
      "term": "t-noreturn"
    },
    {
      "id": "f1",
      "priority": 3,
      "term": "t-ball"
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-prob"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "title": "全部で5個",
      "detail": "赤3個・白2個。同じ色の玉も区別して考える。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "without-replacement",
      "title": "戻さないので減る",
      "detail": "1回目に取った玉は袋に戻らない。2回目は4個の中から取る。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "patternId": "condition-narrow",
      "title": "全体を A にしぼる",
      "detail": "「1回目が赤」が起きた場合だけを全体と考え直す。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "title": "$P(A\\cap B)\\div P(A)$",
      "detail": "1回目が赤の確率 $\\dfrac35$ と、2回とも赤の確率 $\\dfrac35\\cdot\\dfrac24=\\dfrac3{10}$ から、割り算で求めることもできる。"
    },
    {
      "id": "x1",
      "fragmentId": "f4",
      "title": "2回とも赤の確率",
      "detail": "$\\dfrac35\\times\\dfrac24$ を計算する。",
      "rejectedBy": [
        {
          "fragmentId": "f3",
          "reason": "「1回目が赤であったとき」なので、1回目が赤だった場合だけで考える。2回とも赤の確率 $\\dfrac3{10}$ とはちがう。"
        }
      ]
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a1",
        "a2"
      ],
      "title": "残りは4個",
      "detail": "1回目に1個取ったので、袋の中は4個になる。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a3"
      ],
      "title": "赤2個・白2個から1個",
      "detail": "1回目は赤だったので、残りは赤 $3-1=2$ 個、白 $2$ 個。赤を取る確率は $\\dfrac24$。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "a3"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c1",
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "1回目に赤玉を取ったあと、袋の中は赤玉2個・白玉2個の4個",
      "fromFragments": [
        "f1",
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "a1",
        "a2",
        "a3",
        "c1"
      ]
    },
    {
      "id": "s2",
      "text": "その中から赤玉を取る確率なので $\\dfrac24=\\dfrac12$",
      "fromFragments": [
        "f4"
      ],
      "fromThoughts": [
        "c2"
      ]
    },
    {
      "id": "s3",
      "text": "（別の求め方）$\\dfrac{3}{10}\\div\\dfrac35=\\dfrac12$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a4"
      ]
    }
  ]
};

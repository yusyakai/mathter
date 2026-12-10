import type { Problem } from "../../types";

export const meanVariance: Problem = {
  "id": "data-mean-variance",
  "title": "平均値と分散",
  "unit": "数学Ⅰ データの分析",
  "segments": [
    {
      "text": "5個のデータ "
    },
    {
      "text": "$2,\\ 4,\\ 6,\\ 8,\\ 10$",
      "fragmentId": "f1"
    },
    {
      "text": " の "
    },
    {
      "text": "平均値",
      "fragmentId": "f2"
    },
    {
      "text": " と "
    },
    {
      "text": "分散",
      "fragmentId": "f3"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f1",
      "priority": 1
    },
    {
      "id": "f2",
      "priority": 2,
      "term": "t-mean"
    },
    {
      "id": "f3",
      "priority": 3,
      "term": "t-var"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "title": "等間隔に並んでいる",
      "detail": "2ずつ増えていて、真ん中の $6$ を中心に左右対称。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "mean-sum",
      "title": "合計÷個数",
      "detail": "$(2+4+6+8+10)\\div5$。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "patternId": "variance-def",
      "title": "偏差の2乗の平均",
      "detail": "各値から平均値を引いた「偏差」を2乗して、その平均をとる。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "title": "2乗の平均−平均の2乗",
      "detail": "分散は $\\overline{x^2}-\\left(\\overline{x}\\right)^2$ でも求められる。"
    },
    {
      "id": "x1",
      "fragmentId": "f3",
      "title": "偏差をそのまま平均する",
      "detail": "平均値からのずれを平均する。",
      "rejectedBy": [
        {
          "fragmentId": "f2",
          "reason": "偏差の合計は必ず $0$ になる。散らばりは、偏差を2乗してから平均する。"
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
      "title": "平均値は真ん中の $6$",
      "detail": "左右対称に並ぶので、平均値は真ん中の値。合計 $30\\div5=6$ でも同じ。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a3"
      ],
      "title": "偏差は $-4,-2,0,2,4$",
      "detail": "各値から平均値 $6$ を引く。2乗すると $16,4,0,4,16$。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1",
        "a1",
        "a2"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "a3",
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "平均値は $\\dfrac{2+4+6+8+10}{5}=6$",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a2",
        "c1"
      ]
    },
    {
      "id": "s2",
      "text": "偏差は $-4,\\ -2,\\ 0,\\ 2,\\ 4$",
      "fromFragments": [
        "f1",
        "f3"
      ],
      "fromThoughts": [
        "a3",
        "c2"
      ]
    },
    {
      "id": "s3",
      "text": "分散は $\\dfrac{16+4+0+4+16}{5}=8$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a3",
        "c2"
      ]
    }
  ]
};

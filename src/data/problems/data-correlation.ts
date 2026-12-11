import type { Problem } from "../../types";

export const correlation: Problem = {
  "id": "data-correlation",
  "title": "相関係数",
  "unit": "数学Ⅰ データの分析",
  "segments": [
    {
      "text": "2つの変量 $x$、$y$ について、"
    },
    {
      "text": "$x$ の標準偏差が $3$、$y$ の標準偏差が $4$",
      "fragmentId": "f1"
    },
    {
      "text": "、"
    },
    {
      "text": "$x$ と $y$ の共分散が $6$",
      "fragmentId": "f2"
    },
    {
      "text": " である。"
    },
    {
      "text": "相関係数",
      "fragmentId": "f3"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f3",
      "priority": 1,
      "term": "t-corrcoef"
    },
    {
      "id": "f1",
      "priority": 2,
      "term": "t-sd"
    },
    {
      "id": "f2",
      "priority": 3,
      "term": "t-cov"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "title": "標準偏差の積",
      "detail": "$3\\times4=12$。相関係数の分母になる。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "covariance-sign",
      "title": "共分散の符号",
      "detail": "共分散が正なら、$x$ が大きいほど $y$ も大きい傾向（正の相関）。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "patternId": "correlation-def",
      "title": "共分散÷標準偏差の積",
      "detail": "$r=\\dfrac{s_{xy}}{s_x s_y}$（$s_{xy}$ は共分散、$s_x$、$s_y$ は標準偏差）。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "title": "$-1\\le r\\le1$",
      "detail": "相関係数は必ず $-1$ 以上 $1$ 以下。計算の結果がこの範囲にあるか確かめる。"
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a1",
        "a3"
      ],
      "title": "$r=\\dfrac{6}{3\\times4}$",
      "detail": "共分散 $6$ を、標準偏差の積 $12$ で割る。"
    },
    {
      "id": "c2",
      "from": [
        "a2",
        "a4"
      ],
      "title": "$0<r\\le1$ のはず",
      "detail": "共分散が正なので、相関係数も正。しかも $1$ 以下。答えの見当がつく。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c2",
        "a2",
        "a4"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c1",
        "a1",
        "a3"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "相関係数は $r=\\dfrac{s_{xy}}{s_x s_y}$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a3"
      ]
    },
    {
      "id": "s2",
      "text": "$r=\\dfrac{6}{3\\times4}=\\dfrac12$",
      "fromFragments": [
        "f1",
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "a1",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "$0<r\\le1$ を満たしている（正の相関）",
      "fromFragments": [
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "a2",
        "a4",
        "c2"
      ]
    }
  ]
};

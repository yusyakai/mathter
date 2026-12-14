import type { Problem } from "../../types";

export const setCount: Problem = {
  "id": "logic-set-count",
  "title": "どちらの倍数でもない数",
  "unit": "数学Ⅰ 集合と命題",
  "segments": [
    {
      "text": "1 から 12 までの整数全体を全体集合 $U$ とし、$U$ の要素のうち "
    },
    {
      "text": "2の倍数",
      "fragmentId": "f1"
    },
    {
      "text": " 全体の集合を $A$、"
    },
    {
      "text": "3の倍数",
      "fragmentId": "f2"
    },
    {
      "text": " 全体の集合を $B$ とする。"
    },
    {
      "text": "$\\overline{A}\\cap\\overline{B}$",
      "fragmentId": "f3"
    },
    {
      "text": " の "
    },
    {
      "text": "要素の個数",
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
      "term": "t-complement-set"
    },
    {
      "id": "f1",
      "priority": 2,
      "term": "t-multiple"
    },
    {
      "id": "f2",
      "priority": 3,
      "term": "t-multiple"
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-element"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "title": "割って切り捨てる（倍数の個数）",
      "detail": "1 から $N$ までにある $k$ の倍数の個数は、$N\\div k$ の商（小数部分は切り捨て）。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "title": "割って切り捨てる（倍数の個数）",
      "detail": "1 から $N$ までにある $k$ の倍数の個数は、$N\\div k$ の商（小数部分は切り捨て）。"
    },
    {
      "id": "a3",
      "fragmentId": "f2",
      "title": "両方の倍数は最小公倍数の倍数",
      "detail": "$p$ の倍数でも $q$ の倍数でもある数は、$p$ と $q$ の最小公倍数の倍数。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "de-morgan",
      "title": "ド・モルガンの法則",
      "detail": "$\\overline{A}\\cap\\overline{B}=\\overline{A\\cup B}$。「どちらでもない」は「どちらか」の外側。"
    },
    {
      "id": "a5",
      "fragmentId": "f4",
      "patternId": "inclusion-exclusion",
      "title": "重なりを1回引く",
      "detail": "$n(A\\cup B)=n(A)+n(B)-n(A\\cap B)$。両方に入るものを2回数えないように引く。"
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a3",
        "a5"
      ],
      "title": "6の倍数を1回引く",
      "detail": "$A$ と $B$ の両方に入る6の倍数（2個）を、2回数えないように1回引く。"
    },
    {
      "id": "c2",
      "from": [
        "a1",
        "a2"
      ],
      "title": "$n(A)=6$, $n(B)=4$",
      "detail": "2の倍数が6個、3の倍数が4個。"
    },
    {
      "id": "c3",
      "from": [
        "c1",
        "c2"
      ],
      "title": "$n(A\\cup B)=8$",
      "detail": "$6+4-2=8$。2か3の倍数は8個。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "a4"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c3",
        "c1",
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "$\\overline{A}\\cap\\overline{B}=\\overline{A\\cup B}$（ド・モルガンの法則）",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a4"
      ]
    },
    {
      "id": "s2",
      "text": "$n(A)=6$、$n(B)=4$",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a1",
        "a2",
        "c2"
      ]
    },
    {
      "id": "s3",
      "text": "$A\\cap B$ は6の倍数の集合で、$n(A\\cap B)=2$",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a3"
      ]
    },
    {
      "id": "s4",
      "text": "$n(A\\cup B)=6+4-2=8$",
      "fromFragments": [
        "f4"
      ],
      "fromThoughts": [
        "a5",
        "c1",
        "c3"
      ]
    },
    {
      "id": "s5",
      "text": "よって $n(\\overline{A}\\cap\\overline{B})=12-8=4$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "a4",
        "c3"
      ]
    }
  ],
  "lexSettings": [
    {
      "entry": "integer.count-ends",
      "rejectedBy": [
        {
          "fragmentId": "f1",
          "reason": "「倍数」があると、「余りで分ける」などを使う（「整数」と「倍数」がある6問のうち2問）。「端に注意して数える」を使った問題はない。"
        },
        {
          "fragmentId": "f2",
          "reason": "「倍数」があると、「余りで分ける」などを使う（「整数」と「倍数」がある6問のうち2問）。「端に注意して数える」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "integer.bound",
      "rejectedBy": [
        {
          "fragmentId": "f1",
          "reason": "「倍数」があると、「余りで分ける」などを使う（「整数」と「倍数」がある6問のうち2問）。「範囲をしぼる」を使った問題はない。"
        },
        {
          "fragmentId": "f2",
          "reason": "「倍数」があると、「余りで分ける」などを使う（「整数」と「倍数」がある6問のうち2問）。「範囲をしぼる」を使った問題はない。"
        }
      ]
    }
  ]
};

import type { Problem } from "../../types";

export const intPart: Problem = {
  "id": "numbers-intpart",
  "title": "整数部分と小数部分",
  "unit": "数学Ⅰ 数と式",
  "segments": [
    {
      "text": "$\\dfrac{1}{\\sqrt{5}-2}$",
      "fragmentId": "f1"
    },
    {
      "text": " の "
    },
    {
      "text": "整数部分を $a$",
      "fragmentId": "f2"
    },
    {
      "text": "、"
    },
    {
      "text": "小数部分を $b$",
      "fragmentId": "f3"
    },
    {
      "text": " とする。$a$、$b$ の値と、"
    },
    {
      "text": "$b^2+4b$ の値",
      "fragmentId": "f4"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f1",
      "priority": 1,
      "term": "t-root"
    },
    {
      "id": "f2",
      "priority": 2,
      "term": "t-intpart"
    },
    {
      "id": "f3",
      "priority": 3,
      "term": "t-fracpart"
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-value"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "rationalize",
      "title": "分母の有理化",
      "detail": "分母・分子に $\\sqrt5+2$ を掛けると、分母が $(\\sqrt5)^2-2^2=1$ になる。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "int-part",
      "title": "整数ではさむ",
      "detail": "$n\\le x<n+1$ となる整数 $n$ が、$x$ の整数部分。はさむには $\\sqrt5$ の大きさを知りたい。"
    },
    {
      "id": "a3",
      "fragmentId": "f1",
      "title": "$\\sqrt5$ の大きさ",
      "detail": "$4<5<9$ だから $2<\\sqrt5<3$。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "frac-part",
      "title": "小数部分＝数−整数部分",
      "detail": "小数部分は終わらない小数なので、小数で書かずに「もとの数−整数部分」で表す。"
    },
    {
      "id": "a5",
      "fragmentId": "f4",
      "patternId": "shape-before-substitute",
      "title": "$b+2$ の形を作る",
      "detail": "$b^2+4b=(b+2)^2-4$ と変形できる。$b+2$ がきれいな数なら、代入より楽。"
    },
    {
      "id": "x1",
      "fragmentId": "f3",
      "title": "$0.236\\cdots$ と書く",
      "detail": "小数で書いて計算する。",
      "rejectedBy": [
        {
          "fragmentId": "f4",
          "reason": "式の値をきちんと求めるので、途中で切った小数では正しい値にならない。"
        }
      ]
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a1",
        "a3"
      ],
      "title": "$4<\\sqrt5+2<5$",
      "detail": "有理化すると $\\sqrt5+2$。$2<\\sqrt5<3$ の各辺に2を足す。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a2"
      ],
      "title": "$a=4$",
      "detail": "$4\\le\\sqrt5+2<5$ なので、整数部分は $4$。"
    },
    {
      "id": "c3",
      "from": [
        "a4",
        "a5"
      ],
      "title": "$b+2=\\sqrt5$",
      "detail": "$b=(\\sqrt5+2)-4=\\sqrt5-2$ なので $b+2=\\sqrt5$。$(b+2)^2-4=5-4$ で計算できる。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c2",
        "c1"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c3"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "$\\dfrac{1}{\\sqrt5-2}=\\dfrac{\\sqrt5+2}{(\\sqrt5-2)(\\sqrt5+2)}=\\sqrt5+2$",
      "fromFragments": [
        "f1"
      ],
      "fromThoughts": [
        "a1"
      ]
    },
    {
      "id": "s2",
      "text": "$2<\\sqrt5<3$ より $4<\\sqrt5+2<5$",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a3",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "よって $a=4$",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a2",
        "c2"
      ]
    },
    {
      "id": "s4",
      "text": "$b=(\\sqrt5+2)-4=\\sqrt5-2$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a4"
      ]
    },
    {
      "id": "s5",
      "text": "$b+2=\\sqrt5$ より $b^2+4b=(b+2)^2-4=5-4=1$",
      "fromFragments": [
        "f4"
      ],
      "fromThoughts": [
        "a5",
        "c3"
      ]
    }
  ]
};

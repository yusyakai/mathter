import type { Problem } from "../../types";

export const binary: Problem = {
  "id": "integer-binary",
  "title": "2進法を10進法に直す",
  "unit": "数学Ａ 整数の性質",
  "segments": [
    {
      "text": "2進法",
      "fragmentId": "f1"
    },
    {
      "text": " で表された数 "
    },
    {
      "text": "$1011_{(2)}$",
      "fragmentId": "f2"
    },
    {
      "text": " を "
    },
    {
      "text": "10進法で表せ",
      "fragmentId": "f3"
    },
    {
      "text": "。"
    }
  ],
  "fragments": [
    {
      "id": "f2",
      "priority": 1
    },
    {
      "id": "f1",
      "priority": 2,
      "term": "t-base"
    },
    {
      "id": "f3",
      "priority": 3
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f2",
      "patternId": "base-weight",
      "title": "右から $1,2,4,8$ の位",
      "detail": "2進法では、右から順に $2^0,\\ 2^1,\\ 2^2,\\ 2^3$ の位。"
    },
    {
      "id": "a2",
      "fragmentId": "f3",
      "title": "各位の数×位の大きさ",
      "detail": "各位の数字に、その位の大きさを掛けてたすと、10進法の数になる。"
    },
    {
      "id": "a3",
      "fragmentId": "f1",
      "title": "使う数字は 0 と 1",
      "detail": "2進法では、2 になると次の位に繰り上がる。"
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a1",
        "a2"
      ],
      "title": "$8+0+2+1$",
      "detail": "$1\\cdot2^3+0\\cdot2^2+1\\cdot2^1+1\\cdot2^0$。"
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
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "$1011_{(2)}=1\\cdot2^3+0\\cdot2^2+1\\cdot2^1+1\\cdot2^0$",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a1",
        "a2",
        "c1"
      ]
    },
    {
      "id": "s2",
      "text": "$=8+0+2+1=11$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "c1"
      ]
    }
  ]
};

import type { Problem } from "../../types";

export const sineLaw: Problem = {
  "id": "trig-sine-law",
  "title": "外接円の半径",
  "unit": "数学Ⅰ 図形と計量",
  "segments": [
    {
      "text": "$\\triangle ABC$ において、"
    },
    {
      "text": "$BC=6$",
      "fragmentId": "f1"
    },
    {
      "text": "、"
    },
    {
      "text": "$\\angle A=45^\\circ$",
      "fragmentId": "f2"
    },
    {
      "text": " のとき、"
    },
    {
      "text": "外接円の半径 $R$",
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
      "term": "t-circumcircle"
    },
    {
      "id": "f1",
      "priority": 2
    },
    {
      "id": "f2",
      "priority": 3,
      "term": "t-angle"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "opposite-pair",
      "title": "角 $A$ の向かいの辺",
      "detail": "$BC$ は角 $A$ と向かい合う辺。辺と、向かい合う角の組がそろっている。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "title": "$\\sin45^\\circ=\\dfrac{\\sqrt2}{2}$",
      "detail": "直角二等辺三角形の辺の比 $1:1:\\sqrt2$ から。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "patternId": "sine-law",
      "title": "正弦定理",
      "detail": "$\\dfrac{a}{\\sin A}=2R$。辺と向かいの角の組が1つあれば、外接円の半径が出る。"
    },
    {
      "id": "x1",
      "fragmentId": "f3",
      "title": "3辺の長さを求める",
      "detail": "まず残りの辺を全部出す。",
      "rejectedBy": [
        {
          "fragmentId": "f1",
          "reason": "辺と向かいの角の組が1つあれば足りる。ほかの辺はいらない。"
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
      "title": "$\\dfrac{BC}{\\sin A}=2R$",
      "detail": "向かい合う $BC$ と $A$ の組を、正弦定理に入れる。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a2"
      ],
      "title": "$2R=6\\sqrt2$",
      "detail": "$\\dfrac{6}{\\frac{\\sqrt2}{2}}=\\dfrac{12}{\\sqrt2}=6\\sqrt2$。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1",
        "a1",
        "a3"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "a2",
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "正弦定理より $\\dfrac{BC}{\\sin A}=2R$",
      "fromFragments": [
        "f1",
        "f3"
      ],
      "fromThoughts": [
        "a1",
        "a3",
        "c1"
      ]
    },
    {
      "id": "s2",
      "text": "$\\sin45^\\circ=\\dfrac{\\sqrt2}{2}$ より $2R=\\dfrac{6}{\\frac{\\sqrt2}{2}}=\\dfrac{12}{\\sqrt2}=6\\sqrt2$",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a2",
        "c2"
      ]
    },
    {
      "id": "s3",
      "text": "よって $R=3\\sqrt2$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "c2"
      ]
    }
  ]
};

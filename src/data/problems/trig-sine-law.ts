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
      "title": "向かい合う辺と角の組",
      "detail": "辺が分かったら、その辺と向かい合う角を確かめる。辺と向かいの角の組がそろうと、正弦定理が使える。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "title": "三角定規の辺の比",
      "detail": "$30^\\circ$、$45^\\circ$、$60^\\circ$ の三角比は、三角定規の辺の比 $1:1:\\sqrt2$、$1:2:\\sqrt3$ から分かる。"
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
  ],
  "lexSettings": [
    {
      "entry": "angle.coslaw",
      "rejectedBy": [
        {
          "fragmentId": "w:t-circumcircle",
          "reason": "「外接円」があると、「円周角の定理」を使うことが多い（「角（$\\angle A$ など）」と「外接円」がある4問のうち3問）。「余弦定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "angle.supplement",
      "rejectedBy": [
        {
          "fragmentId": "w:t-circumcircle",
          "reason": "「外接円」があると、「円周角の定理」を使うことが多い（「角（$\\angle A$ など）」と「外接円」がある4問のうち3問）。「$180^\\circ-\\theta$ の三角比」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "angle.area-sin",
      "rejectedBy": [
        {
          "fragmentId": "w:t-circumcircle",
          "reason": "「外接円」があると、「円周角の定理」を使うことが多い（「角（$\\angle A$ など）」と「外接円」がある4問のうち3問）。「$\\dfrac12 ab\\sin C$」を使った問題はない。"
        }
      ]
    }
  ]
};

import type { Problem } from "../../types";

export const cosineArea: Problem = {
  "id": "trig-cosine-area",
  "title": "余弦定理と三角形の面積",
  "unit": "数学Ⅰ 図形と計量",
  "segments": [
    {
      "text": "$\\triangle ABC$ において、"
    },
    {
      "text": "$AB=5$、$CA=3$",
      "fragmentId": "f1"
    },
    {
      "text": "、"
    },
    {
      "text": "$\\angle A=120^\\circ$",
      "fragmentId": "f2"
    },
    {
      "text": " とする。"
    },
    {
      "text": "辺 $BC$ の長さ",
      "fragmentId": "f3"
    },
    {
      "text": " と "
    },
    {
      "text": "$\\triangle ABC$ の面積",
      "fragmentId": "f4"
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
      "term": "t-angle"
    },
    {
      "id": "f3",
      "priority": 3,
      "term": "t-length"
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-area"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "two-sides-angle",
      "title": "2辺とその間の角",
      "detail": "2辺とその間の角が分かると、三角形が1つに決まる。残りの辺や面積も求められる。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "supplementary",
      "title": "$\\cos(180^\\circ-\\theta)=-\\cos\\theta$",
      "detail": "鈍角の $\\cos$ は、$180^\\circ$ から引いた鋭角の $\\cos$ に、負の符号を付けたもの。鈍角なら $\\cos$ は負になる。"
    },
    {
      "id": "a3",
      "fragmentId": "f2",
      "title": "$\\sin(180^\\circ-\\theta)=\\sin\\theta$",
      "detail": "鈍角の $\\sin$ は、$180^\\circ$ から引いた鋭角の $\\sin$ と同じ。三角形の角なら $\\sin$ はいつも正。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "cosine-law",
      "title": "余弦定理",
      "detail": "$a^2=b^2+c^2-2bc\\cos A$。2辺とその間の角から、残りの辺が出る。"
    },
    {
      "id": "a5",
      "fragmentId": "f4",
      "patternId": "area-sine",
      "title": "$\\dfrac12 ab\\sin C$",
      "detail": "2辺とその間の角が分かれば、面積は $\\dfrac12 bc\\sin A$。高さを求めなくてよい。"
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a4",
        "a2"
      ],
      "title": "余弦定理に $\\cos120^\\circ$",
      "detail": "$BC^2=25+9-2\\cdot5\\cdot3\\cdot\\left(-\\dfrac12\\right)=49$。"
    },
    {
      "id": "c2",
      "from": [
        "a5",
        "a3"
      ],
      "title": "$\\sin120^\\circ$ で面積",
      "detail": "$\\dfrac12\\cdot5\\cdot3\\cdot\\dfrac{\\sqrt3}{2}=\\dfrac{15\\sqrt3}{4}$。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1",
        "a4",
        "a2"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c2",
        "a5",
        "a3"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "余弦定理より $BC^2=5^2+3^2-2\\cdot5\\cdot3\\cos120^\\circ$",
      "fromFragments": [
        "f1",
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "a1",
        "a4"
      ]
    },
    {
      "id": "s2",
      "text": "$=25+9-30\\cdot\\left(-\\dfrac12\\right)=49$",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a2",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "$BC>0$ より $BC=7$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "c1"
      ]
    },
    {
      "id": "s4",
      "text": "面積は $\\dfrac12\\cdot5\\cdot3\\cdot\\sin120^\\circ=\\dfrac12\\cdot5\\cdot3\\cdot\\dfrac{\\sqrt3}{2}=\\dfrac{15\\sqrt3}{4}$",
      "fromFragments": [
        "f1",
        "f2",
        "f4"
      ],
      "fromThoughts": [
        "a5",
        "a3",
        "c2"
      ]
    }
  ],
  "lexSettings": [
    {
      "entry": "angle.sinlaw",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「余弦定理」を使うことが多い（「角（$\\angle A$ など）」と「長さ」がある7問のうち4問）。「正弦定理」を使ったのは1問だけ。"
        }
      ]
    },
    {
      "entry": "length.pythag",
      "rejectedBy": [
        {
          "fragmentId": "w:t-angle",
          "reason": "「角（$\\angle A$ など）」があると、「余弦定理」を使うことが多い（「長さ」と「角（$\\angle A$ など）」がある7問のうち4問）。「三平方の定理」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-area",
          "reason": "「面積」があると、「余弦定理」などを使う（「長さ」と「面積」がある6問のうち1問）。「三平方の定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "length.power",
      "rejectedBy": [
        {
          "fragmentId": "w:t-angle",
          "reason": "「角（$\\angle A$ など）」があると、「余弦定理」を使うことが多い（「長さ」と「角（$\\angle A$ など）」がある7問のうち4問）。「方べきの定理」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-area",
          "reason": "「面積」があると、「余弦定理」などを使う（「長さ」と「面積」がある6問のうち1問）。「方べきの定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "length.similar",
      "rejectedBy": [
        {
          "fragmentId": "w:t-angle",
          "reason": "「角（$\\angle A$ など）」があると、「余弦定理」を使うことが多い（「長さ」と「角（$\\angle A$ など）」がある7問のうち4問）。「相似な三角形を見つける」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-area",
          "reason": "「面積」があると、「余弦定理」などを使う（「長さ」と「面積」がある6問のうち1問）。「相似な三角形を見つける」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "area.area-ratio",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「1つの文字で表す」を使うことが多い（「面積」と「長さ」がある6問のうち3問）。「面積比（底辺の比・相似比の2乗）」を使った問題はない。"
        }
      ]
    }
  ]
};

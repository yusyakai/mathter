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
          "reason": "問題文に「長さ」があるので、「余弦定理」で考えられる。「正弦定理」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "length.pythag",
      "rejectedBy": [
        {
          "fragmentId": "w:t-angle",
          "reason": "問題文に「角（$\\angle A$ など）」があるので、「余弦定理」で考えられる。「三平方の定理」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-area",
          "reason": "問題文に「面積」があるときは、「余弦定理」などで考えることが多い。「三平方の定理」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "length.power",
      "rejectedBy": [
        {
          "fragmentId": "w:t-angle",
          "reason": "問題文に「角（$\\angle A$ など）」があるので、「余弦定理」で考えられる。「方べきの定理」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-area",
          "reason": "問題文に「面積」があるときは、「余弦定理」などで考えることが多い。「方べきの定理」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "length.similar",
      "rejectedBy": [
        {
          "fragmentId": "w:t-angle",
          "reason": "問題文に「角（$\\angle A$ など）」があるので、「余弦定理」で考えられる。「相似な三角形を見つける」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-area",
          "reason": "問題文に「面積」があるときは、「余弦定理」などで考えることが多い。「相似な三角形を見つける」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "area.area-ratio",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるときは、「$\\dfrac12 ab\\sin C$」などで考えることが多い。「面積比（底辺の比・相似比の2乗）」はほとんど使わない。"
        }
      ]
    }
  ]
};

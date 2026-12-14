import type { Problem } from "../../types";

export const powerOfPoint: Problem = {
  "id": "geometry-power-of-point",
  "title": "円の中で交わる2つの弦",
  "unit": "数学Ａ 図形の性質",
  "segments": [
    {
      "text": "円の"
    },
    {
      "text": "2つの弦",
      "fragmentId": "f4"
    },
    {
      "text": " $AB$、$CD$ が、"
    },
    {
      "text": "円の内部の点 $P$ で交わっている",
      "fragmentId": "f1"
    },
    {
      "text": "。"
    },
    {
      "text": "$PA=3$、$PB=4$、$PC=2$",
      "fragmentId": "f2"
    },
    {
      "text": " のとき、"
    },
    {
      "text": "$PD$ の長さ",
      "fragmentId": "f3"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f1",
      "priority": 1,
      "term": "t-cross"
    },
    {
      "id": "f2",
      "priority": 2
    },
    {
      "id": "f3",
      "priority": 3,
      "term": "t-length"
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-chord"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "power-of-point",
      "title": "方べきの定理",
      "detail": "円の2つの弦が点 $P$ で交わるとき、$PA\\cdot PB=PC\\cdot PD$。"
    },
    {
      "id": "a2",
      "fragmentId": "f1",
      "title": "相似な三角形を見つける",
      "detail": "弦が交わってできる2つの三角形は、円周角が等しいので相似になる。方べきの定理は、この相似から出てくる。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "title": "求める長さを $x$ とおく",
      "detail": "求める長さを文字でおいて、分かっている長さとの式を立てる。"
    },
    {
      "id": "a4",
      "fragmentId": "f2",
      "title": "4つのうち3つが分かる",
      "detail": "弦が交わってできる4本の長さのうち3本が分かっている。関係式があれば残り1本が出る。"
    },
    {
      "id": "x1",
      "fragmentId": "f3",
      "title": "三平方の定理",
      "detail": "直角三角形を作って長さを求める。",
      "rejectedBy": [
        {
          "fragmentId": "f1",
          "reason": "この図に直角はない。円の中で弦が交わるときは、方べきの定理で長さの関係が分かる。"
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
      "title": "$3\\cdot4=2x$",
      "detail": "$PA\\cdot PB=PC\\cdot PD$ に、分かっている長さと $PD=x$ を入れる。"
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
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "方べきの定理より $PA\\cdot PB=PC\\cdot PD$",
      "fromFragments": [
        "f1",
        "f4"
      ],
      "fromThoughts": [
        "a1"
      ]
    },
    {
      "id": "s2",
      "text": "$PD=x$ とおくと $3\\cdot4=2x$",
      "fromFragments": [
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "a3",
        "a4",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "よって $PD=6$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "c1"
      ]
    }
  ],
  "lexSettings": [
    {
      "entry": "cross.discriminant",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「方べきの定理」を使うことが多い（「交わる」と「長さ」がある3問のうち3問）。「判別式 $D$」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "cross.simultaneous",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「方べきの定理」を使うことが多い（「交わる」と「長さ」がある3問のうち3問）。「連立して解く」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "cross.ceva",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「方べきの定理」を使うことが多い（「交わる」と「長さ」がある3問のうち3問）。「チェバの定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "length.coslaw",
      "rejectedBy": [
        {
          "fragmentId": "w:t-cross",
          "reason": "「交わる」があると、「方べきの定理」を使うことが多い（「長さ」と「交わる」がある3問のうち3問）。「余弦定理」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-chord",
          "reason": "「弦」があると、「三平方の定理」を使うことが多い（「長さ」と「弦」がある3問のうち2問）。「余弦定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "length.bisector-ratio",
      "rejectedBy": [
        {
          "fragmentId": "w:t-cross",
          "reason": "「交わる」があると、「方べきの定理」を使うことが多い（「長さ」と「交わる」がある3問のうち3問）。「辺の比に分ける」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-chord",
          "reason": "「弦」があると、「三平方の定理」を使うことが多い（「長さ」と「弦」がある3問のうち2問）。「辺の比に分ける」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "length.sinlaw",
      "rejectedBy": [
        {
          "fragmentId": "w:t-cross",
          "reason": "「交わる」があると、「方べきの定理」を使うことが多い（「長さ」と「交わる」がある3問のうち3問）。「正弦定理」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-chord",
          "reason": "「弦」があると、「三平方の定理」を使うことが多い（「長さ」と「弦」がある3問のうち2問）。「正弦定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "chord.inscribed-angle",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「中心からの垂線は弦を2等分」を使うことが多い（「弦」と「長さ」がある3問のうち2問）。「円周角の定理」を使った問題はない。"
        }
      ]
    }
  ]
};

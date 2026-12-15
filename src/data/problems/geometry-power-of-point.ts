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
          "reason": "問題文に「長さ」があるので、「方べきの定理」で考えられる。「判別式 $D$」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "cross.simultaneous",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるので、「方べきの定理」で考えられる。「連立して解く」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "cross.ceva",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるので、「方べきの定理」で考えられる。「チェバの定理」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "length.coslaw",
      "rejectedBy": [
        {
          "fragmentId": "w:t-cross",
          "reason": "問題文に「交わる」があるので、「方べきの定理」で考えられる。「余弦定理」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-chord",
          "reason": "問題文に「弦」があるときは、「方べきの定理」などで考えることが多い。「余弦定理」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "length.bisector-ratio",
      "rejectedBy": [
        {
          "fragmentId": "w:t-cross",
          "reason": "問題文に「交わる」があるので、「方べきの定理」で考えられる。「辺の比に分ける」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-chord",
          "reason": "問題文に「弦」があるときは、「方べきの定理」などで考えることが多い。「辺の比に分ける」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "length.sinlaw",
      "rejectedBy": [
        {
          "fragmentId": "w:t-cross",
          "reason": "問題文に「交わる」があるので、「方べきの定理」で考えられる。「正弦定理」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-chord",
          "reason": "問題文に「弦」があるときは、「方べきの定理」などで考えることが多い。「正弦定理」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "chord.inscribed-angle",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるときは、「方べきの定理」などで考えることが多い。「円周角の定理」はほとんど使わない。"
        }
      ]
    }
  ]
};

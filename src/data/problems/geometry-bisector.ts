import type { Problem } from "../../types";

export const bisector: Problem = {
  "id": "geometry-bisector",
  "title": "角の二等分線と辺の比",
  "unit": "数学Ａ 図形の性質",
  "segments": [
    {
      "text": "$\\triangle ABC$ で "
    },
    {
      "text": "$AB=6$、$AC=4$",
      "fragmentId": "f1"
    },
    {
      "text": "、"
    },
    {
      "text": "$BC=5$",
      "fragmentId": "f3"
    },
    {
      "text": " とする。"
    },
    {
      "text": "$\\angle A$ の二等分線",
      "fragmentId": "f2"
    },
    {
      "text": " と辺 $BC$ の交点を $D$ とするとき、"
    },
    {
      "text": "線分 $BD$ の長さ",
      "fragmentId": "f4"
    },
    {
      "text": "を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f2",
      "priority": 1,
      "term": "t-bisector"
    },
    {
      "id": "f4",
      "priority": 2,
      "term": "t-length"
    },
    {
      "id": "f1",
      "priority": 3
    },
    {
      "id": "f3",
      "priority": 4
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f2",
      "patternId": "bisector-ratio",
      "title": "辺の比に分ける",
      "detail": "$BD:DC=AB:AC$。角の二等分線は、向かいの辺を、角をはさむ2辺の比に分ける。"
    },
    {
      "id": "a2",
      "fragmentId": "f1",
      "title": "2辺の比を簡単にする",
      "detail": "2辺の長さが分かったら、その比を簡単な整数の比にしておく。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "patternId": "split-by-ratio",
      "title": "全体の長さを比で分ける",
      "detail": "長さ $\\ell$ の線分を $m:n$ に分けると、一方は $\\ell\\times\\dfrac{m}{m+n}$、もう一方は $\\ell\\times\\dfrac{n}{m+n}$。"
    },
    {
      "id": "x1",
      "fragmentId": "f3",
      "title": "余弦定理で角を求める",
      "detail": "角 $B$ や角 $A$ の大きさを先に出す。",
      "rejectedBy": [
        {
          "fragmentId": "f2",
          "reason": "二等分線なら、辺の比だけで長さが分かる。角の大きさはいらない。"
        }
      ]
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a1",
        "a2"
      ],
      "title": "$BD:DC=3:2$",
      "detail": "$BD:DC=AB:AC=6:4=3:2$。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a3"
      ],
      "title": "$BD=3$",
      "detail": "$5\\times\\dfrac35=3$。"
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
    },
    {
      "id": "k2",
      "thoughts": [
        "a3",
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "$AD$ は $\\angle A$ の二等分線なので $BD:DC=AB:AC=6:4=3:2$",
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
      "text": "よって $BD=5\\times\\dfrac{3}{3+2}=3$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "a3",
        "c2"
      ]
    }
  ],
  "lexSettings": [
    {
      "entry": "bisector.incenter",
      "rejectedBy": [
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるので、「辺の比に分ける」で考えられる。「内心は角の二等分線の交点」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "length.pythag",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "問題文に「角の二等分線」があるので、「辺の比に分ける」で考えられる。「三平方の定理」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "length.power",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "問題文に「角の二等分線」があるので、「辺の比に分ける」で考えられる。「方べきの定理」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-intersection",
          "reason": "問題文に「交点」があるときは、「辺の比に分ける」などで考えることが多い。「方べきの定理」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "length.similar",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "問題文に「角の二等分線」があるので、「辺の比に分ける」で考えられる。「相似な三角形を見つける」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "intersection.simultaneous",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "問題文に「角の二等分線」があるときは、「連立して解く」はほとんど使わない。"
        },
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるときは、「連立して解く」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "intersection.menelaus",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "問題文に「角の二等分線」があるときは、「メネラウスの定理」はほとんど使わない。"
        },
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるときは、「メネラウスの定理」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "intersection.ceva",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "問題文に「角の二等分線」があるときは、「チェバの定理」はほとんど使わない。"
        },
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるときは、「チェバの定理」はほとんど使わない。"
        }
      ]
    },
    {
      "entry": "intersection.y0",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "問題文に「角の二等分線」があるときは、「$y=0$ とおく」はほとんど使わない。"
        },
        {
          "fragmentId": "w:t-length",
          "reason": "問題文に「長さ」があるときは、「$y=0$ とおく」はほとんど使わない。"
        }
      ]
    }
  ]
};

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
          "reason": "「長さ」があると、「辺の比に分ける」を使うことが多い（「角の二等分線」と「長さ」がある4問のうち3問）。「内心は角の二等分線の交点」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "length.pythag",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "「角の二等分線」があると、「辺の比に分ける」を使うことが多い（「長さ」と「角の二等分線」がある4問のうち3問）。「三平方の定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "length.power",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "「角の二等分線」があると、「辺の比に分ける」を使うことが多い（「長さ」と「角の二等分線」がある4問のうち3問）。「方べきの定理」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-intersection",
          "reason": "「交点」があると、「辺の比に分ける」などを使う（「長さ」と「交点」がある12問のうち4問）。「方べきの定理」を使ったのは1問だけ。"
        }
      ]
    },
    {
      "entry": "length.similar",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "「角の二等分線」があると、「辺の比に分ける」を使うことが多い（「長さ」と「角の二等分線」がある4問のうち3問）。「相似な三角形を見つける」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "intersection.simultaneous",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "「交点」と「角の二等分線」がある6問では、「連立して解く」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-length",
          "reason": "「交点」と「長さ」がある12問のうち、「連立して解く」を使ったのは1問だけ。"
        }
      ]
    },
    {
      "entry": "intersection.menelaus",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "「交点」と「角の二等分線」がある6問では、「メネラウスの定理」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「連立して解く」などを使う（「交点」と「長さ」がある12問のうち1問）。「メネラウスの定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "intersection.ceva",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "「交点」と「角の二等分線」がある6問では、「チェバの定理」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「連立して解く」などを使う（「交点」と「長さ」がある12問のうち1問）。「チェバの定理」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "intersection.y0",
      "rejectedBy": [
        {
          "fragmentId": "w:t-bisector",
          "reason": "「交点」と「角の二等分線」がある6問では、「$y=0$ とおく」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-length",
          "reason": "「長さ」があると、「連立して解く」などを使う（「交点」と「長さ」がある12問のうち1問）。「$y=0$ とおく」を使った問題はない。"
        }
      ]
    }
  ]
};

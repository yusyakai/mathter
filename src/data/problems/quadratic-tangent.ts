import type { Problem } from "../../types";

export const tangent: Problem = {
  "id": "quadratic-tangent",
  "title": "グラフがx軸と接する条件",
  "unit": "数学Ⅰ 2次関数",
  "segments": [
    {
      "text": "2次関数",
      "fragmentId": "f4"
    },
    {
      "text": " "
    },
    {
      "text": "$y=x^2-2kx+k+2$",
      "fragmentId": "f1"
    },
    {
      "text": " のグラフが "
    },
    {
      "text": "$x$ 軸と接する",
      "fragmentId": "f2"
    },
    {
      "text": " とき、"
    },
    {
      "text": "定数 $k$ の値",
      "fragmentId": "f3"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f2",
      "priority": 1,
      "term": "t-touch"
    },
    {
      "id": "f3",
      "priority": 2,
      "term": "t-param"
    },
    {
      "id": "f4",
      "priority": 3,
      "term": "t-quadfn"
    },
    {
      "id": "f1",
      "priority": 4
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f2",
      "patternId": "tangent",
      "title": "共有点が1個",
      "detail": "$x$ 軸と接する ＝ 共有点がちょうど1個。$y=0$ となる $x$ がちょうど1つ（重解）。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "discriminant",
      "title": "判別式 $D$",
      "detail": "$x$ 軸との共有点の個数は、$y=0$ とおいた2次方程式の実数解の個数と同じ。判別式 $D$ の符号で分かる。"
    },
    {
      "id": "a3",
      "fragmentId": "f1",
      "patternId": "half-discriminant",
      "title": "$\\dfrac{D}{4}$ を使う",
      "detail": "$x$ の係数が $2b'$ の形（偶数）のときは、$\\dfrac{D}{4}=b'^2-ac$ で計算すると楽。符号は $D$ と同じ。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "condition-equation",
      "title": "文字の方程式にする",
      "detail": "求めるのは定数の値。条件を、その文字だけの方程式に直せば解ける。"
    },
    {
      "id": "x2",
      "fragmentId": "f3",
      "title": "範囲を求める",
      "detail": "不等式を解いて、値の範囲を答える。",
      "rejectedBy": [
        {
          "fragmentId": "f2",
          "reason": "接するのは $D=0$ のときだけ。範囲ではなく、値になる。"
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
      "title": "$D=0$",
      "detail": "接する ⇔ 共有点が1個 ⇔ 実数解が1個（重解） ⇔ 判別式が $0$。",
      "graph": {
        "expr": "x^2-2kx+k+2",
        "param": {
          "name": "k",
          "min": -2,
          "max": 3,
          "value": 0.5
        },
        "xMin": -4,
        "xMax": 6,
        "yMin": -4,
        "yMax": 10
      }
    },
    {
      "id": "c2",
      "from": [
        "a3",
        "a4"
      ],
      "title": "$\\dfrac{D}{4}$ を $k$ で表す",
      "detail": "$\\dfrac{D}{4}=k^2-k-2$。$\\dfrac{D}{4}=0$ は $k$ の2次方程式になる。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "2次方程式 $x^2-2kx+k+2=0$ の判別式を $D$ とする。",
      "fromFragments": [
        "f4",
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a2"
      ]
    },
    {
      "id": "s2",
      "text": "グラフが $x$ 軸と接するのは $D=0$ のときである。",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a1",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "$\\dfrac{D}{4}=(-k)^2-(k+2)=k^2-k-2$",
      "fromFragments": [
        "f1"
      ],
      "fromThoughts": [
        "a3",
        "c2"
      ]
    },
    {
      "id": "s4",
      "text": "$k^2-k-2=0$ より $(k-2)(k+1)=0$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a4",
        "c2"
      ]
    },
    {
      "id": "s5",
      "text": "よって $k=-1,\\ 2$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a4"
      ]
    }
  ],
  "lexSettings": [
    {
      "entry": "touch.two-circles",
      "rejectedBy": [
        {
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「重解（$D=0$）」を使うことが多い（「接する」と「定数（$a$ など）」がある4問のうち4問）。「中心間の距離と半径」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "touch.tangent-radius",
      "rejectedBy": [
        {
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「重解（$D=0$）」を使うことが多い（「接する」と「定数（$a$ など）」がある4問のうち4問）。「接線は半径に垂直」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "touch.tangent-slope",
      "rejectedBy": [
        {
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「重解（$D=0$）」を使うことが多い（「接する」と「定数（$a$ など）」がある4問のうち4問）。「接線の傾き＝微分係数」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "param.axis-cases",
      "rejectedBy": [
        {
          "fragmentId": "w:t-touch",
          "reason": "「接する」があると、「文字の方程式・不等式にする」を使うことが多い（「定数（$a$ など）」と「接する」がある4問のうち2問）。「軸と区間の位置で場合分け」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "param.cases",
      "rejectedBy": [
        {
          "fragmentId": "w:t-touch",
          "reason": "「接する」があると、「文字の方程式・不等式にする」を使うことが多い（「定数（$a$ など）」と「接する」がある4問のうち2問）。「係数の符号で場合分け」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-quadfn",
          "reason": "「2次関数」があると、「文字でグラフが動く」を使うことが多い（「定数（$a$ など）」と「2次関数」がある8問のうち4問）。「係数の符号で場合分け」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "quadfn.graph",
      "rejectedBy": [
        {
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「平方完成」を使うことが多い（「2次関数」と「定数（$a$ など）」がある8問のうち5問）。「グラフをかく」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "quadfn.formula",
      "rejectedBy": [
        {
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「平方完成」を使うことが多い（「2次関数」と「定数（$a$ など）」がある8問のうち5問）。「解の公式」を使った問題はない。"
        }
      ]
    }
  ]
};

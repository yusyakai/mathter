import type { Problem } from "../../types";

export const vertexPoint: Problem = {
  "id": "quadratic-vertex-point",
  "title": "頂点と通る点から2次関数を決める",
  "unit": "数学Ⅰ 2次関数",
  "segments": [
    {
      "text": "グラフの "
    },
    {
      "text": "頂点が点 $(1,\\,-2)$",
      "fragmentId": "f1"
    },
    {
      "text": " で、"
    },
    {
      "text": "点 $(3,\\,6)$ を通る",
      "fragmentId": "f2"
    },
    {
      "text": " "
    },
    {
      "text": "2次関数を求めよ",
      "fragmentId": "f3"
    },
    {
      "text": "。"
    }
  ],
  "fragments": [
    {
      "id": "f1",
      "priority": 1
    },
    {
      "id": "f2",
      "priority": 2
    },
    {
      "id": "f3",
      "priority": 3
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "vertex-form",
      "title": "$y=a(x-p)^2+q$ とおく",
      "detail": "頂点が分かっているときの形。頂点が $(1,\\,-2)$ なので $y=a(x-1)^2-2$ とおける。分からないのは $a$ だけ。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "substitute-point",
      "title": "座標を代入",
      "detail": "点を通る ＝ その座標を式に入れると成り立つ。$x=3$，$y=6$ を入れると、$a$ の方程式ができる。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "patternId": "set-unknown",
      "title": "係数を文字でおく",
      "detail": "式を求める問題では、分からない係数を文字でおく。文字が少なくなる形を選ぶ。条件の数だけ文字が決まる。"
    },
    {
      "id": "x1",
      "fragmentId": "f3",
      "title": "$y=ax^2+bx+c$ とおく",
      "detail": "2次関数の一般形。文字が3つある。",
      "rejectedBy": [
        {
          "fragmentId": "f1",
          "reason": "頂点が分かっているので、文字が少ない $y=a(x-p)^2+q$ の形のほうが楽。"
        }
      ]
    },
    {
      "id": "x2",
      "fragmentId": "f2",
      "title": "接線",
      "detail": "グラフに1点で触れる直線。",
      "rejectedBy": [
        {
          "fragmentId": "f3",
          "reason": "求めるのは2次関数の式。点を通るだけで、接しているわけではない。"
        }
      ]
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a3",
        "a1"
      ],
      "title": "$y=a(x-1)^2-2$ とおく",
      "detail": "頂点の条件を使い切った形。文字は $a$ の1つだけなので、残りの条件1つで $a$ が決まる。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1",
        "a1"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "a2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "頂点が点 $(1,\\,-2)$ であるから、求める2次関数は $y=a(x-1)^2-2$ とおける。",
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
      "text": "グラフが点 $(3,\\,6)$ を通るから $6=a(3-1)^2-2$",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a2"
      ]
    },
    {
      "id": "s3",
      "text": "これを解いて $a=2$",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a2"
      ]
    },
    {
      "id": "s4",
      "text": "よって $y=2(x-1)^2-2$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "c1"
      ]
    }
  ]
};

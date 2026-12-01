import type { Problem } from "../../types";

export const movingDomain: Problem = {
  "id": "quadratic-moving-domain",
  "title": "定義域が動く2次関数の最小値",
  "unit": "数学Ⅰ 2次関数",
  "segments": [
    {
      "text": "$a>0$ とする。2次関数 "
    },
    {
      "text": "$y=x^2-2x+3$",
      "fragmentId": "f1"
    },
    {
      "text": " （"
    },
    {
      "text": "$0\\le x\\le a$",
      "fragmentId": "f2"
    },
    {
      "text": "）の "
    },
    {
      "text": "最小値",
      "fragmentId": "f3"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f3",
      "priority": 1
    },
    {
      "id": "f1",
      "priority": 2
    },
    {
      "id": "f2",
      "priority": 3
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "complete-square",
      "title": "平方完成",
      "detail": "平方完成すると、頂点と軸が分かる。$y=(x-1)^2+2$ なので、頂点は $(1,\\,2)$、軸は $x=1$。式に文字がないので、グラフは動かない。"
    },
    {
      "id": "a2",
      "fragmentId": "f1",
      "patternId": "convex",
      "title": "下に凸",
      "detail": "$x^2$ の係数が正なので、グラフは下に凸。頂点が一番低い。"
    },
    {
      "id": "a3",
      "fragmentId": "f2",
      "patternId": "domain-moves",
      "title": "右端 $x=a$ が動く",
      "detail": "定義域に文字があるので、区間のほうが動く。左端は $x=0$ のまま、右端 $x=a$ だけが動く。$a$ が小さいと頂点まで届かない。",
      "graph": {
        "expr": "x^2-2x+3",
        "param": {
          "name": "a",
          "min": 0.2,
          "max": 3,
          "value": 0.6
        },
        "xMin": -1,
        "xMax": 4,
        "yMin": 0,
        "yMax": 8,
        "domain": [
          "0",
          "a"
        ]
      }
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "extreme-candidates",
      "title": "頂点か端点",
      "detail": "最小値の候補は頂点か端点。頂点が使えるかどうかを、まず確かめる。"
    },
    {
      "id": "x1",
      "fragmentId": "f3",
      "title": "微分",
      "detail": "関数の最大・最小を調べる道具。",
      "rejectedBy": [
        {
          "fragmentId": "f1",
          "reason": "2次関数なので、微分しなくても平方完成で頂点が分かる。"
        }
      ]
    },
    {
      "id": "x2",
      "fragmentId": "f3",
      "title": "存在しない",
      "detail": "最小値がないこともある。",
      "rejectedBy": [
        {
          "fragmentId": "f2",
          "reason": "$a>0$ で、端を含む区間 $0\\le x\\le a$ なので、最小値は必ずある。"
        }
      ]
    },
    {
      "id": "x3",
      "fragmentId": "f2",
      "title": "$a$ の値を求める",
      "detail": "文字の値を方程式で決める。",
      "rejectedBy": [
        {
          "fragmentId": "f3",
          "reason": "求めるのは最小値。$a$ の値は決めず、$a$ で場合分けする。"
        }
      ]
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a2",
        "a4"
      ],
      "title": "頂点か、軸に近い端点",
      "detail": "下に凸なので、頂点が定義域に入っていれば頂点で最小。入っていなければ、軸に一番近い端点が最も低い。"
    },
    {
      "id": "c2",
      "from": [
        "a3",
        "c1"
      ],
      "title": "軸が区間に入るかで場合分け",
      "detail": "軸 $x=1$ が区間 $0\\le x\\le a$ に入るかどうかで分ける。右端 $a$ が $1$ に届かない（$a<1$）か、届く（$a\\ge 1$）か。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "a1"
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
      "text": "$y=(x-1)^2+2$ と変形できる。グラフは下に凸の放物線で、軸は $x=1$、頂点は $(1,\\,2)$。",
      "fromFragments": [
        "f1"
      ],
      "fromThoughts": [
        "a1",
        "a2"
      ]
    },
    {
      "id": "s2",
      "text": "軸 $x=1$ が定義域 $0\\le x\\le a$ に含まれるかどうかで場合分けする。",
      "fromFragments": [
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "a3",
        "a4",
        "c1",
        "c2"
      ]
    },
    {
      "id": "s3",
      "text": "(i) $0<a<1$ のとき　$x=a$ で最小値 $a^2-2a+3$",
      "fromFragments": [
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "c2"
      ]
    },
    {
      "id": "s4",
      "text": "(ii) $a\\ge 1$ のとき　$x=1$ で最小値 $2$",
      "fromFragments": [
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "c2"
      ]
    }
  ]
};

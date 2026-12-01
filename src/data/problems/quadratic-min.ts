import type { Problem } from "../../types";

export const quadraticMin: Problem = {
  "id": "quadratic-min",
  "title": "文字を含む2次関数の最小値",
  "unit": "数学Ⅰ 2次関数",
  "segments": [
    {
      "text": "2次関数",
      "fragmentId": "f1"
    },
    {
      "text": " "
    },
    {
      "text": "$y=x^2-2ax+3$",
      "fragmentId": "f2"
    },
    {
      "text": " の "
    },
    {
      "text": "$0\\le x\\le 2$",
      "fragmentId": "f3"
    },
    {
      "text": " における "
    },
    {
      "text": "最小値",
      "fragmentId": "f4"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f4",
      "priority": 1
    },
    {
      "id": "f1",
      "priority": 2
    },
    {
      "id": "f2",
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
      "patternId": "complete-square",
      "fragmentId": "f1",
      "title": "平方完成",
      "detail": "2次関数は $y=(x-p)^2+q$ の形にすると、頂点 $(p,\\,q)$ と軸 $x=p$ が読み取れる。最大・最小の問題はまずここから。"
    },
    {
      "id": "a2",
      "patternId": "draw-graph",
      "fragmentId": "f1",
      "title": "グラフをかく",
      "detail": "式だけで考えず、放物線と定義域を図にする。最大・最小は「グラフの一番高い所・低い所」を見る問題。"
    },
    {
      "id": "a3",
      "patternId": "convex",
      "fragmentId": "f2",
      "title": "下に凸",
      "detail": "$x^2$ の係数は $1>0$ なので、グラフは下に凸。頂点が一番低く、軸から離れるほど $y$ は大きくなる。"
    },
    {
      "id": "a4",
      "patternId": "param-moves",
      "fragmentId": "f2",
      "title": "$a$ でグラフが動く",
      "detail": "式に文字 $a$ を含む。$a$ の値が決まっていないので、グラフは1つに決まらない。「$a$ によって何が動くのか」を調べる必要がある。"
    },
    {
      "id": "a5",
      "patternId": "domain-ends",
      "fragmentId": "f3",
      "title": "端点 $x=0,\\ 2$",
      "detail": "定義域に制限があるので、グラフの一部分しか使えない。最大・最小は頂点だけでなく、端点 $x=0$ や $x=2$ でとることがある。"
    },
    {
      "id": "a6",
      "patternId": "extreme-candidates",
      "fragmentId": "f4",
      "title": "頂点か端点",
      "detail": "2次関数の最小値の候補は、頂点と定義域の端点しかない。どれが一番低いかを判断すればよい。"
    },
    {
      "id": "x1",
      "fragmentId": "f4",
      "title": "微分",
      "detail": "関数の最大・最小を調べる道具。増え方・減り方から、どこで一番小さくなるかが分かる。",
      "rejectedBy": [
        {
          "fragmentId": "f1",
          "reason": "2次関数なら、微分しなくても平方完成で頂点が分かる。"
        }
      ]
    },
    {
      "id": "x2",
      "fragmentId": "f4",
      "title": "存在しない",
      "detail": "最小値がないこともある。たとえば端を含まない範囲や、どこまでも下がるグラフ。",
      "rejectedBy": [
        {
          "fragmentId": "f3",
          "reason": "定義域 $0\\le x\\le 2$ は端を含んで区切られているので、最小値は必ずある。"
        }
      ]
    },
    {
      "id": "x3",
      "fragmentId": "f4",
      "title": "相加平均・相乗平均",
      "detail": "正の数の和と積の関係から、和の最小値を求める方法。",
      "rejectedBy": [
        {
          "fragmentId": "f1",
          "reason": "和と積の形ではなく2次関数なので、使わない。"
        }
      ]
    },
    {
      "id": "x4",
      "fragmentId": "f1",
      "title": "解の公式",
      "detail": "$ax^2+bx+c=0$ の解を求める公式。",
      "rejectedBy": [
        {
          "fragmentId": "f4",
          "reason": "方程式を解く問題ではなく、最小値を求める問題。"
        }
      ]
    },
    {
      "id": "x5",
      "fragmentId": "f2",
      "title": "因数分解",
      "detail": "式を積の形にする。$=0$ の解を求めるときに役立つ。",
      "rejectedBy": [
        {
          "fragmentId": "f4",
          "reason": "最小値を調べるなら、因数分解より平方完成のほうが役に立つ。"
        }
      ]
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a1",
        "a4"
      ],
      "title": "軸 $x=a$ が動く",
      "detail": "平方完成すると $y=(x-a)^2-a^2+3$。軸は $x=a$、頂点は $(a,\\,-a^2+3)$。$a$ が変わると、放物線が左右に動く。",
      "graph": {
        "expr": "x^2-2ax+3",
        "param": {
          "name": "a",
          "min": -1,
          "max": 3,
          "value": 1
        },
        "xMin": -2.5,
        "xMax": 4.5,
        "yMin": -7,
        "yMax": 12,
        "domain": [
          "0",
          "2"
        ]
      }
    },
    {
      "id": "c2",
      "from": [
        "a3",
        "a6"
      ],
      "title": "頂点か、軸に近い端点",
      "detail": "下に凸なので、頂点が定義域の中にあれば頂点で最小。頂点が定義域の外にあるなら、軸に近いほうの端点が一番低い。"
    },
    {
      "id": "c3",
      "from": [
        "a2",
        "a5"
      ],
      "title": "軸の位置で場合分け",
      "detail": "放物線を定義域 $0\\le x\\le 2$ に重ねてかくと、軸が区間の左・中・右のどこにあるかで、一番低い点が変わる。この位置関係で場合分けする。"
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
        "c3"
      ]
    },
    {
      "id": "k3",
      "thoughts": [
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "$y=(x-a)^2-a^2+3$ と変形できるから、グラフは下に凸の放物線で、軸は直線 $x=a$ である。",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a1",
        "a3",
        "c1"
      ]
    },
    {
      "id": "s2",
      "text": "軸 $x=a$ と定義域 $0\\le x\\le 2$ の位置関係で場合分けする。",
      "fromFragments": [
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "a2",
        "a5",
        "c3"
      ]
    },
    {
      "id": "s3",
      "text": "(i) $a<0$ のとき　$x=0$ で最小値 $3$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "a6",
        "c2"
      ]
    },
    {
      "id": "s4",
      "text": "(ii) $0\\le a\\le 2$ のとき　$x=a$ で最小値 $-a^2+3$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "a6",
        "c2"
      ]
    },
    {
      "id": "s5",
      "text": "(iii) $a>2$ のとき　$x=2$ で最小値 $-4a+7$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "a6",
        "c2"
      ]
    }
  ]
};

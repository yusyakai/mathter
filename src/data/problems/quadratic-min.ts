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
      "priority": 1,
      "term": "t-maxmin"
    },
    {
      "id": "f1",
      "priority": 2,
      "term": "t-quadfn"
    },
    {
      "id": "f2",
      "priority": 3,
      "term": "t-param"
    },
    {
      "id": "f3",
      "priority": 4,
      "term": "t-domain"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "patternId": "complete-square",
      "fragmentId": "f1",
      "title": "平方完成",
      "detail": "$y=(x-p)^2+q$ のような形にすると、頂点 $(p,\\,q)$ と軸 $x=p$ が分かる。最大・最小の問題はまずここから。"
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
      "title": "凸の向き",
      "detail": "$x^2$ の係数が正なら下に凸（頂点が一番低い）、負なら上に凸（頂点が一番高い）。軸から離れるほど、頂点から遠ざかる。"
    },
    {
      "id": "a4",
      "patternId": "param-moves",
      "fragmentId": "f2",
      "title": "文字でグラフが動く",
      "detail": "式に文字（定数）を含むと、その値でグラフが動き、1つに決まらない。文字によって何が動くのか（軸か、頂点の高さか）を調べる。"
    },
    {
      "id": "a5",
      "patternId": "domain-ends",
      "fragmentId": "f3",
      "title": "端点も候補",
      "detail": "定義域に制限があると、グラフの一部分しか使えない。最大・最小は頂点だけでなく、端点でとることもある。"
    },
    {
      "id": "a6",
      "patternId": "extreme-candidates",
      "fragmentId": "f4",
      "title": "頂点か端点",
      "detail": "2次関数の最小値の候補は、頂点と定義域の端点しかない。どれが一番低いかを判断すればよい。"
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
  ],
  "lexSettings": [
    {
      "entry": "maxmin.one-var",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "問題文に「2次関数」があるので、「平方完成」で考えられる。「1つの文字で表す」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "問題文に「定数（$a$ など）」があるので、「頂点か端点」で考えられる。「1つの文字で表す」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "問題文に「定義域（$a\\le x\\le b$）」があるので、「平方完成」で考えられる。「1つの文字で表す」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "maxmin.amgm",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "問題文に「2次関数」があるので、「平方完成」で考えられる。「相加平均・相乗平均」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "問題文に「定数（$a$ など）」があるので、「頂点か端点」で考えられる。「相加平均・相乗平均」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "問題文に「定義域（$a\\le x\\le b$）」があるので、「平方完成」で考えられる。「相加平均・相乗平均」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "maxmin.no-extreme",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "問題文に「2次関数」があるので、「平方完成」で考えられる。「存在しないこともある」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "問題文に「定数（$a$ など）」があるので、「頂点か端点」で考えられる。「存在しないこともある」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "問題文に「定義域（$a\\le x\\le b$）」があるので、「平方完成」で考えられる。「存在しないこともある」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "maxmin.derivative",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "問題文に「2次関数」があるので、「平方完成」で考えられる。「微分（増減を調べる）」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "問題文に「定数（$a$ など）」があるので、「頂点か端点」で考えられる。「微分（増減を調べる）」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "maxmin.maxle",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "問題文に「2次関数」があるので、「平方完成」で考えられる。「（$k$ 以下）−（$k-1$ 以下）」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "問題文に「定数（$a$ など）」があるので、「頂点か端点」で考えられる。「（$k$ 以下）−（$k-1$ 以下）」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "問題文に「定義域（$a\\le x\\le b$）」があるので、「平方完成」で考えられる。「（$k$ 以下）−（$k-1$ 以下）」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "maxmin.replace",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "問題文に「2次関数」があるので、「平方完成」で考えられる。「置きかえて2次関数にする」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "問題文に「定数（$a$ など）」があるので、「頂点か端点」で考えられる。「置きかえて2次関数にする」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "問題文に「定義域（$a\\le x\\le b$）」があるので、「平方完成」で考えられる。「置きかえて2次関数にする」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "quadfn.formula",
      "rejectedBy": [
        {
          "fragmentId": "w:t-maxmin",
          "reason": "問題文に「最小値」があるので、「平方完成」で考えられる。「解の公式」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "問題文に「定数（$a$ など）」があるので、「平方完成」で考えられる。「解の公式」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "問題文に「定義域（$a\\le x\\le b$）」があるので、「平方完成」で考えられる。「解の公式」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "param.cases",
      "rejectedBy": [
        {
          "fragmentId": "w:t-maxmin",
          "reason": "問題文に「最小値」があるので、「軸と区間の位置で場合分け」で考えられる。「係数の符号で場合分け」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-quadfn",
          "reason": "問題文に「2次関数」があるときは、「文字でグラフが動く」などで考えることが多い。「係数の符号で場合分け」はほとんど使わない。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "問題文に「定義域（$a\\le x\\le b$）」があるので、「軸と区間の位置で場合分け」で考えられる。「係数の符号で場合分け」は使わなくてよい。"
        }
      ]
    },
    {
      "entry": "domain.domain-moves",
      "rejectedBy": [
        {
          "fragmentId": "w:t-maxmin",
          "reason": "問題文に「最小値」があるので、「頂点か端点」で考えられる。「区間の端が動く」は使わなくてよい。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "問題文に「定数（$a$ など）」があるので、「頂点か端点」で考えられる。「区間の端が動く」は使わなくてよい。"
        }
      ]
    }
  ]
};

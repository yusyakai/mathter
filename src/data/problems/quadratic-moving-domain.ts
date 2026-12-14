import type { Problem } from "../../types";

export const movingDomain: Problem = {
  "id": "quadratic-moving-domain",
  "title": "定義域が動く2次関数の最小値",
  "unit": "数学Ⅰ 2次関数",
  "segments": [
    {
      "text": "$a>0$ とする。"
    },
    {
      "text": "2次関数",
      "fragmentId": "f4"
    },
    {
      "text": " "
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
      "priority": 1,
      "term": "t-maxmin"
    },
    {
      "id": "f4",
      "priority": 2,
      "term": "t-quadfn"
    },
    {
      "id": "f1",
      "priority": 3
    },
    {
      "id": "f2",
      "priority": 4,
      "term": "t-domain"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f4",
      "patternId": "complete-square",
      "title": "平方完成",
      "detail": "$y=(x-p)^2+q$ のような形にすると、頂点 $(p,\\,q)$ と軸 $x=p$ が分かる。最大・最小の問題はまずここから。"
    },
    {
      "id": "a2",
      "fragmentId": "f1",
      "patternId": "convex",
      "title": "凸の向き",
      "detail": "$x^2$ の係数が正なら下に凸（頂点が一番低い）、負なら上に凸（頂点が一番高い）。軸から離れるほど、頂点から遠ざかる。"
    },
    {
      "id": "a3",
      "fragmentId": "f2",
      "patternId": "domain-moves",
      "title": "区間の端が動く",
      "detail": "定義域に文字があると、グラフではなく区間のほうが動く。端が動くと、頂点が区間に入ったり入らなかったりする。",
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
        "f4",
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
  ],
  "lexSettings": [
    {
      "entry": "maxmin.one-var",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "「2次関数」があると、「平方完成」を使うことが多い（「最大値・最小値」と「2次関数」がある12問のうち11問）。「1つの文字で表す」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "「定義域（$a\\le x\\le b$）」があると、「平方完成」を使うことが多い（「最大値・最小値」と「定義域（$a\\le x\\le b$）」がある14問のうち12問）。「1つの文字で表す」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "maxmin.amgm",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "「2次関数」があると、「平方完成」を使うことが多い（「最大値・最小値」と「2次関数」がある12問のうち11問）。「相加平均・相乗平均」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "「定義域（$a\\le x\\le b$）」があると、「平方完成」を使うことが多い（「最大値・最小値」と「定義域（$a\\le x\\le b$）」がある14問のうち12問）。「相加平均・相乗平均」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "maxmin.no-extreme",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "「2次関数」があると、「平方完成」を使うことが多い（「最大値・最小値」と「2次関数」がある12問のうち11問）。「存在しないこともある」を使ったのは1問だけ。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "「定義域（$a\\le x\\le b$）」があると、「平方完成」を使うことが多い（「最大値・最小値」と「定義域（$a\\le x\\le b$）」がある14問のうち12問）。「存在しないこともある」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "maxmin.derivative",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "「2次関数」があると、「平方完成」を使うことが多い（「最大値・最小値」と「2次関数」がある12問のうち11問）。「微分（増減を調べる）」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "maxmin.maxle",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "「2次関数」があると、「平方完成」を使うことが多い（「最大値・最小値」と「2次関数」がある12問のうち11問）。「（$k$ 以下）−（$k-1$ 以下）」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "「定義域（$a\\le x\\le b$）」があると、「平方完成」を使うことが多い（「最大値・最小値」と「定義域（$a\\le x\\le b$）」がある14問のうち12問）。「（$k$ 以下）−（$k-1$ 以下）」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "maxmin.replace",
      "rejectedBy": [
        {
          "fragmentId": "w:t-quadfn",
          "reason": "「2次関数」があると、「平方完成」を使うことが多い（「最大値・最小値」と「2次関数」がある12問のうち11問）。「置きかえて2次関数にする」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "「定義域（$a\\le x\\le b$）」があると、「平方完成」を使うことが多い（「最大値・最小値」と「定義域（$a\\le x\\le b$）」がある14問のうち12問）。「置きかえて2次関数にする」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "quadfn.formula",
      "rejectedBy": [
        {
          "fragmentId": "w:t-maxmin",
          "reason": "「最大値・最小値」があると、「平方完成」を使うことが多い（「2次関数」と「最大値・最小値」がある12問のうち11問）。「解の公式」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "「定義域（$a\\le x\\le b$）」があると、「平方完成」を使うことが多い（「2次関数」と「定義域（$a\\le x\\le b$）」がある10問のうち10問）。「解の公式」を使った問題はない。"
        }
      ]
    }
  ]
};

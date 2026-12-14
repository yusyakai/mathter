import type { Problem } from "../../types";

export const axisMax: Problem = {
  "id": "quadratic-axis-max",
  "title": "文字を含む2次関数の最大値",
  "unit": "数学Ⅰ 2次関数",
  "segments": [
    {
      "text": "$a$ は定数",
      "fragmentId": "f1"
    },
    {
      "text": "とする。"
    },
    {
      "text": "2次関数",
      "fragmentId": "f5"
    },
    {
      "text": " "
    },
    {
      "text": "$y=x^2-2ax$",
      "fragmentId": "f2"
    },
    {
      "text": " （"
    },
    {
      "text": "$0\\le x\\le 2$",
      "fragmentId": "f3"
    },
    {
      "text": "）の "
    },
    {
      "text": "最大値",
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
      "id": "f5",
      "priority": 2,
      "term": "t-quadfn"
    },
    {
      "id": "f2",
      "priority": 3
    },
    {
      "id": "f1",
      "priority": 4,
      "term": "t-param"
    },
    {
      "id": "f3",
      "priority": 5,
      "term": "t-domain"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "param-moves",
      "title": "文字でグラフが動く",
      "detail": "式に文字（定数）を含むと、その値でグラフが動き、1つに決まらない。文字によって何が動くのか（軸か、頂点の高さか）を調べる。"
    },
    {
      "id": "a2",
      "fragmentId": "f5",
      "patternId": "complete-square",
      "title": "平方完成",
      "detail": "$y=(x-p)^2+q$ のような形にすると、頂点 $(p,\\,q)$ と軸 $x=p$ が分かる。最大・最小の問題はまずここから。"
    },
    {
      "id": "a3",
      "fragmentId": "f2",
      "patternId": "convex",
      "title": "凸の向き",
      "detail": "$x^2$ の係数が正なら下に凸（頂点が一番低い）、負なら上に凸（頂点が一番高い）。軸から離れるほど、頂点から遠ざかる。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "domain-ends",
      "title": "端点も候補",
      "detail": "定義域に制限があると、グラフの一部分しか使えない。最大・最小は頂点だけでなく、端点でとることもある。"
    },
    {
      "id": "a5",
      "fragmentId": "f4",
      "patternId": "extreme-candidates",
      "title": "頂点か端点",
      "detail": "最大値の候補は頂点か端点。頂点と両端のうち、一番高い所を探す。"
    },
    {
      "id": "x3",
      "fragmentId": "f4",
      "title": "頂点で最大",
      "detail": "上に凸の放物線なら、頂点が一番高い。",
      "rejectedBy": [
        {
          "fragmentId": "f2",
          "reason": "$x^2$ の係数が正（下に凸）のとき、頂点は一番低い所。最大にはならない。"
        }
      ]
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a2",
        "a1"
      ],
      "title": "軸 $x=a$ が動く",
      "detail": "軸は $x=a$。$a$ が変わると放物線が左右に動き、どちらの端点が高いかが入れ替わる。",
      "graph": {
        "expr": "x^2-2ax",
        "param": {
          "name": "a",
          "min": -1,
          "max": 3,
          "value": 0.5
        },
        "xMin": -2,
        "xMax": 4,
        "yMin": -10,
        "yMax": 9,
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
        "a5"
      ],
      "title": "軸から遠い端点",
      "detail": "下に凸では頂点が一番低いので、最大値は頂点ではとらない。軸から遠い端点ほど高いので、最大値は軸から遠いほうの端点でとる。"
    },
    {
      "id": "c3",
      "from": [
        "c2",
        "a4"
      ],
      "title": "軸と中央 $x=1$ で場合分け",
      "detail": "どちらの端点が遠いかは、軸が区間のまん中 $x=1$ の左か右かで決まる。軸がまん中より左なら右端 $x=2$ が遠く、右なら左端 $x=0$ が遠い。まん中なら同じ高さ。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1",
        "a2"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c3"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "$y=(x-a)^2-a^2$ と変形できる。グラフは下に凸の放物線で、軸は $x=a$。",
      "fromFragments": [
        "f1",
        "f5",
        "f2"
      ],
      "fromThoughts": [
        "a1",
        "a2",
        "a3",
        "c1"
      ]
    },
    {
      "id": "s2",
      "text": "最大値は軸から遠いほうの端点でとるから、定義域の中央 $x=1$ と軸の位置関係で場合分けする。",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "a4",
        "a5",
        "c2",
        "c3"
      ]
    },
    {
      "id": "s3",
      "text": "(i) $a<1$ のとき　$x=2$ で最大値 $4-4a$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "c3"
      ]
    },
    {
      "id": "s4",
      "text": "(ii) $a=1$ のとき　$x=0,\\ 2$ で最大値 $0$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "c3"
      ]
    },
    {
      "id": "s5",
      "text": "(iii) $a>1$ のとき　$x=0$ で最大値 $0$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "c3"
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
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「頂点か端点」を使うことが多い（「最大値・最小値」と「定数（$a$ など）」がある4問のうち4問）。「1つの文字で表す」を使った問題はない。"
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
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「頂点か端点」を使うことが多い（「最大値・最小値」と「定数（$a$ など）」がある4問のうち4問）。「相加平均・相乗平均」を使った問題はない。"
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
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「頂点か端点」を使うことが多い（「最大値・最小値」と「定数（$a$ など）」がある4問のうち4問）。「存在しないこともある」を使った問題はない。"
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
        },
        {
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「頂点か端点」を使うことが多い（「最大値・最小値」と「定数（$a$ など）」がある4問のうち4問）。「微分（増減を調べる）」を使った問題はない。"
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
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「頂点か端点」を使うことが多い（「最大値・最小値」と「定数（$a$ など）」がある4問のうち4問）。「（$k$ 以下）−（$k-1$ 以下）」を使った問題はない。"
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
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「頂点か端点」を使うことが多い（「最大値・最小値」と「定数（$a$ など）」がある4問のうち4問）。「置きかえて2次関数にする」を使った問題はない。"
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
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「平方完成」を使うことが多い（「2次関数」と「定数（$a$ など）」がある8問のうち4問）。「解の公式」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "「定義域（$a\\le x\\le b$）」があると、「平方完成」を使うことが多い（「2次関数」と「定義域（$a\\le x\\le b$）」がある10問のうち10問）。「解の公式」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "param.cases",
      "rejectedBy": [
        {
          "fragmentId": "w:t-maxmin",
          "reason": "「最大値・最小値」があると、「軸と区間の位置で場合分け」を使うことが多い（「定数（$a$ など）」と「最大値・最小値」がある4問のうち3問）。「係数の符号で場合分け」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-quadfn",
          "reason": "「2次関数」があると、「文字の方程式・不等式にする」を使うことが多い（「定数（$a$ など）」と「2次関数」がある8問のうち5問）。「係数の符号で場合分け」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-domain",
          "reason": "「定義域（$a\\le x\\le b$）」があると、「軸と区間の位置で場合分け」を使うことが多い（「定数（$a$ など）」と「定義域（$a\\le x\\le b$）」がある4問のうち3問）。「係数の符号で場合分け」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "domain.domain-moves",
      "rejectedBy": [
        {
          "fragmentId": "w:t-maxmin",
          "reason": "「最大値・最小値」があると、「頂点か端点」を使うことが多い（「定義域（$a\\le x\\le b$）」と「最大値・最小値」がある14問のうち11問）。「区間の端が動く」を使ったのは2問だけ。"
        },
        {
          "fragmentId": "w:t-param",
          "reason": "「定数（$a$ など）」があると、「頂点か端点」を使うことが多い（「定義域（$a\\le x\\le b$）」と「定数（$a$ など）」がある4問のうち4問）。「区間の端が動く」を使った問題はない。"
        }
      ]
    }
  ]
};

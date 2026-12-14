import type { Problem } from "../../types";

export const atLeast: Problem = {
  "id": "probability-at-least",
  "title": "少なくとも1回出る確率",
  "unit": "数学Ａ 場合の数と確率",
  "segments": [
    {
      "text": "1個のさいころ",
      "fragmentId": "f1"
    },
    {
      "text": " を "
    },
    {
      "text": "3回続けて投げる",
      "fragmentId": "f2"
    },
    {
      "text": " とき、"
    },
    {
      "text": "少なくとも1回",
      "fragmentId": "f3"
    },
    {
      "text": " 6の目が出る "
    },
    {
      "text": "確率",
      "fragmentId": "f4"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f3",
      "priority": 1,
      "term": "t-atleast"
    },
    {
      "id": "f1",
      "priority": 2,
      "term": "t-dice"
    },
    {
      "id": "f2",
      "priority": 3,
      "term": "t-repeat"
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-prob"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f3",
      "patternId": "complement",
      "title": "余事象",
      "detail": "「少なくとも1回出る」の反対は「1回も出ない」。$1-(\\text{1回も出ない確率})$ で求める。"
    },
    {
      "id": "a2",
      "fragmentId": "f1",
      "title": "目は6通り",
      "detail": "1個のさいころの目は6通りで、どの目も同じ確率 $\\dfrac16$ で出る。ある目が出ない確率は $1-\\dfrac16$。"
    },
    {
      "id": "a3",
      "fragmentId": "f2",
      "patternId": "independent-product",
      "title": "各回の確率を掛ける",
      "detail": "前の回の結果は次の回に影響しない（独立）。続けて起こる確率は掛け算。"
    },
    {
      "id": "x1",
      "fragmentId": "f4",
      "title": "場合に分けて足す",
      "detail": "出る回数ごとに場合を分けて、それぞれの確率をたす。",
      "rejectedBy": [
        {
          "fragmentId": "f3",
          "reason": "場合が多くなる。反対の「1回も出ない」の1通りを考えるほうが早い。"
        }
      ]
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a2",
        "a3"
      ],
      "title": "3回とも6以外",
      "detail": "$\\left(\\dfrac56\\right)^3=\\dfrac{125}{216}$。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a1"
      ],
      "title": "1から引く",
      "detail": "$1-\\dfrac{125}{216}=\\dfrac{91}{216}$。"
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
        "c1",
        "a2",
        "a3"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "「少なくとも1回6が出る」の余事象は「3回とも6以外が出る」",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a1"
      ]
    },
    {
      "id": "s2",
      "text": "1回で6以外が出る確率は $\\dfrac56$ なので、3回とも6以外が出る確率は $\\left(\\dfrac56\\right)^3=\\dfrac{125}{216}$",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a2",
        "a3",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "求める確率は $1-\\dfrac{125}{216}=\\dfrac{91}{216}$",
      "fromFragments": [
        "f3",
        "f4"
      ],
      "fromThoughts": [
        "c2"
      ]
    }
  ],
  "lexSettings": [
    {
      "entry": "atleast.incl",
      "rejectedBy": [
        {
          "fragmentId": "w:t-prob",
          "reason": "「確率」があると、「余事象（〜でない方を引く）」を使うことが多い（「少なくとも」と「確率」がある3問のうち2問）。「重なりを1回引く」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "dice.list",
      "rejectedBy": [
        {
          "fragmentId": "w:t-repeat",
          "reason": "「〜回くり返す（反復試行）」があると、「確率を掛ける（独立）」を使うことが多い（「さいころ」と「〜回くり返す（反復試行）」がある5問のうち3問）。「表にする（$6\\times6$）」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "dice.repperm",
      "rejectedBy": [
        {
          "fragmentId": "w:t-repeat",
          "reason": "「〜回くり返す（反復試行）」があると、「確率を掛ける（独立）」を使うことが多い（「さいころ」と「〜回くり返す（反復試行）」がある5問のうち3問）。「$6^n$ 通り」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-prob",
          "reason": "「確率」があると、「確率を掛ける（独立）」を使うことが多い（「さいころ」と「確率」がある11問のうち7問）。「$6^n$ 通り」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "prob.prob-ratio",
      "rejectedBy": [
        {
          "fragmentId": "w:t-atleast",
          "reason": "「少なくとも」があると、「余事象（〜でない方を引く）」を使うことが多い（「確率」と「少なくとも」がある3問のうち2問）。「起こる場合の数÷全体」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-repeat",
          "reason": "「〜回くり返す（反復試行）」があると、「確率を掛ける（独立）」などを使う（「確率」と「〜回くり返す（反復試行）」がある7問のうち3問）。「起こる場合の数÷全体」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "prob.list",
      "rejectedBy": [
        {
          "fragmentId": "w:t-atleast",
          "reason": "「少なくとも」があると、「余事象（〜でない方を引く）」を使うことが多い（「確率」と「少なくとも」がある3問のうち2問）。「表や樹形図で書き出す」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-repeat",
          "reason": "「〜回くり返す（反復試行）」があると、「確率を掛ける（独立）」などを使う（「確率」と「〜回くり返す（反復試行）」がある7問のうち3問）。「表や樹形図で書き出す」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "prob.equal",
      "rejectedBy": [
        {
          "fragmentId": "w:t-atleast",
          "reason": "「少なくとも」があると、「余事象（〜でない方を引く）」を使うことが多い（「確率」と「少なくとも」がある3問のうち2問）。「同じものも区別して数える」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-dice",
          "reason": "「さいころ」があると、「確率を掛ける（独立）」を使うことが多い（「確率」と「さいころ」がある11問のうち7問）。「同じものも区別して数える」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-repeat",
          "reason": "「〜回くり返す（反復試行）」があると、「確率を掛ける（独立）」などを使う（「確率」と「〜回くり返す（反復試行）」がある7問のうち3問）。「同じものも区別して数える」を使った問題はない。"
        }
      ]
    }
  ]
};

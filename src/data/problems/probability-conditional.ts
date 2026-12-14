import type { Problem } from "../../types";

export const conditional: Problem = {
  "id": "probability-conditional",
  "title": "取り出した玉の条件付き確率",
  "unit": "数学Ａ 場合の数と確率",
  "segments": [
    {
      "text": "袋の中に "
    },
    {
      "text": "赤玉3個と白玉2個",
      "fragmentId": "f1"
    },
    {
      "text": " が入っている。この袋から "
    },
    {
      "text": "玉を1個ずつ2回、もとに戻さずに取り出す",
      "fragmentId": "f2"
    },
    {
      "text": "。"
    },
    {
      "text": "1回目が赤玉であったとき",
      "fragmentId": "f3"
    },
    {
      "text": "、2回目も赤玉である "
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
      "term": "t-cond"
    },
    {
      "id": "f2",
      "priority": 2,
      "term": "t-noreturn"
    },
    {
      "id": "f1",
      "priority": 3,
      "term": "t-ball"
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
      "fragmentId": "f1",
      "title": "全部で何個か",
      "detail": "色ごとの個数をたして、全部で何個あるかを確かめる。同じ色の玉も区別して考える。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "without-replacement",
      "title": "戻さないので減る",
      "detail": "取った玉は袋に戻らないので、次は1個少ない中から取る。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "patternId": "condition-narrow",
      "title": "全体を A にしぼる",
      "detail": "条件（〜であったとき）が起きた場合だけを、全体と考え直す。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "title": "$P(A\\cap B)\\div P(A)$",
      "detail": "条件付き確率は $P_A(B)=\\dfrac{P(A\\cap B)}{P(A)}$。$A$ が起こる確率と、$A$ と $B$ がともに起こる確率から、割り算で求めることもできる。"
    },
    {
      "id": "x1",
      "fragmentId": "f4",
      "title": "ともに起こる確率",
      "detail": "$A$ と $B$ がともに起こる確率 $P(A\\cap B)$ を計算する。",
      "rejectedBy": [
        {
          "fragmentId": "f3",
          "reason": "「〜であったとき」なので、〜が起きた場合だけで考える。ともに起こる確率 $P(A\\cap B)$ とはちがう。"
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
      "title": "残りは4個",
      "detail": "1回目に1個取ったので、袋の中は4個になる。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a3"
      ],
      "title": "赤2個・白2個から1個",
      "detail": "1回目は赤だったので、残りは赤 $3-1=2$ 個、白 $2$ 個。赤を取る確率は $\\dfrac24$。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "a3"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c1",
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "1回目に赤玉を取ったあと、袋の中は赤玉2個・白玉2個の4個",
      "fromFragments": [
        "f1",
        "f2",
        "f3"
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
      "text": "その中から赤玉を取る確率なので $\\dfrac24=\\dfrac12$",
      "fromFragments": [
        "f4"
      ],
      "fromThoughts": [
        "c2"
      ]
    },
    {
      "id": "s3",
      "text": "（別の求め方）$\\dfrac{3}{10}\\div\\dfrac35=\\dfrac12$",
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
      "entry": "noreturn.comb",
      "rejectedBy": [
        {
          "fragmentId": "w:t-nth",
          "reason": "「〜回目（〜番目）」があると、「2回目は残りで考える」を使うことが多い（「戻さない」と「〜回目（〜番目）」がある4問のうち2問）。「組合せ ${}_n\\mathrm{C}_r$」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "noreturn.perm",
      "rejectedBy": [
        {
          "fragmentId": "w:t-prob",
          "reason": "「確率」があると、「2回目は残りで考える」を使うことが多い（「戻さない」と「確率」がある6問のうち4問）。「順列 ${}_n\\mathrm{P}_r$」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-nth",
          "reason": "「〜回目（〜番目）」があると、「2回目は残りで考える」を使うことが多い（「戻さない」と「〜回目（〜番目）」がある4問のうち2問）。「順列 ${}_n\\mathrm{P}_r$」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "prob.indep",
      "rejectedBy": [
        {
          "fragmentId": "w:t-noreturn",
          "reason": "「戻さない」があると、「起こる場合の数÷全体」などを使う（「確率」と「戻さない」がある6問のうち2問）。「確率を掛ける（独立）」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-nth",
          "reason": "「〜回目（〜番目）」があると、「起こる場合の数÷全体」などを使う（「確率」と「〜回目（〜番目）」がある8問のうち3問）。「確率を掛ける（独立）」を使ったのは1問だけ。"
        }
      ]
    },
    {
      "entry": "prob.complement",
      "rejectedBy": [
        {
          "fragmentId": "w:t-cond",
          "reason": "「〜であったとき（条件付き確率）」があると、「表や樹形図で書き出す」などを使う（「確率」と「〜であったとき（条件付き確率）」がある3問のうち1問）。「余事象（〜でない方を引く）」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-noreturn",
          "reason": "「戻さない」があると、「起こる場合の数÷全体」などを使う（「確率」と「戻さない」がある6問のうち2問）。「余事象（〜でない方を引く）」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-ball",
          "reason": "「玉（赤玉・白玉など）」があると、「起こる場合の数÷全体」などを使う（「確率」と「玉（赤玉・白玉など）」がある10問のうち3問）。「余事象（〜でない方を引く）」を使ったのは1問だけ。"
        },
        {
          "fragmentId": "w:t-nth",
          "reason": "「〜回目（〜番目）」があると、「起こる場合の数÷全体」などを使う（「確率」と「〜回目（〜番目）」がある8問のうち3問）。「余事象（〜でない方を引く）」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "nth.last",
      "rejectedBy": [
        {
          "fragmentId": "w:t-noreturn",
          "reason": "「戻さない」があると、「2回目は残りで考える」を使うことが多い（「〜回目（〜番目）」と「戻さない」がある4問のうち2問）。「最後の回が決まっている」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-ball",
          "reason": "「玉（赤玉・白玉など）」があると、「2回目は残りで考える」などを使う（「〜回目（〜番目）」と「玉（赤玉・白玉など）」がある3問のうち1問）。「最後の回が決まっている」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "nth.lottery",
      "rejectedBy": [
        {
          "fragmentId": "w:t-ball",
          "reason": "「玉（赤玉・白玉など）」があると、「2回目は残りで考える」などを使う（「〜回目（〜番目）」と「玉（赤玉・白玉など）」がある3問のうち1問）。「くじは順番によらない」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-prob",
          "reason": "「確率」があると、「最後の回が決まっている」などを使う（「〜回目（〜番目）」と「確率」がある8問のうち3問）。「くじは順番によらない」を使ったのは1問だけ。"
        }
      ]
    }
  ]
};

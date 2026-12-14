import type { Problem } from "../../types";

export const countAtLeast: Problem = {
  "id": "counting-at-least",
  "title": "女子を少なくとも1人選ぶ",
  "unit": "数学Ａ 場合の数と確率",
  "segments": [
    {
      "text": "男子4人、女子3人",
      "fragmentId": "f1"
    },
    {
      "text": " の中から "
    },
    {
      "text": "3人を選ぶ",
      "fragmentId": "f2"
    },
    {
      "text": "。"
    },
    {
      "text": "女子が少なくとも1人",
      "fragmentId": "f3"
    },
    {
      "text": " 入る選び方は "
    },
    {
      "text": "何通り",
      "fragmentId": "f4"
    },
    {
      "text": " あるか。"
    }
  ],
  "fragments": [
    {
      "id": "f3",
      "priority": 1,
      "term": "t-atleast"
    },
    {
      "id": "f2",
      "priority": 2,
      "term": "t-choose"
    },
    {
      "id": "f1",
      "priority": 3
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-ways"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f3",
      "patternId": "complement",
      "title": "全体から「1人もいない」を引く",
      "detail": "「少なくとも1人」の反対は「1人もいない」。全体の数から引く。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "combination",
      "title": "順番は関係ない",
      "detail": "選ぶだけで並べないので、組合せ ${}_n\\mathrm{C}_r$ で数える。"
    },
    {
      "id": "a3",
      "fragmentId": "f1",
      "title": "全部で何人か",
      "detail": "グループごとの人数をたして、全体の人数を確かめる。その全体から選ぶ。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "title": "場合に分けて足す",
      "detail": "「少なくとも1人」は、1人の場合・2人の場合・…に分けて、たしても求められる。"
    },
    {
      "id": "x1",
      "fragmentId": "f4",
      "patternId": "permutation",
      "title": "順列 ${}_n\\mathrm{P}_r$",
      "detail": "$n$ 人から $r$ 人を選んで、1列に並べる数。",
      "rejectedBy": [
        {
          "fragmentId": "f2",
          "reason": "選ぶだけなので、順番は区別しない。順列ではなく組合せで数える。"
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
      "title": "7人から3人を選ぶ",
      "detail": "${}_7\\mathrm{C}_3=\\dfrac{7\\cdot6\\cdot5}{3\\cdot2\\cdot1}=35$ 通り。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a1"
      ],
      "title": "35から全員男子を引く",
      "detail": "全員男子は ${}_4\\mathrm{C}_3=4$ 通り。$35-4=31$。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1",
        "a2",
        "a3"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "a1",
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "7人から3人を選ぶ方法は ${}_7\\mathrm{C}_3=35$ 通り",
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
      "id": "s2",
      "text": "そのうち女子が1人もいない（全員男子）のは ${}_4\\mathrm{C}_3=4$ 通り",
      "fromFragments": [
        "f1",
        "f3"
      ],
      "fromThoughts": [
        "a1"
      ]
    },
    {
      "id": "s3",
      "text": "よって $35-4=31$ 通り",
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
          "fragmentId": "w:t-ways",
          "reason": "「何通り」があると、「余事象（〜でない方を引く）」を使うことが多い（「少なくとも」と「何通り」がある4問のうち4問）。「重なりを1回引く」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "choose.repperm",
      "rejectedBy": [
        {
          "fragmentId": "w:t-ways",
          "reason": "「何通り」があると、「組合せ ${}_n\\mathrm{C}_r$」を使うことが多い（「選ぶ」と「何通り」がある14問のうち9問）。「重複順列 $n^r$」を使ったのは1問だけ。"
        }
      ]
    },
    {
      "entry": "choose.restrict",
      "rejectedBy": [
        {
          "fragmentId": "w:t-ways",
          "reason": "「何通り」があると、「組合せ ${}_n\\mathrm{C}_r$」を使うことが多い（「選ぶ」と「何通り」がある14問のうち9問）。「条件のある所から決める」を使ったのは1問だけ。"
        }
      ]
    },
    {
      "entry": "ways.product",
      "rejectedBy": [
        {
          "fragmentId": "w:t-atleast",
          "reason": "「少なくとも」があると、「余事象（〜でない方を引く）」を使うことが多い（「何通り」と「少なくとも」がある4問のうち4問）。「積の法則（順に決めて掛ける）」を使った問題はない。"
        }
      ]
    },
    {
      "entry": "ways.list",
      "rejectedBy": [
        {
          "fragmentId": "w:t-atleast",
          "reason": "「少なくとも」があると、「余事象（〜でない方を引く）」を使うことが多い（「何通り」と「少なくとも」がある4問のうち4問）。「書き出す（表・樹形図）」を使った問題はない。"
        },
        {
          "fragmentId": "w:t-choose",
          "reason": "「選ぶ」があると、「組合せ ${}_n\\mathrm{C}_r$」を使うことが多い（「何通り」と「選ぶ」がある14問のうち9問）。「書き出す（表・樹形図）」を使った問題はない。"
        }
      ]
    }
  ]
};

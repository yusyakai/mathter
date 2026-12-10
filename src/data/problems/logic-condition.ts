import type { Problem } from "../../types";

export const condition: Problem = {
  "id": "logic-condition",
  "title": "必要条件か十分条件か",
  "unit": "数学Ⅰ 集合と命題",
  "segments": [
    {
      "text": "$x$ は実数とする。"
    },
    {
      "text": "$x^2=4$",
      "fragmentId": "f1"
    },
    {
      "text": " は "
    },
    {
      "text": "$x=2$",
      "fragmentId": "f2"
    },
    {
      "text": " であるための "
    },
    {
      "text": "何条件か",
      "fragmentId": "f3"
    },
    {
      "text": "。「必要十分条件」「必要条件だが十分条件でない」「十分条件だが必要条件でない」「必要条件でも十分条件でもない」から選べ。"
    }
  ],
  "fragments": [
    {
      "id": "f3",
      "priority": 1,
      "term": "t-condition"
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
      "title": "$x=\\pm2$",
      "detail": "$x^2=4$ を解くと $x=2,\\ -2$。条件を満たす $x$ を全部出す。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "condition-set",
      "title": "集合で表す",
      "detail": "条件を満たす $x$ の集合にすると比べやすい。$x^2=4$ は $\\{2,\\,-2\\}$、$x=2$ は $\\{2\\}$。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "patternId": "condition-arrow",
      "title": "⇒ の向きを確かめる",
      "detail": "「$p\\Rightarrow q$」が真なら $p$ は十分条件、「$q\\Rightarrow p$」が真なら $p$ は必要条件。向きを2つとも調べる。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "counterexample",
      "title": "反例を探す",
      "detail": "偽であることは、成り立たない例を1つ挙げれば示せる。"
    },
    {
      "id": "x1",
      "fragmentId": "f1",
      "title": "$x=2$ と同じ",
      "detail": "2乗して4になる数は2。",
      "rejectedBy": [
        {
          "fragmentId": "f2",
          "reason": "$x=-2$ も $x^2=4$ を満たす。$x=2$ と同じではない。"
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
      "title": "反例は $x=-2$",
      "detail": "$x=-2$ は $x^2=4$ を満たすが、$x=2$ ではない。だから「$x^2=4\\Rightarrow x=2$」は偽。"
    },
    {
      "id": "c2",
      "from": [
        "a2",
        "a3"
      ],
      "title": "$\\{2\\}$ は $\\{2,\\,-2\\}$ に含まれる",
      "detail": "$x=2$ を満たす集合は、$x^2=4$ を満たす集合に含まれる。だから「$x=2\\Rightarrow x^2=4$」は真。"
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
      "text": "$x^2=4$ を解くと $x=\\pm2$",
      "fromFragments": [
        "f1"
      ],
      "fromThoughts": [
        "a1"
      ]
    },
    {
      "id": "s2",
      "text": "$x=-2$ は $x^2=4$ を満たすが $x=2$ でないので、「$x^2=4\\Rightarrow x=2$」は偽",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a4",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "$x=2$ ならば $x^2=4$ なので、「$x=2\\Rightarrow x^2=4$」は真",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a2",
        "c2"
      ]
    },
    {
      "id": "s4",
      "text": "よって、$x^2=4$ は $x=2$ であるための必要条件だが十分条件でない",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a3"
      ]
    }
  ]
};

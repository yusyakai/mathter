import type { Problem } from "../../types";

export const systemInequality: Problem = {
  "id": "numbers-system-inequality",
  "title": "連立不等式を満たす整数",
  "unit": "数学Ⅰ 数と式",
  "segments": [
    {
      "text": "連立不等式",
      "fragmentId": "f1"
    },
    {
      "text": " "
    },
    {
      "text": "$3x-2<2x+5$",
      "fragmentId": "f2"
    },
    {
      "text": "、"
    },
    {
      "text": "$5x+1\\ge 2x-8$",
      "fragmentId": "f3"
    },
    {
      "text": " を満たす "
    },
    {
      "text": "整数 $x$ の個数",
      "fragmentId": "f4"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f1",
      "priority": 1,
      "term": "t-simul-ineq"
    },
    {
      "id": "f2",
      "priority": 2
    },
    {
      "id": "f3",
      "priority": 3
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-int-count"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "common-part",
      "title": "共通部分を求める",
      "detail": "連立不等式の解は、どちらの不等式も満たす $x$ の範囲。2つの解が重なる部分。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "title": "移項して $x$ について解く",
      "detail": "$x$ の項を左辺に、数の項を右辺に集める。移項すると符号が変わる。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "title": "$x$ の係数で割る",
      "detail": "両辺を $x$ の係数で割る。正の数で割るときは不等号の向きはそのまま、負の数で割るときは向きが逆になる。"
    },
    {
      "id": "a4",
      "fragmentId": "f1",
      "title": "数直線で範囲を見る",
      "detail": "2つの解を数直線にかき、両方の線が重なる部分を読む。端が入るなら●、入らないなら○。"
    },
    {
      "id": "a5",
      "fragmentId": "f4",
      "patternId": "count-ends",
      "title": "端に注意して整数を数える",
      "detail": "「$<$」なら端は入らない、「$\\le$」なら入る。端の整数が入るかを先に決めてから数える。"
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a2",
        "a3"
      ],
      "title": "$x<7$ と $x\\ge-3$",
      "detail": "1つ目から $x<7$、2つ目から $x\\ge-3$。"
    },
    {
      "id": "c2",
      "from": [
        "a1",
        "a4"
      ],
      "title": "重なりを数直線で読む",
      "detail": "両方の範囲を数直線に重ねる。重なった部分だけが、連立不等式の解。"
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
        "c2",
        "a1",
        "a4"
      ]
    },
    {
      "id": "k3",
      "thoughts": [
        "a5"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "$3x-2<2x+5$ より $x<7$",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a2",
        "c1"
      ]
    },
    {
      "id": "s2",
      "text": "$5x+1\\ge 2x-8$ より $3x\\ge-9$、$x\\ge-3$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "a3",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "共通部分をとって $-3\\le x<7$",
      "fromFragments": [
        "f1"
      ],
      "fromThoughts": [
        "a1",
        "a4",
        "c2"
      ]
    },
    {
      "id": "s4",
      "text": "これを満たす整数は $-3,\\ -2,\\ \\dots,\\ 6$ の $10$ 個",
      "fromFragments": [
        "f4"
      ],
      "fromThoughts": [
        "a5"
      ]
    }
  ]
};

import type { Problem } from "../../types";

export const remainder: Problem = {
  "id": "integer-remainder",
  "title": "割った余りの計算",
  "unit": "数学Ａ 整数の性質",
  "segments": [
    {
      "text": "整数 $n$ を3で割ると2余り",
      "fragmentId": "f1"
    },
    {
      "text": "、"
    },
    {
      "text": "整数 $m$ を3で割ると1余る",
      "fragmentId": "f2"
    },
    {
      "text": "。このとき、"
    },
    {
      "text": "$n+2m$ を3で割った余り",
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
      "term": "t-remainder"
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
      "patternId": "remainder-form",
      "title": "$n=3k+2$ と表す",
      "detail": "3で割って2余る整数は、整数 $k$ を使って $3k+2$ と書ける。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "title": "$m=3l+1$ と表す",
      "detail": "3で割って1余る整数は、整数 $l$ を使って $3l+1$ と書ける。"
    },
    {
      "id": "a3",
      "fragmentId": "f3",
      "title": "3の倍数の部分は無視",
      "detail": "3の倍数の部分は、3で割ると余り $0$。余りには影響しない。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "remainder-only",
      "title": "余りだけで計算する",
      "detail": "$n+2m$ の余りは、$2+2\\times1=4$ を3で割った余りと同じ。"
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a1",
        "a2"
      ],
      "title": "$n+2m=3(k+2l)+4$",
      "detail": "$3k+2+2(3l+1)=3k+6l+4$。"
    },
    {
      "id": "c2",
      "from": [
        "c1",
        "a3"
      ],
      "title": "$4=3+1$ と直す",
      "detail": "余りは $0,1,2$ のどれか。$4$ は $3+1$ なので $3(k+2l+1)+1$ と書き直す。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1",
        "a1",
        "a2"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "a3",
        "c2"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "$n=3k+2$、$m=3l+1$（$k$、$l$ は整数）と表せる",
      "fromFragments": [
        "f1",
        "f2"
      ],
      "fromThoughts": [
        "a1",
        "a2"
      ]
    },
    {
      "id": "s2",
      "text": "$n+2m=3k+2+2(3l+1)=3(k+2l)+4=3(k+2l+1)+1$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "c1",
        "a3",
        "c2"
      ]
    },
    {
      "id": "s3",
      "text": "$k+2l+1$ は整数なので、余りは $1$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "c2"
      ]
    }
  ]
};

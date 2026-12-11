import type { Problem } from "../../types";

export const cosineArea: Problem = {
  "id": "trig-cosine-area",
  "title": "余弦定理と三角形の面積",
  "unit": "数学Ⅰ 図形と計量",
  "segments": [
    {
      "text": "$\\triangle ABC$ において、"
    },
    {
      "text": "$AB=5$、$CA=3$",
      "fragmentId": "f1"
    },
    {
      "text": "、"
    },
    {
      "text": "$\\angle A=120^\\circ$",
      "fragmentId": "f2"
    },
    {
      "text": " とする。"
    },
    {
      "text": "辺 $BC$ の長さ",
      "fragmentId": "f3"
    },
    {
      "text": " と "
    },
    {
      "text": "$\\triangle ABC$ の面積",
      "fragmentId": "f4"
    },
    {
      "text": " を求めよ。"
    }
  ],
  "fragments": [
    {
      "id": "f1",
      "priority": 1
    },
    {
      "id": "f2",
      "priority": 2,
      "term": "t-angle"
    },
    {
      "id": "f3",
      "priority": 3,
      "term": "t-length"
    },
    {
      "id": "f4",
      "priority": 4,
      "term": "t-area"
    }
  ],
  "associations": [
    {
      "id": "a1",
      "fragmentId": "f1",
      "patternId": "two-sides-angle",
      "title": "2辺とその間の角",
      "detail": "2辺 $AB$、$CA$ と、その間の角 $A$ が分かっている。これで三角形が1つに決まる。"
    },
    {
      "id": "a2",
      "fragmentId": "f2",
      "patternId": "supplementary",
      "title": "$\\cos120^\\circ=-\\dfrac12$",
      "detail": "$\\cos(180^\\circ-\\theta)=-\\cos\\theta$ なので $\\cos120^\\circ=-\\cos60^\\circ$。"
    },
    {
      "id": "a3",
      "fragmentId": "f2",
      "title": "$\\sin120^\\circ=\\dfrac{\\sqrt3}{2}$",
      "detail": "$\\sin(180^\\circ-\\theta)=\\sin\\theta$ なので $\\sin120^\\circ=\\sin60^\\circ$。"
    },
    {
      "id": "a4",
      "fragmentId": "f3",
      "patternId": "cosine-law",
      "title": "余弦定理",
      "detail": "$BC^2=AB^2+CA^2-2\\cdot AB\\cdot CA\\cos A$。2辺と間の角から、残りの辺が出る。"
    },
    {
      "id": "a5",
      "fragmentId": "f4",
      "patternId": "area-sine",
      "title": "$\\dfrac12 ab\\sin C$",
      "detail": "2辺と間の角が分かれば、面積は $\\dfrac12\\cdot AB\\cdot CA\\sin A$。高さを求めなくてよい。"
    }
  ],
  "combinations": [
    {
      "id": "c1",
      "from": [
        "a4",
        "a2"
      ],
      "title": "余弦定理に $\\cos120^\\circ$",
      "detail": "$BC^2=25+9-2\\cdot5\\cdot3\\cdot\\left(-\\dfrac12\\right)=49$。"
    },
    {
      "id": "c2",
      "from": [
        "a5",
        "a3"
      ],
      "title": "$\\sin120^\\circ$ で面積",
      "detail": "$\\dfrac12\\cdot5\\cdot3\\cdot\\dfrac{\\sqrt3}{2}=\\dfrac{15\\sqrt3}{4}$。"
    }
  ],
  "skeleton": [
    {
      "id": "k1",
      "thoughts": [
        "c1",
        "a4",
        "a2"
      ]
    },
    {
      "id": "k2",
      "thoughts": [
        "c2",
        "a5",
        "a3"
      ]
    }
  ],
  "solution": [
    {
      "id": "s1",
      "text": "余弦定理より $BC^2=5^2+3^2-2\\cdot5\\cdot3\\cos120^\\circ$",
      "fromFragments": [
        "f1",
        "f2",
        "f3"
      ],
      "fromThoughts": [
        "a1",
        "a4"
      ]
    },
    {
      "id": "s2",
      "text": "$=25+9-30\\cdot\\left(-\\dfrac12\\right)=49$",
      "fromFragments": [
        "f2"
      ],
      "fromThoughts": [
        "a2",
        "c1"
      ]
    },
    {
      "id": "s3",
      "text": "$BC>0$ より $BC=7$",
      "fromFragments": [
        "f3"
      ],
      "fromThoughts": [
        "c1"
      ]
    },
    {
      "id": "s4",
      "text": "面積は $\\dfrac12\\cdot5\\cdot3\\cdot\\sin120^\\circ=\\dfrac12\\cdot5\\cdot3\\cdot\\dfrac{\\sqrt3}{2}=\\dfrac{15\\sqrt3}{4}$",
      "fromFragments": [
        "f1",
        "f2",
        "f4"
      ],
      "fromThoughts": [
        "a5",
        "a3",
        "c2"
      ]
    }
  ]
};

/** 問題文・解答中の文字列。`$...$` で囲んだ部分は LaTeX として表示する。 */
export type RichText = string;

/** 問題文を前から順に並べた断片。fragmentId があれば「着眼点」としてタップできる。 */
export interface TextSegment {
  text: RichText;
  fragmentId?: string;
  /**
   * 辞書のことばとして、アプリが自動で押せるようにした所（`spotProblem` が付ける。データには書かない）。
   * 同じことばが何か所にあっても、着眼点は1つにまとめる。
   */
  auto?: boolean;
}

/** 考えに付けるグラフ。y = expr を描き、文字（param）があればスライダーで動かせる。 */
export interface GraphSpec {
  /** y = の右側の式。x と、動かす文字1つまでを使える（例："x^2-2ax+3"） */
  expr: string;
  /** 式に含まれる文字。生徒がスライダーで動かす */
  param?: { name: string; min: number; max: number; value: number };
  xMin: number;
  xMax: number;
  /** 縦の範囲。省くと自動 */
  yMin?: number;
  yMax?: number;
  /** 定義域（太く描く範囲）の左端と右端。数か、動かす文字で書く（例：["0", "a"]） */
  domain?: [string, string];
}

/** 着眼点（問題文の一部分）から連想すること。 */
export interface Association {
  id: string;
  fragmentId: string;
  /** この連想があてはまる型（`src/data/patterns.ts`）。その問題だけの連想なら省く */
  patternId?: string;
  /** カードに出す短い一言 */
  title: RichText;
  /** 思考する内容（なぜそう考えるか、どう使うか） */
  detail: RichText;
  /** 「くわしく」で一緒に見せるグラフ */
  graph?: GraphSpec;
  /**
   * ほかの着眼点を見つけると、いらないと分かって消える連想（シャボン玉がはじける）。
   * 例：「最小値」→「微分」は、「2次関数」を見つけると消える（平方完成で足りるため）。
   */
  rejectedBy?: Rejection[];
  /** 起こりやすさ（辞書から付く）。起こりにくいものほど、シャボン玉が小さい */
  likely?: Likely;
  /**
   * 同じ連想が思い浮かぶ、ほかの着眼点（辞書から付く。データには書かない）。
   * もとの着眼点とこれらのどれかを見つけると出て、先に見つけた着眼点のまわりに浮かぶ。
   */
  also?: string[];
}

/** 連想を消す着眼点と、その理由。 */
export interface Rejection {
  fragmentId: string;
  reason: RichText;
}

/**
 * 2つの考えをくっつけると生まれる新しい考え。from には連想・組み合わせどちらの id も置ける。
 * くっつけた2つは新しい考えに代わるので、1つの考えを元にできる組み合わせは1つまで。
 */
export interface Combination {
  id: string;
  from: [string, string];
  title: RichText;
  detail: RichText;
  graph?: GraphSpec;
}

/** 模範解答の1行と、その行が生まれた元（問題文の着眼点と考え）。 */
export interface SolutionStep {
  id: string;
  text: RichText;
  fromFragments: string[];
  fromThoughts: string[];
}

/** 着眼点。priority は「見る順番の目安」（1 が最初）。 */
export interface Fragment {
  id: string;
  priority: number;
  /** この着眼点が、連想辞書のどのことばにあたるか（`src/data/lexicon.json`）。あれば辞書の連想が自動で出る */
  term?: string;
}

/**
 * 解答の骨組みの1段。上から順に並ぶ。thoughts は、この場所に置くと合っている考え
 * （ふつうは1つ。くっつける前の考えも認めるときは複数）。
 */
export interface SkeletonStep {
  id: string;
  thoughts: string[];
}

export interface Problem {
  id: string;
  title: string;
  unit: string;
  segments: TextSegment[];
  fragments: Fragment[];
  associations: Association[];
  combinations: Combination[];
  skeleton: SkeletonStep[];
  solution: SolutionStep[];
  /** 辞書から出る連想の、この問題での設定（大きさ・はじける着眼点）。作る人が決める */
  lexSettings?: LexSetting[];
}

/** シャボン玉の大きさ。 */
export type BubbleSize = "small" | "medium" | "large";

/**
 * 辞書から出る連想の、この問題での設定。作る人が、問題を作る画面で辞書の提案を見て決める。
 * 辞書は、はじける候補を提案するだけで、はじけるかどうかは決めない（ここに書いたものだけがはじける）。
 */
export interface LexSetting {
  /** 辞書の連想の id（`src/data/lexicon.json` の entries） */
  entry: string;
  /** この問題での大きさ。なければ、ことばからの一般的な大きさ（問題文の例から数える） */
  size?: BubbleSize;
  /**
   * ほかの着眼点を見つけると、いらないと分かって消える。
   * 辞書のことばの着眼点は `w:ことばのid` と書く（作る人がそのことばの着眼点を書いていれば、それにあたる）
   */
  rejectedBy?: Rejection[];
}

/** 思考ボードに置けるカード（連想または組み合わせ） */
export type Thought =
  | ({ kind: "association" } & Association)
  | ({ kind: "combination" } & Combination);

/** 連想の型。問題をまたいで共通の「きっかけ → 連想」。連想ノートに貯まる。 */
export interface Pattern {
  id: string;
  unit: string;
  /** 何を見たら */
  trigger: RichText;
  /** 何を連想するか */
  idea: RichText;
  detail: RichText;
}

/**
 * 連想辞書の「解き方」。ことばから思い浮かべる連想の中身で、近さをはかる軸にもなる。
 * 例：「順列」「組合せ」「余事象」。いくつものことばから同じ解き方が思い浮かぶ。
 */
export interface Method {
  id: string;
  /** 単元（辞書のページで、まとめて見せる） */
  unit: string;
  /** シャボン玉に出す短い名前 */
  title: RichText;
  /** 思考する内容（思考ボードの雲をタップしたときに出る） */
  detail: RichText;
  /** 連想ノートに貯まる型（`src/data/patterns.ts`） */
  patternId?: string;
  graph?: GraphSpec;
}

/** 連想辞書のことば。問題文に出てくる言い方（例：「何通り」「並べる」「接線」）。着眼点をこれにひも付ける。 */
export interface Term {
  id: string;
  label: string;
  /** 単元（辞書のページや選択欄で、まとめて見せる。いくつもの単元に出ることばは、よく出る単元に置く） */
  unit: string;
  /** 問題文の中でこのことばだと見分けるための書き方（例：「並べ」「並び」「並ぶ」）。言いかえず、問題文に出る形で書く */
  aliases: string[];
}

/** 連想辞書の連想1つ：ことば → 解き方。 */
export interface LexEntry {
  id: string;
  term: string;
  method: string;
  /** このことばのときだけの言い方（省くと、解き方のもの） */
  title?: RichText;
  detail?: RichText;
}

/**
 * 近さを計算するもとにする、問題文の例。どのことばが出てきて、どの解き方を使ったかを数える。
 * 例が増えるほど、ことばと解き方の近さ・ことばどうしの近さが変わる。
 */
export interface LexExample {
  id: string;
  /** 問題文（内蔵の問題なら省いて problem を書く） */
  text?: RichText;
  /** 内蔵の問題の id（問題文と着眼点のことばは、その問題からとる） */
  problem?: string;
  /** 書き方では見つからないが、この問題文にあることば */
  terms?: string[];
  /** 解くときに使う解き方 */
  methods: string[];
  /** 出どころ（自作・読み込んだ日など） */
  source?: string;
}

/** 連想辞書の全体。`src/data/lexicon.json` と、辞書の編集で書き出すファイルがこの形。 */
export interface LexiconData {
  methods: Method[];
  terms: Term[];
  entries: LexEntry[];
  examples: LexExample[];
}

/**
 * 辞書の連想の起こりやすさ（シャボン玉の大きさのもと）。base は、ことばだけで見たときの対数オッズ
 * （問題文の例から数えた、ことばからの一般的な起こりやすさ。問題のほかのことばでは変えない）。
 * size は、作る人がその問題で決めた大きさで、あれば base より優先する。
 */
export interface Likely {
  base: number;
  size?: BubbleSize;
}

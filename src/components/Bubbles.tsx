import { useDraggable } from "@dnd-kit/core";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { bubbleSize, fillLineHeight, groupLines, placeBubbles, stageHeight, type Placed, type Rect } from "../bubbleLayout";
import { displayLength } from "../editor/draft";
import { likelySize, type BubbleSize } from "../lexicon";
import { orderReasons, shownAt, verdictOf, type Verdict } from "../thoughts";
import type { Association, Problem } from "../types";
import type { DragData } from "./dnd";
import { thoughtHueClass } from "./hues";
import { Rich } from "./Rich";

/** はじけている最中、または消したあとの跡になっている連想。 */
export interface Popped {
  association: Association;
}

interface StageProps {
  problem: Problem;
  /** 見つけた着眼点 */
  found: string[];
  /** いま浮かんでいる連想（消えておらず、思考ボードにもないもの） */
  bubbles: Association[];
  /** はじけている最中の連想 */
  popping: Popped[];
  /** 学習者が消した連想。もとの場所に、点線の跡を残す */
  ghosts: Popped[];
  /** 最後にタップした着眼点。その連想は濃く、ほかは少しうすく */
  active: string | null;
  /** 着眼点ごとに、はじめて押した所（問題文の何番目の部分か）。同じことばが何か所にもあるとき、そこに浮かべる */
  where: Record<string, number>;
  known: (id: string) => boolean;
  /** 消した理由を確かめるか（入れていれば、消したときと跡の吹き出しに理由を出す。切ってあれば、跡の吹き出しは「もどす」だけ） */
  reasons: boolean;
  /** 吹き出しを開いている跡（連想の id） */
  opened: string | null;
  /** 吹き出しが、消したすぐあとに開いたものか（「OK」で閉じる。跡をタップして開いたときは「もどす」） */
  afterDismiss: boolean;
  onOpen: (id: string | null) => void;
  /** 消せる理由が いくつもあるとき、すべて出しているか（はじめは1つだけ） */
  allReasons: boolean;
  onAllReasons: () => void;
  /** 学習者がシャボン玉をダブルクリック（ダブルタップ）して、自分で消す */
  onDismiss: (id: string) => void;
  /** 自分で消したシャボン玉を、跡からもどす */
  onRestore: (id: string) => void;
  /** 問題文（ProblemText） */
  children: ReactNode;
}

/**
 * 問題文と、そのまわりに浮かぶシャボン玉。
 * シャボン玉は、押したことばの近くの、問題文に重ならない所に置く。
 * 一度置いた場所は、ほかのシャボン玉が消えても動かさない（画面の幅が変わったときだけ置き直す）。
 */
export function BubbleStage({
  problem,
  found,
  bubbles,
  popping,
  ghosts,
  active,
  where,
  known,
  reasons,
  opened,
  afterDismiss,
  onOpen,
  allReasons,
  onAllReasons,
  onDismiss,
  onRestore,
  children,
}: StageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fixed = useRef<{ key: string; pos: Record<string, Placed> }>({ key: "", pos: {} });
  const [layout, setLayout] = useState<{
    pos: Record<string, Placed>;
    anchors: Record<string, Rect>;
    lines: Rect[];
    width: number;
    rem: number;
  } | null>(null);
  const [tick, setTick] = useState(0);
  /** 理由の吹き出しの高さ（上に出すか下に出すかを決めるのに使う） */
  const popupRef = useRef<HTMLSpanElement | null>(null);
  const [popupH, setPopupH] = useState(0);
  useLayoutEffect(() => {
    const h = popupRef.current?.offsetHeight ?? 0;
    setPopupH((old) => (old === h ? old : h));
  });
  /** 消したすぐあとの吹き出しの「OK」。キーボードで消したときも、そのまま Enter で閉じられるようにする */
  const okRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (opened && afterDismiss) okRef.current?.focus({ preventScroll: true });
  }, [opened, afterDismiss]);

  // 場所を決めるシャボン玉：見つけた着眼点からの連想すべて（思考ボードにあるものも、場所はとっておく）
  const ids = problem.associations.filter((a) => shownAt(a, found) !== undefined).map((a) => a.id);
  const idsKey = ids.join(",");
  const whereKey = JSON.stringify(where);

  // 理由の吹き出しは、ほかの所をタップしたら閉じる
  useEffect(() => {
    if (!opened) return;
    const close = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest(".ghost-reason, [data-ghost]")) onOpen(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [opened, onOpen]);

  // 幅や文字の大きさが変わったら、置き直す
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setTick((t) => t + 1));
    observer.observe(stage);
    const text = stage.querySelector(".problem-text");
    if (text) observer.observe(text);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const textEl = stage?.querySelector(".problem-text");
    if (!stage || !textEl) return;
    const s = stage.getBoundingClientRect();
    const rel = (r: DOMRect): Rect => ({ x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height });
    const text = rel(textEl.getBoundingClientRect());
    // 問題文を行ごとの四角にする（行のすき間にもシャボン玉を置けるように）
    const range = document.createRange();
    range.selectNodeContents(textEl);
    const lines = fillLineHeight(
      groupLines([...range.getClientRects()].map(rel)),
      parseFloat(getComputedStyle(textEl).lineHeight),
    );
    // 着眼点の位置（同じことばが何か所にもあるときは、はじめて押した所）
    const anchors: Record<string, Rect> = {};
    for (const f of found) {
      const el =
        (where[f] !== undefined && stage.querySelector(`[data-fragment="${f}"][data-segment="${where[f]}"]`)) ||
        stage.querySelector(`[data-fragment="${f}"]`);
      if (el) anchors[f] = rel(el.getBoundingClientRect());
    }
    const key = `${Math.round(s.width)}:${Math.round(text.w)}x${Math.round(text.h)}`;
    if (fixed.current.key !== key) fixed.current = { key, pos: {} };
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    // 大きさは問題の中で変わらないので、その大きさで場所をとる
    const items = problem.associations.flatMap((a) => {
      const at = shownAt(a, found);
      return ids.includes(a.id) && at && anchors[at]
        ? [{ id: a.id, anchor: anchors[at], ...sizedBox(a, likelySize(a.likely), rem) }]
        : [];
    });
    const pos = placeBubbles(s.width, lines, items, fixed.current.pos);
    fixed.current.pos = pos;
    const next = { pos, anchors, lines, width: s.width, rem };
    setLayout((old) => (old && JSON.stringify(old) === JSON.stringify(next) ? old : next));
    // ids は idsKey、where は whereKey で見張る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, idsKey, whereKey, problem]);

  const pos = layout?.pos ?? {};
  const height = layout ? stageHeight(layout.lines, Object.values(pos)) : undefined;
  /** シャボン玉の箱（とっておいた場所の真ん中に置く） */
  const boxOf = (a: Association): { box: Placed; size: BubbleSize } | null => {
    const p = pos[a.id];
    if (!p || !layout) return null;
    const size = likelySize(a.likely);
    const { w, h } = sizedBox(a, size, layout.rem);
    return { box: { x: p.x + (p.w - w) / 2, y: p.y + (p.h - h) / 2, w, h }, size };
  };
  const byId = new Map(problem.associations.map((a) => [a.id, a]));
  const ghostOf = new Map(ghosts.map((g) => [g.association.id, g]));

  /** シャボン玉の中心と、ことばの上か下のはしを結ぶ線 */
  const line = (a: Association) => {
    const p = pos[a.id];
    const at = shownAt(a, found);
    const anchor = at ? layout?.anchors[at] : undefined;
    if (!p || !anchor) return null;
    const above = p.y + p.h <= anchor.y;
    return {
      x1: anchor.x + anchor.w / 2,
      y1: above ? anchor.y : anchor.y + anchor.h,
      x2: p.x + p.w / 2,
      y2: p.y + p.h / 2,
    };
  };

  return (
    <div ref={stageRef} className="stage" style={height ? { height } : undefined}>
      {found.length === 0 && <p className="stage-hint">気になることばをタップ！</p>}
      <svg className="stage-lines" aria-hidden="true">
        {bubbles.map((a) => {
          const l = line(a);
          return l ? (
            <line
              key={a.id}
              className={`${thoughtHueClass(problem, a.id, found)} ${active !== null && shownAt(a, found) !== active ? "is-dim" : ""}`}
              {...l}
            />
          ) : null;
        })}
      </svg>
      <div className="stage-text">{children}</div>

      {bubbles.map((a, i) => {
        const b = boxOf(a);
        if (!b) return null;
        return (
          <Bubble
            key={a.id}
            association={a}
            box={b.box}
            size={b.size}
            index={i}
            hue={thoughtHueClass(problem, a.id, found)}
            dim={active !== null && shownAt(a, found) !== active}
            known={known(a.id)}
            onDismiss={() => onDismiss(a.id)}
          />
        );
      })}

      {popping.map(({ association: a }) => {
        const b = boxOf(a);
        return b ? (
          <span
            key={`pop-${a.id}`}
            aria-hidden="true"
            className={`bubble is-popping is-${b.size} ${thoughtHueClass(problem, a.id, found)}`}
            style={boxStyle(b.box)}
          >
            <span className="bubble-text">
              <Rich text={a.title} />
            </span>
          </span>
        ) : null;
      })}

      {[...ghostOf.values()].map(({ association: a }) => {
        const b = boxOf(a);
        if (!b) return null;
        const name = a.title.replace(/\$/g, "");
        return (
          <button
            key={`ghost-${a.id}`}
            type="button"
            data-ghost={a.id}
            className={`bubble is-ghost is-${b.size} ${thoughtHueClass(problem, a.id, found)}`}
            style={boxStyle(b.box)}
            aria-expanded={opened === a.id}
            aria-label={`消した連想：${name}`}
            onClick={() => onOpen(opened === a.id ? null : a.id)}
          >
            <span className="bubble-text">
              <Rich text={a.title} />
            </span>
          </button>
        );
      })}

      {(() => {
        // 消したすぐあと（はじけている間）も、跡になってからも、同じ所に吹き出しを出す
        const a = opened ? byId.get(opened) : undefined;
        const b = a && (ghostOf.has(a.id) || popping.some((p) => p.association.id === a.id)) ? boxOf(a) : null;
        if (!a || !b) return null;
        const p = b.box;
        // 問題文にかぶらないように、跡が問題文より上なら吹き出しも上に、下なら下に出す。
        // 上に入りきらないとき（いちばん上の段の跡）は下に出す（問題文に少しかぶっても、切れて読めないよりよい）
        const above = p.y - 6 - popupH;
        const top = layout && p.y + p.h <= Math.min(...layout.lines.map((l) => l.y)) && above >= 0 ? above : p.y + p.h + 6;
        return (
          <span
            ref={popupRef}
            className={`ghost-reason ${thoughtHueClass(problem, a.id, found)}`}
            style={{ left: Math.max(0, Math.min(p.x + p.w / 2 - 130, (layout?.width ?? 260) - 260)), top }}
            role="status"
            // 吹き出しをタップしても閉じる
            onClick={() => onOpen(null)}
          >
            {reasons ? (
              <VerdictView
                verdict={verdictOf(problem, a.id)}
                found={found}
                all={allReasons}
                onAll={onAllReasons}
                afterDismiss={afterDismiss}
              />
            ) : (
              <span className="verdict-text">自分で消しました。</span>
            )}
            {afterDismiss ? (
              // 消したすぐあとは、理由を読んだら閉じるだけ（もどしたいときは、跡をタップする）
              <button
                ref={okRef}
                type="button"
                className="ghost-button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen(null);
                }}
              >
                OK
              </button>
            ) : (
              <button
                type="button"
                className="ghost-button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRestore(a.id);
                }}
              >
                もどす
              </button>
            )}
          </span>
        );
      })()}
    </div>
  );
}

const boxStyle = (p: Placed): CSSProperties => ({ left: p.x, top: p.y, width: p.w, height: p.h });

/**
 * 消した連想が、消してよいものだったか（消せる理由）、残したほうがよいものだったか（残す理由）。
 * 理由は、問題文のことばやほかの連想から判断できる書き方で、作る人が書く。
 */
function VerdictView({
  verdict,
  found,
  all,
  onAll,
  afterDismiss,
}: {
  verdict: Verdict;
  /** 見つけた着眼点（そのことばがきっかけの理由を先に出す） */
  found: string[];
  /** 消せる理由をすべて出すか（はじめは1つだけ） */
  all: boolean;
  onAll: () => void;
  /** 消したすぐあとか（吹き出しに「もどす」がないので、もどし方を書く） */
  afterDismiss: boolean;
}) {
  switch (verdict.kind) {
    case "delete": {
      const reasons = orderReasons(verdict.reasons, found);
      const more = reasons.length - 1;
      return (
        <>
          <span className="verdict-head is-delete">消してOK</span>
          {reasons.slice(0, all ? undefined : 1).map((r) => (
            <span key={r.fragmentId} className="verdict-text">
              <Rich text={r.reason} />
            </span>
          ))}
          {!all && more > 0 && (
            <button
              type="button"
              className="verdict-more"
              onClick={(e) => {
                e.stopPropagation();
                onAll();
              }}
            >
              ほかの理由（{more}）
            </button>
          )}
        </>
      );
    }
    case "keep":
      return (
        <>
          <span className="verdict-head is-keep">残しておこう</span>
          <span className="verdict-text">
            {verdict.reason ? <Rich text={verdict.reason} /> : "この問題を解くのに使う連想です。"}
          </span>
          <span className="verdict-text">
            {afterDismiss ? "点線の跡をタップすると、もどせます。" : "もどして、使い方を考えてみよう。"}
          </span>
        </>
      );
    case "unused":
      return (
        <>
          <span className="verdict-head">消してもよい</span>
          <span className="verdict-text">この問題の模範解答では使いません。なぜいらないか、考えてみよう。</span>
        </>
      );
    case "unknown":
      return <span className="verdict-text">この連想について、理由はまだ書かれていません。</span>;
  }
}

/** シャボン玉の大きさごとの、文字と玉の倍率（起こりやすいものほど大きい）。 */
const SCALE: Record<BubbleSize, number> = { small: 0.8, medium: 1, large: 1.25 };

function sizedBox(a: Association, size: BubbleSize, rem: number): { w: number; h: number } {
  return bubbleSize(displayLength(a.title), rem * SCALE[size]);
}

interface BubbleProps {
  association: Association;
  box: Placed;
  /** 起こりやすさで決まる大きさ */
  size: BubbleSize;
  index: number;
  /** 色のクラス（浮かんだ着眼点の色） */
  hue: string;
  dim: boolean;
  known: boolean;
  onDismiss: () => void;
}

/** 2回目のタップをダブルクリック（ダブルタップ）とみなす間（ミリ秒） */
const DOUBLE_TAP = 400;

/**
 * シャボン玉1つ。つかむと思考ボードや解答ボードへ運べる。
 * タップしても説明は出さない（説明は、思考ボードに置いた雲で見る）。ぷるっと揺れるだけ。
 * ダブルクリック（スマホはダブルタップ）や Delete キーで、自分で消せる。
 */
function Bubble({ association, box, size, index, hue, dim, known, onDismiss }: BubbleProps) {
  const [wiggle, setWiggle] = useState(false);
  const lastTap = useRef(0);
  const data: DragData = { kind: "card", thoughtId: association.id };
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: `bubble:${association.id}`,
    data,
    attributes: { roleDescription: "運べる連想" },
  });
  // 1つずつ少しずらして、ふわふわ浮かぶ・ぽんと出る動きを付ける
  const style = { ...boxStyle(box), "--i": index } as CSSProperties;
  return (
    <button
      ref={setNodeRef}
      type="button"
      data-thought={association.id}
      data-size={size}
      style={style}
      className={[
        "bubble",
        `is-${size}`,
        hue,
        dim ? "is-dim" : "",
        wiggle ? "is-wiggle" : "",
        known ? "is-known" : "",
        isDragging ? "is-dragging" : "",
      ].join(" ")}
      title="ダブルクリックで消せます"
      {...attributes}
      {...listeners}
      onKeyDown={(e) => {
        if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          onDismiss();
          return;
        }
        listeners?.onKeyDown?.(e);
      }}
      onClick={() => {
        // マウスのダブルクリックも、スマホのダブルタップも、2回のクリックとして届く
        const now = Date.now();
        if (now - lastTap.current < DOUBLE_TAP) {
          lastTap.current = 0;
          onDismiss();
          return;
        }
        lastTap.current = now;
        setWiggle(true);
        window.setTimeout(() => setWiggle(false), 500);
      }}
    >
      <span className="bubble-text">
        <Rich text={association.title} />
      </span>
    </button>
  );
}

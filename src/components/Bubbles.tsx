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
import { shownAt } from "../thoughts";
import type { Association, Problem, Rejection } from "../types";
import type { DragData } from "./dnd";
import { thoughtHueClass } from "./hues";
import { Rich } from "./Rich";

export interface Popped {
  association: Association;
  /** 作る人が決めたはじけ方（理由）。ないときは、学習者が自分で消したもの */
  rejection?: Rejection;
}

interface StageProps {
  problem: Problem;
  /** 見つけた着眼点 */
  found: string[];
  /** いま浮かんでいる連想（消えておらず、思考ボードにもないもの） */
  bubbles: Association[];
  /** はじけている最中の連想 */
  popping: Popped[];
  /** はじけ終わった連想。もとの場所に、うすい跡を残す */
  ghosts: Popped[];
  /** 最後にタップした着眼点。その連想は濃く、ほかは少しうすく */
  active: string | null;
  /** 着眼点ごとに、はじめて押した所（問題文の何番目の部分か）。同じことばが何か所にもあるとき、そこに浮かべる */
  where: Record<string, number>;
  known: (id: string) => boolean;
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
  const [ghostOpen, setGhostOpen] = useState<string | null>(null);

  // 場所を決めるシャボン玉：見つけた着眼点からの連想すべて（思考ボードにあるものも、場所はとっておく）
  const ids = problem.associations.filter((a) => shownAt(a, found) !== undefined).map((a) => a.id);
  const idsKey = ids.join(",");
  const whereKey = JSON.stringify(where);

  // 理由の吹き出しは、ほかの所をタップしたら閉じる
  useEffect(() => {
    if (!ghostOpen) return;
    const close = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest(".ghost-reason, [data-ghost]")) setGhostOpen(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [ghostOpen]);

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

      {[...ghostOf.values()].map(({ association: a, rejection }) => {
        const b = boxOf(a);
        if (!b) return null;
        const p = b.box;
        const open = ghostOpen === a.id;
        const name = byId.get(a.id)?.title.replace(/\$/g, "") ?? "";
        return (
          <span key={`ghost-${a.id}`}>
            <button
              type="button"
              data-ghost={a.id}
              data-self={rejection ? undefined : "true"}
              className={`bubble is-ghost is-${b.size} ${rejection ? "" : "is-self"} ${thoughtHueClass(problem, a.id, found)}`}
              style={boxStyle(p)}
              aria-expanded={open}
              aria-label={rejection ? `消えた連想：${name}` : `自分で消した連想：${name}`}
              onClick={() => setGhostOpen(open ? null : a.id)}
            >
              <span className="bubble-text">
                <Rich text={a.title} />
              </span>
            </button>
            {open && (
              <span
                className={`ghost-reason ${thoughtHueClass(problem, a.id, found)}`}
                style={{
                  left: Math.max(0, Math.min(p.x + p.w / 2 - 120, (layout?.width ?? 240) - 240)),
                  // 問題文にかぶらないように、跡が問題文より上なら吹き出しも上に、下なら下に出す
                  ...(layout && p.y + p.h <= Math.min(...layout.lines.map((l) => l.y))
                    ? { top: p.y - 6, transform: "translateY(-100%)" }
                    : { top: p.y + p.h + 6 }),
                }}
                role="status"
                // 吹き出しをタップしても閉じる
                onClick={() => setGhostOpen(null)}
              >
                {rejection ? (
                  <Rich text={rejection.reason} />
                ) : (
                  <>
                    自分で消しました。
                    <button type="button" className="ghost-restore" onClick={() => onRestore(a.id)}>
                      もどす
                    </button>
                  </>
                )}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

const boxStyle = (p: Placed): CSSProperties => ({ left: p.x, top: p.y, width: p.w, height: p.h });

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

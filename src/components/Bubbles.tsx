import { useDraggable } from "@dnd-kit/core";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { bubbleSize, placeBubbles, stageHeight, type Placed, type Rect } from "../bubbleLayout";
import { displayLength } from "../editor/draft";
import type { Association, Problem, Rejection } from "../types";
import type { DragData } from "./dnd";
import { Graph } from "./Graph";
import { thoughtHueClass } from "./hues";
import { Rich } from "./Rich";
import { Words } from "./Words";

export interface Popped {
  association: Association;
  rejection: Rejection;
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
  selected: string | null;
  onSelect: (id: string | null) => void;
  known: (id: string) => boolean;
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
  selected,
  onSelect,
  known,
  children,
}: StageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fixed = useRef<{ key: string; pos: Record<string, Placed> }>({ key: "", pos: {} });
  const [layout, setLayout] = useState<{
    pos: Record<string, Placed>;
    anchors: Record<string, Rect>;
    text: Rect;
  } | null>(null);
  const [tick, setTick] = useState(0);
  const [ghostOpen, setGhostOpen] = useState<string | null>(null);

  // 場所を決めるシャボン玉：見つけた着眼点からの連想すべて（思考ボードにあるものも、場所はとっておく）
  const ids = problem.associations.filter((a) => found.includes(a.fragmentId)).map((a) => a.id);
  const idsKey = ids.join(",");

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
    const anchors: Record<string, Rect> = {};
    for (const f of found) {
      const el = stage.querySelector(`[data-fragment="${f}"]`);
      if (el) anchors[f] = rel(el.getBoundingClientRect());
    }
    const key = `${Math.round(s.width)}:${Math.round(text.w)}x${Math.round(text.h)}`;
    if (fixed.current.key !== key) fixed.current = { key, pos: {} };
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const items = problem.associations
      .filter((a) => ids.includes(a.id) && anchors[a.fragmentId])
      .map((a) => ({ id: a.id, anchor: anchors[a.fragmentId], ...bubbleSize(displayLength(a.title), rem) }));
    const pos = placeBubbles(s.width, text, items, fixed.current.pos);
    fixed.current.pos = pos;
    setLayout((old) =>
      old && JSON.stringify(old) === JSON.stringify({ pos, anchors, text }) ? old : { pos, anchors, text },
    );
    // ids は idsKey で見張る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, idsKey, problem]);

  const pos = layout?.pos ?? {};
  const height = layout ? stageHeight(layout.text, Object.values(pos)) : undefined;
  const byId = new Map(problem.associations.map((a) => [a.id, a]));
  const ghostOf = new Map(ghosts.map((g) => [g.association.id, g]));

  /** シャボン玉の中心と、ことばの上か下のはしを結ぶ線 */
  const line = (a: Association) => {
    const p = pos[a.id];
    const anchor = layout?.anchors[a.fragmentId];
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
              className={`${thoughtHueClass(problem, a.id)} ${active !== null && a.fragmentId !== active ? "is-dim" : ""}`}
              {...l}
            />
          ) : null;
        })}
      </svg>
      <div className="stage-text">{children}</div>

      {bubbles.map((a, i) => {
        const p = pos[a.id];
        if (!p) return null;
        return (
          <Bubble
            key={a.id}
            problem={problem}
            association={a}
            box={p}
            index={i}
            dim={active !== null && a.fragmentId !== active}
            selected={a.id === selected}
            known={known(a.id)}
            onSelect={() => onSelect(a.id === selected ? null : a.id)}
          />
        );
      })}

      {popping.map(({ association: a }) => {
        const p = pos[a.id];
        return p ? (
          <span
            key={`pop-${a.id}`}
            aria-hidden="true"
            className={`bubble is-popping ${thoughtHueClass(problem, a.id)}`}
            style={boxStyle(p)}
          >
            <span className="bubble-text">
              <Rich text={a.title} />
            </span>
          </span>
        ) : null;
      })}

      {[...ghostOf.values()].map(({ association: a, rejection }) => {
        const p = pos[a.id];
        if (!p) return null;
        const open = ghostOpen === a.id;
        return (
          <span key={`ghost-${a.id}`}>
            <button
              type="button"
              data-ghost={a.id}
              className={`bubble is-ghost ${thoughtHueClass(problem, a.id)}`}
              style={boxStyle(p)}
              aria-expanded={open}
              aria-label={`消えた連想：${byId.get(a.id)?.title.replace(/\$/g, "") ?? ""}`}
              onClick={() => setGhostOpen(open ? null : a.id)}
            >
              <span className="bubble-text">
                <Rich text={a.title} />
              </span>
            </button>
            {open && (
              <span
                className={`ghost-reason ${thoughtHueClass(problem, a.id)}`}
                style={{
                  left: Math.max(0, Math.min(p.x + p.w / 2 - 120, (layout?.text.w ?? 240) - 240)),
                  // 問題文にかぶらないように、跡が問題文より上なら吹き出しも上に、下なら下に出す
                  ...(layout && p.y + p.h <= layout.text.y
                    ? { top: p.y - 6, transform: "translateY(-100%)" }
                    : { top: p.y + p.h + 6 }),
                }}
                role="status"
                // 吹き出しをタップしても閉じる
                onClick={() => setGhostOpen(null)}
              >
                <Rich text={rejection.reason} />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

const boxStyle = (p: Placed): CSSProperties => ({ left: p.x, top: p.y, width: p.w, height: p.h });

interface BubbleProps {
  problem: Problem;
  association: Association;
  box: Placed;
  index: number;
  dim: boolean;
  selected: boolean;
  known: boolean;
  onSelect: () => void;
}

/** シャボン玉1つ。タップで説明が開き、つかむと思考ボードや解答ボードへ運べる。 */
function Bubble({ problem, association, box, index, dim, selected, known, onSelect }: BubbleProps) {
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
      style={style}
      className={[
        "bubble",
        thoughtHueClass(problem, association.id),
        dim ? "is-dim" : "",
        selected ? "is-selected" : "",
        known ? "is-known" : "",
        isDragging ? "is-dragging" : "",
      ].join(" ")}
      {...attributes}
      {...listeners}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className="bubble-text">
        <Rich text={association.title} />
      </span>
    </button>
  );
}

const stop = (e: SyntheticEvent) => e.stopPropagation();

/** タップしたシャボン玉の説明。 */
export function BubbleDetail({
  problem,
  association,
  known,
  onToggleKnown,
  onClose,
}: {
  problem: Problem;
  association: Association;
  known: boolean;
  onToggleKnown: (() => void) | undefined;
  onClose: () => void;
}) {
  return (
    <div className={`bubble-detail ${thoughtHueClass(problem, association.id)}`} onMouseDown={stop} onTouchStart={stop}>
      <div className="bubble-detail-head">
        <strong>
          <Rich text={association.title} />
        </strong>
        <button type="button" className="close-button" aria-label="とじる" onClick={onClose}>
          ×
        </button>
      </div>
      {association.detail.trim() !== "" && (
        <p className="card-text">
          <Words text={association.detail} drag idPrefix={`w:bubble:${association.id}`} thoughtId={association.id} />
        </p>
      )}
      {association.graph && <Graph spec={association.graph} />}
      {onToggleKnown && (
        <div className="card-actions">
          <button type="button" aria-pressed={known} onClick={onToggleKnown}>
            {known ? "✓ もう分かる" : "もう分かる"}
          </button>
        </div>
      )}
    </div>
  );
}

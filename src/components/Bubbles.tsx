import { useDraggable } from "@dnd-kit/core";
import type { CSSProperties, SyntheticEvent } from "react";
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

interface Props {
  problem: Problem;
  /** いま浮かんでいる連想（見つけた着眼点からの連想のうち、消えておらず、思考ボードにもないもの） */
  bubbles: Association[];
  /** いま、はじけている最中の連想 */
  popping: Popped[];
  /** これまでに消えた連想と、その理由 */
  gone: Popped[];
  /** 最後にタップした着眼点。その連想は少し目立たせる */
  active: string | null;
  /** 説明を開いている連想 */
  selected: string | null;
  onSelect: (id: string | null) => void;
  known: (id: string) => boolean;
  onToggleKnown: (id: string) => (() => void) | undefined;
  showGone: boolean;
  onToggleGone: () => void;
}

const stop = (e: SyntheticEvent) => e.stopPropagation();

/**
 * 連想のシャボン玉。問題文の気になる部分をタップすると、そこから連想されるものが浮かぶ。
 * ほかの部分を見つけて「いらない」と分かった連想は、はじけて消える。
 */
export function Bubbles({
  problem,
  bubbles,
  popping,
  gone,
  active,
  selected,
  onSelect,
  known,
  onToggleKnown,
  showGone,
  onToggleGone,
}: Props) {
  const open = bubbles.find((b) => b.id === selected);
  if (bubbles.length === 0 && popping.length === 0 && gone.length === 0) return null;
  return (
    <div className="bubble-area">
      <ul className="bubbles" aria-label="連想">
        {/* 問題データの順に並べ、はじけるシャボン玉もその場所ではじけさせる */}
        {problem.associations.map((a) => {
          const floating = bubbles.indexOf(a);
          if (floating >= 0) {
            return (
              <li key={a.id}>
                <Bubble
                  problem={problem}
                  association={a}
                  index={floating}
                  dim={active !== null && a.fragmentId !== active}
                  selected={a.id === selected}
                  known={known(a.id)}
                  onSelect={() => onSelect(a.id === selected ? null : a.id)}
                />
              </li>
            );
          }
          if (!popping.some((p) => p.association.id === a.id)) return null;
          return (
            <li key={a.id} aria-hidden="true">
              <span className={`bubble is-popping ${thoughtHueClass(problem, a.id)}`}>
                <span className="bubble-text">
                  <Rich text={a.title} />
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      {open && (
        <div
          className={`bubble-detail ${thoughtHueClass(problem, open.id)}`}
          onMouseDown={stop}
          onTouchStart={stop}
        >
          <div className="bubble-detail-head">
            <strong>
              <Rich text={open.title} />
            </strong>
            <button type="button" className="close-button" aria-label="とじる" onClick={() => onSelect(null)}>
              ×
            </button>
          </div>
          {open.detail.trim() !== "" && (
            <p className="card-text">
              <Words text={open.detail} drag idPrefix={`w:bubble:${open.id}`} thoughtId={open.id} />
            </p>
          )}
          {open.graph && <Graph spec={open.graph} />}
          {onToggleKnown(open.id) && (
            <div className="card-actions">
              <button type="button" aria-pressed={known(open.id)} onClick={onToggleKnown(open.id)}>
                {known(open.id) ? "✓ もう分かる" : "もう分かる"}
              </button>
            </div>
          )}
        </div>
      )}

      {gone.length > 0 && (
        <div className="gone">
          <button type="button" className="link-button" aria-expanded={showGone} onClick={onToggleGone}>
            {showGone ? "消えた連想をかくす" : `消えた連想を見る（${gone.length}）`}
          </button>
          {showGone && (
            <ul className="gone-list">
              {gone.map(({ association: a, rejection: r }) => (
                <li key={a.id}>
                  <span className={`gone-name ${thoughtHueClass(problem, a.id)}`}>
                    <Rich text={a.title} />
                  </span>
                  <span className="gone-reason">
                    <Rich text={r.reason} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

interface BubbleProps {
  problem: Problem;
  association: Association;
  index: number;
  dim: boolean;
  selected: boolean;
  known: boolean;
  onSelect: () => void;
}

/** シャボン玉1つ。タップで説明が開き、つかむと思考ボードや解答ボードへ運べる。 */
function Bubble({ problem, association, index, dim, selected, known, onSelect }: BubbleProps) {
  const data: DragData = { kind: "card", thoughtId: association.id };
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: `bubble:${association.id}`,
    data,
    attributes: { roleDescription: "運べる連想" },
  });
  // 1つずつ少しずらして、ふわふわ浮かぶ・ぽんと出る動きを付ける
  const style = { "--i": index } as CSSProperties;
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

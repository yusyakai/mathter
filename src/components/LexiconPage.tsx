import type { MouseEvent } from "react";
import { axes, lexicon, terms } from "../data/lexicon";
import type { LexEntry, Vector } from "../types";
import { Rich } from "./Rich";

const axisLabel = new Map(axes.map((a) => [a.id, a.label]));

/** 軸ごとの近さを、横棒で見せる（右に伸びるほど近い、左に伸びるほど遠い）。 */
function Bars({ vector, reasons }: { vector: Vector; reasons?: LexEntry["reasons"] }) {
  const list = Object.entries(vector).sort((a, b) => b[1] - a[1]);
  return (
    <ul className="lex-bars">
      {list.map(([axis, v]) => (
        <li key={axis} className={v < 0 ? "is-far" : ""}>
          <span className="lex-axis">{axisLabel.get(axis) ?? axis}</span>
          <span className="lex-track" aria-hidden="true">
            <span
              className="lex-fill"
              style={v >= 0 ? { left: "50%", width: `${v * 50}%` } : { right: "50%", width: `${-v * 50}%` }}
            />
          </span>
          <span className="lex-value">{v > 0 ? `+${v}` : v}</span>
          {v < 0 && reasons?.[axis] && (
            <span className="lex-reason">
              消える理由：<Rich text={reasons[axis]} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * 連想辞書。よく出ることばごとの連想と、その近さ（軸ごとの向き）を見る。
 * 問題の着眼点をことばにひも付けると、ここの連想が自動で出て、ほかの着眼点と遠いものははじける。
 */
const units = [...new Set(terms.map((t) => t.unit))];

/** 単元へ飛ぶ（画面の切り替えに # を使っているので、ふつうのリンクの代わりにスクロールする） */
function jump(e: MouseEvent<HTMLAnchorElement>, index: number) {
  e.preventDefault();
  document.getElementById(`lex-${index}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function LexiconPage() {
  return (
    <main className="page">
      <p className="guide">
        よく出ることばごとに、思い浮かぶ連想をまとめた辞書です。問題を作るとき、着眼点をここのことばにひも付けるだけで、連想のシャボン玉が自動で出ます。
      </p>
      <p className="guide">
        連想ごとに、いくつかの「軸」との近さを −1〜1 で付けています（生成AIが、ことばの意味の近さを多くの数の組で表すのと同じ考え方を、先生が読める軸にしたものです）。問題のほかの着眼点のことばと遠い（赤い）連想は、その着眼点を見つけるとはじけて消えます。問題の中身と遠い連想は、はじめから出しません。「よく思い浮かぶ」の印があるものは、遠くても一度出して、はじけさせます。
      </p>
      <nav className="lex-units" aria-label="単元">
        {units.map((u) => (
          <a key={u} href={`#lex-${units.indexOf(u)}`} onClick={(e) => jump(e, units.indexOf(u))}>
            {u}
          </a>
        ))}
      </nav>
      {units.map((unit, ui) => (
        <section key={unit} id={`lex-${ui}`} className="lex-unit">
          <h2 className="page-heading">{unit}</h2>
          {terms
            .filter((t) => t.unit === unit)
            .map((t) => {
        const entries = lexicon.filter((e) => e.term === t.id);
        return (
          <section key={t.id} className="panel lex-term">
            <h2>
              <span className="flow-label">{t.label}</span>
              <span className="count">
                {t.aliases.length > 0 && `問題文で：${t.aliases.join("、")}`}
              </span>
            </h2>
            <ul className="lex-entries">
              {entries.map((e) => (
                <li key={e.id} className="lex-entry">
                  <div className="lex-entry-head">
                    <span className="lex-chip">
                      <Rich text={e.title} />
                    </span>
                    {e.common && <span className="status">よく思い浮かぶ</span>}
                  </div>
                  <p className="lex-detail">
                    <Rich text={e.detail} />
                  </p>
                  <Bars vector={e.vector} reasons={e.reasons} />
                </li>
              ))}
            </ul>
          </section>
        );
            })}
        </section>
      ))}
    </main>
  );
}

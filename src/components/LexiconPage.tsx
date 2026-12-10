import { useMemo, useRef, useState, type MouseEvent } from "react";
import { builtinLexicon } from "../data/lexicon";
import { builtinProblems, useCustomProblems } from "../library";
import { validateLexicon } from "../lexicon";
import { affectedProblems, lexiconChanges } from "../lexiconDiff";
import { discardDraft, draftIsStale, formatLexicon, parseLexicon, saveDraft, useDevState } from "../lexiconStore";
import type { LexEntry, LexiconData, Problem, Vector } from "../types";
import { AxesPanel, EntryForm, Impact, TermForm } from "./LexiconForms";
import { Rich } from "./Rich";

/** 軸ごとの近さを、横棒で見せる（右に伸びるほど近い、左に伸びるほど遠い）。 */
function Bars({ vector, reasons, lex }: { vector: Vector; reasons?: LexEntry["reasons"]; lex: LexiconData }) {
  const list = Object.entries(vector).sort((a, b) => b[1] - a[1]);
  return (
    <ul className="lex-bars">
      {list.map(([axis, v]) => (
        <li key={axis} className={v < 0 ? "is-far" : ""}>
          <span className="lex-axis">{lex.axes.find((a) => a.id === axis)?.label ?? axis}</span>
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

/** 単元へ飛ぶ（画面の切り替えに # を使っているので、ふつうのリンクの代わりにスクロールする） */
function jump(e: MouseEvent<HTMLAnchorElement>, index: number) {
  e.preventDefault();
  document.getElementById(`lex-${index}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function download(lex: LexiconData) {
  const blob = new Blob([formatLexicon(lex)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "lexicon.json";
  a.click();
  URL.revokeObjectURL(url);
}

/** 開発用：直した辞書の状態、変更点、書き出し・読み込み。 */
function DevBar({ lex, edited, problems }: { lex: LexiconData; edited: boolean; problems: Problem[] }) {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const errors = validateLexicon(lex);
  const changes = useMemo(() => lexiconChanges(builtinLexicon, lex), [lex]);
  const affected = useMemo(() => affectedProblems(problems, builtinLexicon, lex), [problems, lex]);

  const load = async (f: File) => {
    const parsed = parseLexicon(await f.text());
    if (typeof parsed === "string") {
      setMessage(parsed);
      return;
    }
    saveDraft(parsed);
    setMessage(`「${f.name}」を読み込みました。`);
  };

  return (
    <section className="panel dev-panel">
      <h2>開発用：辞書を直す</h2>
      <p className="guide">
        {edited
          ? "この端末で直した辞書を使っています。この端末の学習画面・問題を作る画面も、この辞書で動きます（ほかの人の画面は変わりません）。"
          : "「直す」「連想を足す」などで直すと、この端末にだけ保存されます。ほかの人の画面は変わりません。"}
        書き出したファイル（lexicon.json）を Claude Code に渡すと、アプリの辞書として取り込めます。
      </p>
      {edited && draftIsStale() && (
        <p className="message">
          直しはじめたあとで、アプリに入っている辞書が更新されました。いまの変更を書き出してから「直したものをすべて取り消す」で新しい辞書に戻し、直し直してください。
        </p>
      )}
      {message && <p className="message">{message}</p>}
      {errors.length > 0 && (
        <ul className="issues">
          {errors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {edited && (
        <details className="dev-changes" open>
          <summary>
            アプリの辞書からの変更：{changes.length}件。シャボン玉の出方が変わる問題：{affected.length}問
          </summary>
          <ul>
            {changes.map((c, i) => (
              <li key={i}>
                {c.what}を{c.kind}：<Rich text={c.name} />
              </li>
            ))}
          </ul>
          {affected.length > 0 && (
            <p>
              出方が変わる問題：
              {affected.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && "、"}
                  <a href={`#/p/${encodeURIComponent(p.id)}`}>{p.title}</a>
                </span>
              ))}
            </p>
          )}
        </details>
      )}
      <div className="toolbar">
        <button type="button" className="primary" onClick={() => download(lex)}>
          ファイルに書き出す
        </button>
        <button type="button" className="hint-button" onClick={() => file.current?.click()}>
          ファイルから読み込む
        </button>
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="辞書のファイル"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void load(f);
            e.target.value = "";
          }}
        />
        {edited && (
          <button
            type="button"
            className="hint-button"
            onClick={() => {
              if (window.confirm("直したものをすべて取り消して、アプリに入っている辞書に戻しますか？")) {
                discardDraft();
                setMessage("アプリに入っている辞書に戻しました。");
              }
            }}
          >
            直したものをすべて取り消す
          </button>
        )}
      </div>
    </section>
  );
}

type Editing =
  | { kind: "entry"; id?: string; term: string }
  | { kind: "term"; id?: string; unit: string };

/**
 * 連想辞書。よく出ることばごとの連想と、その近さ（軸ごとの向き）を見る。
 * 問題の着眼点をことばにひも付けると、ここの連想が自動で出て、ほかの着眼点と遠いものははじける。
 * 開発用の機能を入れた端末では、ここで辞書を直せる。
 */
export function LexiconPage() {
  const { dev, draft, active } = useDevState();
  const lex = active;
  const custom = useCustomProblems();
  const problems = useMemo(() => [...builtinProblems, ...custom], [custom]);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [impact, setImpact] = useState<string | null>(null);
  const units = [...new Set(lex.terms.map((t) => t.unit))];

  const save = (next: LexiconData) => {
    saveDraft(next);
    setEditing(null);
  };
  const isEditing = (e: Editing) => JSON.stringify(e) === JSON.stringify(editing);

  return (
    <main className="page">
      <p className="guide">
        よく出ることばごとに、思い浮かぶ連想をまとめた辞書です。問題を作るとき、着眼点をここのことばにひも付けるだけで、連想のシャボン玉が自動で出ます。
      </p>
      <p className="guide">
        連想ごとに、いくつかの「軸」との近さを −1〜1 で付けています（生成AIが、ことばの意味の近さを多くの数の組で表すのと同じ考え方を、先生が読める軸にしたものです）。問題のほかの着眼点のことばと遠い（赤い）連想は、その着眼点を見つけるとはじけて消えます。問題の中身と遠い連想は、はじめから出しません。「よく思い浮かぶ」の印があるものは、遠くても一度出して、はじけさせます。
      </p>
      {dev && <DevBar lex={lex} edited={!!draft} problems={problems} />}
      <nav className="lex-units" aria-label="単元">
        {units.map((u, i) => (
          <a key={u} href={`#lex-${i}`} onClick={(e) => jump(e, i)}>
            {u}
          </a>
        ))}
      </nav>
      {units.map((unit, ui) => (
        <section key={unit} id={`lex-${ui}`} className="lex-unit">
          <h2 className="page-heading">{unit}</h2>
          {lex.terms
            .filter((t) => t.unit === unit)
            .map((t) => {
              const entries = lex.entries.filter((e) => e.term === t.id);
              const termEdit: Editing = { kind: "term", id: t.id, unit };
              const newEntry: Editing = { kind: "entry", term: t.id };
              return (
                <section key={t.id} className="panel lex-term">
                  <h2>
                    <span className="flow-label">{t.label}</span>
                    <span className="count">{t.aliases.length > 0 && `問題文で：${t.aliases.join("、")}`}</span>
                  </h2>
                  {dev && (
                    <div className="toolbar">
                      <button type="button" className="hint-button" onClick={() => setEditing(termEdit)}>
                        ことばを直す
                      </button>
                      <button type="button" className="hint-button" onClick={() => setEditing(newEntry)}>
                        連想を足す
                      </button>
                      <button
                        type="button"
                        className="hint-button"
                        aria-expanded={impact === t.id}
                        onClick={() => setImpact(impact === t.id ? null : t.id)}
                      >
                        問題での出方
                      </button>
                    </div>
                  )}
                  {dev && isEditing(termEdit) && (
                    <TermForm lex={lex} term={t} unit={unit} problems={problems} onSave={save} onCancel={() => setEditing(null)} />
                  )}
                  {dev && impact === t.id && (
                    <Impact problems={problems} termId={t.id} lex={lex} before={draft ? builtinLexicon : undefined} />
                  )}
                  <ul className="lex-entries">
                    {entries.map((e) => {
                      const entryEdit: Editing = { kind: "entry", id: e.id, term: t.id };
                      return (
                        <li key={e.id} className="lex-entry">
                          {dev && isEditing(entryEdit) ? (
                            <EntryForm lex={lex} entry={e} termId={t.id} problems={problems} onSave={save} onCancel={() => setEditing(null)} />
                          ) : (
                            <>
                              <div className="lex-entry-head">
                                <span className="lex-chip">
                                  <Rich text={e.title} />
                                </span>
                                {e.common && <span className="status">よく思い浮かぶ</span>}
                                {dev && (
                                  <button type="button" className="hint-button" onClick={() => setEditing(entryEdit)}>
                                    直す
                                  </button>
                                )}
                              </div>
                              <p className="lex-detail">
                                <Rich text={e.detail} />
                              </p>
                              <Bars vector={e.vector} reasons={e.reasons} lex={lex} />
                            </>
                          )}
                        </li>
                      );
                    })}
                    {dev && isEditing(newEntry) && (
                      <li className="lex-entry">
                        <EntryForm lex={lex} termId={t.id} problems={problems} onSave={save} onCancel={() => setEditing(null)} />
                      </li>
                    )}
                  </ul>
                </section>
              );
            })}
          {dev &&
            (isEditing({ kind: "term", unit }) ? (
              <section className="panel lex-term">
                <TermForm lex={lex} unit={unit} problems={problems} onSave={save} onCancel={() => setEditing(null)} />
              </section>
            ) : (
              <button type="button" className="hint-button" onClick={() => setEditing({ kind: "term", unit })}>
                ＋「{unit}」にことばを足す
              </button>
            ))}
        </section>
      ))}
      {dev && (
        <>
          {isEditing({ kind: "term", unit: "" }) ? (
            <section className="panel lex-term">
              <TermForm lex={lex} unit="" problems={problems} onSave={save} onCancel={() => setEditing(null)} />
            </section>
          ) : (
            <button type="button" className="hint-button" onClick={() => setEditing({ kind: "term", unit: "" })}>
              ＋ 新しい単元のことばを足す
            </button>
          )}
          <AxesPanel lex={lex} onSave={saveDraft} />
        </>
      )}
    </main>
  );
}

import { useState } from "react";
import { patterns } from "../data/patterns";
import { displayLength, TITLE_GUIDE } from "../editor/draft";
import { closeness, FAR } from "../lexicon";
import { freshId, outcomeText, sameOutcome, termUses } from "../lexiconDiff";
import type { Axis, LexEntry, LexiconData, Problem, Term, Vector } from "../types";
import { Rich } from "./Rich";
import { TextField } from "./TextField";

/*
 * 開発用の機能：連想辞書を直す入力欄（連想・ことば・軸）。
 * id は作る人に見せず、ここで自動で付ける。
 */

interface Row {
  axis: string;
  value: number;
  reason: string;
}

const round = (v: number) => Math.round(v * 100) / 100;

function rowsOf(vector: Vector, reasons?: Record<string, string>): Row[] {
  return Object.entries(vector).map(([axis, value]) => ({ axis, value, reason: reasons?.[axis] ?? "" }));
}

function vectorOf(rows: Row[]): Vector {
  return Object.fromEntries(rows.map((r) => [r.axis, round(r.value)]));
}

/** 軸ごとの近さを入れる欄。遠い（負の）軸には、消える理由も入れられる。 */
function VectorRows({
  rows,
  axes,
  withReasons,
  onChange,
}: {
  rows: Row[];
  axes: Axis[];
  withReasons: boolean;
  onChange: (rows: Row[]) => void;
}) {
  const label = (id: string) => axes.find((a) => a.id === id)?.label ?? id;
  const unused = axes.filter((a) => !rows.some((r) => r.axis === a.id));
  const set = (i: number, patch: Partial<Row>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="vector-rows">
      <span className="field-label">近さ（軸ごとに −1〜1。正は近い、負は遠い）</span>
      {rows.map((r, i) => (
        <div key={r.axis} className={`vector-row${r.value < 0 ? " is-far" : ""}`}>
          <span className="vector-axis">{label(r.axis)}</span>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.1}
            value={r.value}
            aria-label={`「${label(r.axis)}」との近さ`}
            onChange={(e) => set(i, { value: round(Number(e.target.value)) })}
          />
          <input
            type="number"
            min={-1}
            max={1}
            step={0.1}
            value={r.value}
            aria-label={`「${label(r.axis)}」との近さ（数）`}
            onChange={(e) => set(i, { value: Number(e.target.value) })}
          />
          <button type="button" className="hint-button" onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            外す
          </button>
          {withReasons && r.value < 0 && (
            <div className="vector-reason">
              <TextField
                label={`「${label(r.axis)}」の問題で消える理由（空なら「〜とは遠い連想なので、使わない。」と出る）`}
                value={r.reason}
                onChange={(reason) => set(i, { reason })}
              />
            </div>
          )}
        </div>
      ))}
      {unused.length > 0 && (
        <select
          aria-label="近さをはかる軸を足す"
          value=""
          onChange={(e) => e.target.value && onChange([...rows, { axis: e.target.value, value: 0.5, reason: "" }])}
        >
          <option value="">＋ 軸を足す</option>
          {unused.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

/** 問題での出方（ことばにひも付いた着眼点ごと）。before があれば、変わったところに印を付ける。 */
export function Impact({
  problems,
  termId,
  lex,
  before,
  focus,
}: {
  problems: Problem[];
  termId: string;
  lex: LexiconData;
  before?: LexiconData;
  /** この連想だけを見る */
  focus?: string;
}) {
  const uses = termUses(problems, termId, lex, before);
  if (uses.length === 0) return <p className="guide">このことばにひも付いた着眼点のある問題は、まだありません。</p>;
  return (
    <ul className="impact">
      {uses.map((u) => (
        <li key={`${u.problem.id}-${u.fragmentId}`}>
          <a href={`#/p/${encodeURIComponent(u.problem.id)}`}>{u.problem.title}</a>
          <span className="impact-fragment">
            着眼点「<Rich text={u.problem.segments.filter((s) => s.fragmentId === u.fragmentId).map((s) => s.text).join("")} />」
          </span>
          <ul>
            {u.results
              .filter((r) => !focus || r.entryId === focus)
              .map((r) => {
                const changed = before !== undefined && !sameOutcome(r.outcome, r.before);
                return (
                  <li key={r.entryId} className={`impact-${r.outcome.kind}${changed ? " is-changed" : ""}`}>
                    <span className="lex-chip">
                      <Rich text={r.title} />
                    </span>{" "}
                    <Rich text={outcomeText(r.outcome, u.problem)} />
                    {changed && (
                      <span className="impact-before">
                        （前は：{r.before ? <Rich text={outcomeText(r.before, u.problem)} /> : "辞書になかった"}）
                      </span>
                    )}
                  </li>
                );
              })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** 連想を足す・直す。 */
export function EntryForm({
  lex,
  entry,
  termId,
  problems,
  onSave,
  onCancel,
}: {
  lex: LexiconData;
  /** 直す連想（足すときは undefined） */
  entry?: LexEntry;
  termId: string;
  problems: Problem[];
  onSave: (next: LexiconData) => void;
  onCancel: () => void;
}) {
  const [term, setTerm] = useState(entry?.term ?? termId);
  const [title, setTitle] = useState(entry?.title ?? "");
  const [detail, setDetail] = useState(entry?.detail ?? "");
  const [rows, setRows] = useState<Row[]>(() =>
    entry ? rowsOf(entry.vector, entry.reasons) : rowsOf(lex.terms.find((t) => t.id === termId)?.vector ?? {}),
  );
  const [common, setCommon] = useState(entry?.common ?? false);
  const [patternId, setPatternId] = useState(entry?.patternId ?? "");

  const id = entry?.id ?? freshId(`lx-${term.replace(/^t-/, "")}-`, lex.entries.map((e) => e.id));
  const reasons = Object.fromEntries(rows.filter((r) => r.value < 0 && r.reason.trim() !== "").map((r) => [r.axis, r.reason.trim()]));
  const built: LexEntry = {
    id,
    term,
    title: title.trim(),
    detail: detail.trim(),
    vector: vectorOf(rows),
    ...(Object.keys(reasons).length ? { reasons } : {}),
    ...(common ? { common: true } : {}),
    ...(patternId ? { patternId } : {}),
    ...(entry?.graph ? { graph: entry.graph } : {}),
  };
  const next: LexiconData = {
    ...lex,
    entries: entry ? lex.entries.map((e) => (e.id === entry.id ? built : e)) : [...lex.entries, built],
  };

  const ownTerm = lex.terms.find((t) => t.id === term);
  const own = ownTerm ? closeness(built.vector, ownTerm.vector) : 0;
  const problemsList: string[] = [];
  if (built.title === "") problemsList.push("連想のことばを入れてください。");
  if (built.detail === "") problemsList.push("くわしい説明を入れてください。");
  if (rows.some((r) => !(r.value >= -1 && r.value <= 1))) problemsList.push("近さは −1〜1 にしてください。");
  if (ownTerm && own <= FAR) problemsList.push(`自分のことば「${ownTerm.label}」と遠くなっています。自分のことばを見つけるとはじけてしまいます。`);
  const notes: string[] = [];
  if (displayLength(built.title) > TITLE_GUIDE) notes.push(`連想のことばが長めです（目安は${TITLE_GUIDE}字まで）。`);

  const remove = () => {
    if (entry && window.confirm(`連想「${entry.title}」を辞書から消しますか？`)) {
      onSave({ ...lex, entries: lex.entries.filter((e) => e.id !== entry.id) });
    }
  };

  return (
    <div className="lex-form">
      <label className="field">
        <span className="field-label">ことば</span>
        <select value={term} onChange={(e) => setTerm(e.target.value)}>
          {[...new Set(lex.terms.map((t) => t.unit))].map((unit) => (
            <optgroup key={unit} label={unit}>
              {lex.terms
                .filter((t) => t.unit === unit)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <TextField label="連想（シャボン玉に出ることば。単語か短い文）" value={title} onChange={setTitle} tools />
      <TextField label="くわしい説明（なぜそう考えるか・どう使うか）" value={detail} onChange={setDetail} rows={3} tools />
      <VectorRows rows={rows} axes={lex.axes} withReasons onChange={setRows} />
      <p className="guide">自分のことば「{ownTerm?.label}」との近さ：{round(own)}</p>
      <label className="check">
        <input type="checkbox" checked={common} onChange={(e) => setCommon(e.target.checked)} />
        よく思い浮かぶ（問題の中身と遠くても一度出して、はじけさせる）
      </label>
      <label className="field">
        <span className="field-label">連想の型（連想ノートに貯まる）</span>
        <select value={patternId} onChange={(e) => setPatternId(e.target.value)}>
          <option value="">型なし</option>
          {[...new Set(patterns.map((p) => p.unit))].map((unit) => (
            <optgroup key={unit} label={unit}>
              {patterns
                .filter((p) => p.unit === unit)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {`${p.trigger} → ${p.idea}`.replace(/\$/g, "")}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      {(problemsList.length > 0 || notes.length > 0) && (
        <ul className="issues">
          {problemsList.map((m) => (
            <li key={m}>{m}</li>
          ))}
          {notes.map((m) => (
            <li key={m} className="is-note">
              {m}
            </li>
          ))}
        </ul>
      )}
      <h3 className="lex-form-heading">保存すると、問題での出方はこうなる</h3>
      <Impact problems={problems} termId={term} lex={next} before={lex} focus={id} />
      <div className="card-actions">
        {entry && (
          <button type="button" onClick={remove}>
            この連想を消す
          </button>
        )}
        <button type="button" onClick={onCancel}>
          やめる
        </button>
        <button type="button" className="primary" disabled={problemsList.length > 0} onClick={() => onSave(next)}>
          保存
        </button>
      </div>
    </div>
  );
}

/** ことばを足す・直す。 */
export function TermForm({
  lex,
  term,
  unit,
  problems,
  onSave,
  onCancel,
}: {
  lex: LexiconData;
  term?: Term;
  unit: string;
  problems: Problem[];
  onSave: (next: LexiconData) => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(term?.label ?? "");
  const [unitName, setUnitName] = useState(term?.unit ?? unit);
  const [aliases, setAliases] = useState(term?.aliases.join("、") ?? "");
  const [rows, setRows] = useState<Row[]>(() => rowsOf(term?.vector ?? {}));

  const id = term?.id ?? freshId("t-new", lex.terms.map((t) => t.id));
  const built: Term = {
    id,
    label: label.trim(),
    unit: unitName.trim(),
    aliases: aliases.split(/[、,，\n]/).map((a) => a.trim()).filter((a) => a !== ""),
    vector: vectorOf(rows),
  };
  const next: LexiconData = { ...lex, terms: term ? lex.terms.map((t) => (t.id === term.id ? built : t)) : [...lex.terms, built] };
  const issues: string[] = [];
  if (built.label === "") issues.push("ことばを入れてください。");
  if (built.unit === "") issues.push("単元を入れてください。");
  if (rows.length === 0) issues.push("近さの軸を1つ以上足してください。");
  const farOwn = lex.entries.filter((e) => e.term === id && closeness(e.vector, built.vector) <= FAR);
  if (farOwn.length) issues.push(`このことばの連想「${farOwn.map((e) => e.title).join("」「")}」と遠くなります。`);

  const used = problems.filter((p) => p.fragments.some((f) => f.term === id));
  const hasEntries = lex.entries.some((e) => e.term === id);
  const remove = () => {
    if (term && window.confirm(`ことば「${term.label}」を辞書から消しますか？`)) {
      onSave({ ...lex, terms: lex.terms.filter((t) => t.id !== term.id) });
    }
  };

  return (
    <div className="lex-form">
      <TextField label="ことば（辞書での名前）" value={label} onChange={setLabel} />
      <label className="field">
        <span className="field-label">単元</span>
        <input type="text" list="lex-units" value={unitName} onChange={(e) => setUnitName(e.target.value)} />
        <datalist id="lex-units">
          {[...new Set(lex.terms.map((t) => t.unit))].map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </label>
      <TextField
        label="問題文での書き方（「、」で区切る。問題を作る画面で、このことばを自動で選ぶのに使う）"
        value={aliases}
        onChange={setAliases}
      />
      <VectorRows rows={rows} axes={lex.axes} withReasons={false} onChange={setRows} />
      {issues.length > 0 && (
        <ul className="issues">
          {issues.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {term && (
        <>
          <h3 className="lex-form-heading">保存すると、問題での出方はこうなる</h3>
          <Impact problems={problems} termId={id} lex={next} before={lex} />
        </>
      )}
      <div className="card-actions">
        {term && (
          <button
            type="button"
            onClick={remove}
            disabled={hasEntries || used.length > 0}
            title={hasEntries ? "先に、このことばの連想を消してください" : used.length ? "このことばを使っている問題があります" : undefined}
          >
            このことばを消す
          </button>
        )}
        <button type="button" onClick={onCancel}>
          やめる
        </button>
        <button type="button" className="primary" disabled={issues.length > 0} onClick={() => onSave(next)}>
          保存
        </button>
      </div>
      {term && (hasEntries || used.length > 0) && (
        <p className="guide">
          {hasEntries ? "連想が付いているあいだは消せません。" : `このことばを使っている問題（${used.map((p) => p.title).join("、")}）があるので消せません。`}
        </p>
      )}
    </div>
  );
}

/** 軸（近さをはかる向き）の一覧。名前を直す、足す、使っていないものを消す。 */
export function AxesPanel({ lex, onSave }: { lex: LexiconData; onSave: (next: LexiconData) => void }) {
  const [label, setLabel] = useState("");
  const uses = (id: string) =>
    lex.terms.filter((t) => id in t.vector).length + lex.entries.filter((e) => id in e.vector).length;
  return (
    <details className="panel lex-axes">
      <summary>軸（近さをはかる向き）を直す・足す</summary>
      <p className="guide">軸の名前は、連想がはじけたときの理由（「〜とは遠い連想なので、使わない。」）にも出ます。</p>
      <ul>
        {lex.axes.map((a) => (
          <li key={a.id}>
            <input
              type="text"
              defaultValue={a.label}
              aria-label="軸の名前"
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v !== "" && v !== a.label) onSave({ ...lex, axes: lex.axes.map((x) => (x.id === a.id ? { ...x, label: v } : x)) });
              }}
            />
            <span className="count">{uses(a.id)}か所で使用</span>
            {uses(a.id) === 0 && (
              <button type="button" className="hint-button" onClick={() => onSave({ ...lex, axes: lex.axes.filter((x) => x.id !== a.id) })}>
                消す
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className="toolbar">
        <input type="text" value={label} placeholder="新しい軸の名前" aria-label="新しい軸の名前" onChange={(e) => setLabel(e.target.value)} />
        <button
          type="button"
          className="primary"
          disabled={label.trim() === ""}
          onClick={() => {
            onSave({ ...lex, axes: [...lex.axes, { id: freshId("ax", lex.axes.map((a) => a.id)), label: label.trim() }] });
            setLabel("");
          }}
        >
          軸を足す
        </button>
      </div>
    </details>
  );
}

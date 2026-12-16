import { useMemo, useState } from "react";
import { patterns } from "../data/patterns";
import { displayLength, TITLE_GUIDE } from "../editor/draft";
import { builtinProblems } from "../library";
import {
  chance,
  corpusOf,
  entriesOf,
  entryTitle,
  findTerms,
  fragmentText,
  methodOf,
  termOf,
  unitLexicon,
  validateLexicon,
} from "../lexicon";
import { freshId, outcomeText, sameOutcome, termUses } from "../lexiconDiff";
import type { LexEntry, LexExample, LexiconData, LexRule, Method, Problem, Term } from "../types";
import { Rich } from "./Rich";
import { TextField } from "./TextField";

/*
 * 開発用の機能：連想辞書を直す入力欄（ことば・連想・解き方・問題文の例）。
 * id は作る人に見せず、ここで自動で付ける。
 */

const percent = (p: number) => `${Math.round(p * 100)}%`;
const units = (items: { unit: string }[]) => [...new Set(items.map((x) => x.unit))];

/** 辞書のある単元（連想の単元と、解き方の単元）。 */
export function lexUnits(lex: LexiconData): string[] {
  return [...new Set([...lex.entries.flatMap((e) => e.units), ...lex.methods.map((m) => m.unit)])].filter((u) => u.trim() !== "").sort();
}

/** 直した辞書で新しく出る問題点（もとからあるものは出さない）。 */
function newErrors(before: LexiconData, after: LexiconData): string[] {
  const old = new Set(validateLexicon(before));
  return validateLexicon(after).filter((e) => !old.has(e));
}

function Issues({ errors, notes = [] }: { errors: string[]; notes?: string[] }) {
  if (errors.length === 0 && notes.length === 0) return null;
  return (
    <ul className="issues">
      {errors.map((m) => (
        <li key={m}>{m}</li>
      ))}
      {notes.map((m) => (
        <li key={m} className="is-note">
          {m}
        </li>
      ))}
    </ul>
  );
}

/** 解き方を選ぶ欄（単元ごとにまとめる）。 */
function MethodSelect({
  lex,
  value,
  label,
  exclude = [],
  onChange,
}: {
  lex: LexiconData;
  value: string;
  label: string;
  exclude?: string[];
  onChange: (id: string) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{value === "" ? label : "選ばない"}</option>
      {units(lex.methods).map((unit) => (
        <optgroup key={unit} label={unit}>
          {lex.methods
            .filter((m) => m.unit === unit && (m.id === value || !exclude.includes(m.id)))
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.title.replace(/\$/g, "")}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}

/** ことばを選ぶ欄（単元ごとにまとめる）。 */
function TermSelect({
  lex,
  value,
  label,
  exclude = [],
  onChange,
}: {
  lex: LexiconData;
  value: string;
  label: string;
  exclude?: string[];
  onChange: (id: string) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {units(lex.terms).map((unit) => (
        <optgroup key={unit} label={unit}>
          {lex.terms
            .filter((t) => t.unit === unit && (t.id === value || !exclude.includes(t.id)))
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.label.replace(/\$/g, "")}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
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
            着眼点「<Rich text={fragmentText(u.problem, u.fragmentId)} />」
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
                    <Rich text={outcomeText(r.outcome, u.problem, u.fragmentId)} />
                    {changed && (
                      <span className="impact-before">
                        （前は：{r.before ? <Rich text={outcomeText(r.before, u.problem, u.fragmentId)} /> : "辞書になかった"}）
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

/** 連想（ことば → 解き方）を足す・直す。 */
export function EntryForm({
  lex,
  entry,
  termId,
  unit,
  methodId,
  problems,
  onSave,
  onCancel,
}: {
  lex: LexiconData;
  /** 直す連想（足すときは undefined） */
  entry?: LexEntry;
  termId: string;
  /** 足すときに入れる単元の辞書 */
  unit?: string;
  /** 足すときに、はじめから選んでおく解き方 */
  methodId?: string;
  problems: Problem[];
  onSave: (next: LexiconData) => void;
  onCancel: () => void;
}) {
  const [term, setTerm] = useState(entry?.term ?? termId);
  const [method, setMethod] = useState(entry?.method ?? methodId ?? "");
  const [title, setTitle] = useState(entry?.title ?? "");
  const [detail, setDetail] = useState(entry?.detail ?? "");
  const [units, setUnits] = useState<string[]>(entry?.units ?? (unit ? [unit] : []));
  const allUnits = lexUnits(lex);

  const m = methodOf(method, lex);
  const id = entry?.id ?? freshId(`${term.replace(/^t-/, "")}.`, lex.entries.map((e) => e.id));
  const built: LexEntry = {
    id,
    term,
    method,
    units,
    ...(title.trim() !== "" ? { title: title.trim() } : {}),
    ...(detail.trim() !== "" ? { detail: detail.trim() } : {}),
  };
  const next: LexiconData = {
    ...lex,
    entries: entry ? lex.entries.map((e) => (e.id === entry.id ? built : e)) : [...lex.entries, built],
  };
  const errors: string[] = [];
  if (!m) errors.push("解き方を選んでください。");
  if (units.length === 0) errors.push("どの単元の辞書に入れるかを選んでください。");
  if (lex.entries.some((e) => e.id !== id && e.term === term && e.method === method)) {
    errors.push("このことばには、同じ解き方の連想がもうあります。");
  }
  const notes: string[] = [];
  if (displayLength(entryTitle(built, next)) > TITLE_GUIDE) notes.push(`連想の言い方が長めです（目安は${TITLE_GUIDE}字まで）。`);
  const stat = m ? chance(term, method, next) : undefined;

  const remove = () => {
    if (entry && window.confirm(`連想「${entryTitle(entry, lex).replace(/\$/g, "")}」を辞書から消しますか？`)) {
      onSave({ ...lex, entries: lex.entries.filter((e) => e.id !== entry.id) });
    }
  };

  return (
    <div className="lex-form">
      <label className="field">
        <span className="field-label">ことば</span>
        <TermSelect lex={lex} value={term} label="ことばを選ぶ" onChange={setTerm} />
      </label>
      <label className="field">
        <span className="field-label">思い浮かぶ解き方</span>
        <MethodSelect lex={lex} value={method} label="解き方を選ぶ" onChange={setMethod} />
      </label>
      <fieldset className="field extra-units">
        <legend className="field-label">入れる単元の辞書（その単元の問題にだけ出ます）</legend>
        {allUnits.map((u) => (
          <label key={u} className="check">
            <input
              type="checkbox"
              checked={units.includes(u)}
              onChange={(e) => setUnits(e.target.checked ? [...units, u] : units.filter((x) => x !== u))}
            />
            {u}
          </label>
        ))}
      </fieldset>
      {m && (
        <p className="guide">
          解き方の言い方：<Rich text={m.title} />。説明：<Rich text={m.detail} />
        </p>
      )}
      <TextField label="このことばのときだけの言い方（空なら、解き方の言い方）" value={title} onChange={setTitle} tools />
      <p className="guide">言い方に［ことば］と書くと、問題では押したことばに置きかわります（例：「個数＝［ことば］」は「5個」を押すと「個数＝5個」）。</p>
      <TextField label="このことばのときだけの説明（空なら、解き方の説明）" value={detail} onChange={setDetail} rows={2} tools />
      {stat && (
        <p className="guide">
          問題文の例で：「{termOf(term, lex)?.label}」が出てくる{stat.n}問のうち、この解き方を使ったのは{stat.k}問（起こりやすさ
          {percent(stat.p)}）。{stat.k === 0 && "使った例がないので、小さく出ます。ページの上の「問題文を読み込む」で例を足すと大きくなります。"}
        </p>
      )}
      <Issues errors={errors} notes={notes} />
      {m && (
        <>
          <h3 className="lex-form-heading">保存すると、問題での出方はこうなる</h3>
          <Impact problems={problems} termId={term} lex={next} before={lex} focus={id} />
        </>
      )}
      <div className="card-actions">
        {entry && (
          <button type="button" onClick={remove}>
            この連想を消す
          </button>
        )}
        <button type="button" onClick={onCancel}>
          やめる
        </button>
        <button type="button" className="primary" disabled={errors.length > 0} onClick={() => onSave(next)}>
          保存
        </button>
      </div>
    </div>
  );
}

const splitAliases = (text: string) =>
  text
    .split(/[、,，\n]/)
    .map((a) => a.trim())
    .filter((a) => a !== "");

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

  const id = term?.id ?? freshId("t-new", lex.terms.map((t) => t.id));
  const built: Term = { id, label: label.trim(), unit: unitName.trim(), aliases: splitAliases(aliases) };
  const next: LexiconData = { ...lex, terms: term ? lex.terms.map((t) => (t.id === term.id ? built : t)) : [...lex.terms, built] };
  const errors = newErrors(lex, next);
  if (built.label === "") errors.push("ことばを入れてください。");
  if (built.unit === "") errors.push("単元を入れてください。");
  const found = useMemo(() => corpusOf(next).byTerm.get(id)?.length ?? 0, [next, id]);

  const used = problems.filter((p) => p.fragments.some((f) => f.term === id));
  const hasEntries = lex.entries.some((e) => e.term === id);
  const inExamples = lex.examples.some((x) => x.terms?.includes(id));
  const blocked = hasEntries
    ? "連想が付いているあいだは消せません。"
    : used.length > 0
      ? `このことばを使っている問題（${used.map((p) => p.title).join("、")}）があるので消せません。`
      : inExamples
        ? "このことばを指定している問題文の例があるので消せません。"
        : "";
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
          {units(lex.terms).map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </label>
      <TextField
        label="問題文での書き方（「、」で区切る。言いかえず、問題文に出る形で書く。例：並べ、並び、並ぶ）"
        value={aliases}
        onChange={setAliases}
      />
      <p className="guide">
        この書き方で見つかる問題文の例：{found}問。問題文に長い書き方と短い書き方の両方があるときは、長い方のことばとして数えます（「最大公約数」の中の「約数」は数えない）。
      </p>
      <Issues errors={errors} />
      {term && (
        <>
          <h3 className="lex-form-heading">保存すると、問題での出方はこうなる</h3>
          <Impact problems={problems} termId={id} lex={next} before={lex} />
        </>
      )}
      <div className="card-actions">
        {term && (
          <button type="button" onClick={remove} disabled={blocked !== ""} title={blocked || undefined}>
            このことばを消す
          </button>
        )}
        <button type="button" onClick={onCancel}>
          やめる
        </button>
        <button type="button" className="primary" disabled={errors.length > 0} onClick={() => onSave(next)}>
          保存
        </button>
      </div>
      {term && blocked && <p className="guide">{blocked}</p>}
    </div>
  );
}

/** 解き方を足す・直す。 */
function MethodForm({
  lex,
  method,
  onSave,
  onCancel,
}: {
  lex: LexiconData;
  method?: Method;
  onSave: (next: LexiconData) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(method?.title ?? "");
  const [unit, setUnit] = useState(method?.unit ?? "");
  const [detail, setDetail] = useState(method?.detail ?? "");
  const [patternId, setPatternId] = useState(method?.patternId ?? "");

  const id = method?.id ?? freshId("m-new", lex.methods.map((m) => m.id));
  const built: Method = {
    id,
    unit: unit.trim(),
    title: title.trim(),
    detail: detail.trim(),
    ...(patternId ? { patternId } : {}),
    ...(method?.graph ? { graph: method.graph } : {}),
  };
  const next: LexiconData = {
    ...lex,
    methods: method ? lex.methods.map((m) => (m.id === method.id ? built : m)) : [...lex.methods, built],
  };
  const errors = newErrors(lex, next);
  const notes: string[] = [];
  if (displayLength(built.title) > TITLE_GUIDE) notes.push(`言い方が長めです（目安は${TITLE_GUIDE}字まで）。`);
  const uses = lex.entries.filter((e) => e.method === id).length;
  const inExamples = lex.examples.filter((x) => x.methods.includes(id)).length;
  const remove = () => {
    if (method && window.confirm(`解き方「${method.title.replace(/\$/g, "")}」を辞書から消しますか？`)) {
      onSave({ ...lex, methods: lex.methods.filter((m) => m.id !== method.id) });
    }
  };

  return (
    <div className="lex-form">
      <TextField label="解き方（シャボン玉に出る言い方。単語か短い文）" value={title} onChange={setTitle} tools />
      <label className="field">
        <span className="field-label">単元</span>
        <input type="text" list="lex-method-units" value={unit} onChange={(e) => setUnit(e.target.value)} />
        <datalist id="lex-method-units">
          {units(lex.methods).map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </label>
      <TextField label="くわしい説明（思考ボードの雲をタップすると出る）" value={detail} onChange={setDetail} rows={3} tools />
      <label className="field">
        <span className="field-label">連想の型（連想ノートに貯まる）</span>
        <select value={patternId} onChange={(e) => setPatternId(e.target.value)}>
          <option value="">型なし（連想ノートには貯まらない）</option>
          {units(patterns).map((u) => (
            <optgroup key={u} label={u}>
              {patterns
                .filter((p) => p.unit === u)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {`${p.trigger} → ${p.idea}`.replace(/\$/g, "")}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      <Issues errors={errors} notes={notes} />
      {method && (
        <p className="guide">
          この解き方を使う連想：{uses}個。使う問題文の例：{inExamples}問。
        </p>
      )}
      <div className="card-actions">
        {method && (
          <button
            type="button"
            onClick={remove}
            disabled={uses > 0 || inExamples > 0}
            title={uses > 0 || inExamples > 0 ? "連想や問題文の例で使っているあいだは消せません" : undefined}
          >
            この解き方を消す
          </button>
        )}
        <button type="button" onClick={onCancel}>
          やめる
        </button>
        <button type="button" className="primary" disabled={errors.length > 0} onClick={() => onSave(next)}>
          保存
        </button>
      </div>
    </div>
  );
}

/** 解き方の一覧。直す・足す。 */
export function MethodsPanel({ lex, onSave }: { lex: LexiconData; onSave: (next: LexiconData) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const save = (next: LexiconData) => {
    onSave(next);
    setEditing(null);
  };
  return (
    <details className="panel lex-methods">
      <summary>解き方（{lex.methods.length}個）を直す・足す</summary>
      <p className="guide">
        解き方は、ことばから思い浮かぶ連想の中身です。いくつものことばから同じ解き方が思い浮かびます（「何通り」からも「選ぶ」からも「組合せ」）。言い方や説明を直すと、その解き方を使うすべての連想が変わります。
      </p>
      {units(lex.methods).map((u) => (
        <section key={u}>
          <h3 className="lex-form-heading">{u}</h3>
          <ul className="lex-method-list">
            {lex.methods
              .filter((m) => m.unit === u)
              .map((m) => (
                <li key={m.id}>
                  {editing === m.id ? (
                    <MethodForm lex={lex} method={m} onSave={save} onCancel={() => setEditing(null)} />
                  ) : (
                    <>
                      <span className="lex-chip">
                        <Rich text={m.title} />
                      </span>
                      <span className="count">連想{lex.entries.filter((e) => e.method === m.id).length}個</span>
                      <button type="button" className="hint-button" onClick={() => setEditing(m.id)}>
                        直す
                      </button>
                    </>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
      {editing === "" ? (
        <MethodForm lex={lex} onSave={save} onCancel={() => setEditing(null)} />
      ) : (
        <button type="button" className="hint-button" onClick={() => setEditing("")}>
          ＋ 解き方を足す
        </button>
      )}
    </details>
  );
}

/** 問題文の例の問題文（内蔵の問題なら、その問題文）。 */
function exampleText(x: LexExample): string {
  if (x.text) return x.text;
  const p = builtinProblems.find((q) => q.id === x.problem);
  return p ? p.segments.map((s) => s.text).join("") : "";
}

/** 問題文の例の一覧。消すこともできる。 */
export function ExampleList({
  lex,
  examples,
  onRemove,
}: {
  lex: LexiconData;
  examples: LexExample[];
  /** あれば、消すボタンを出す */
  onRemove?: (id: string) => void;
}) {
  const docs = corpusOf(lex).docs;
  return (
    <ul className="lex-examples">
      {examples.map((x) => {
        const doc = docs.find((d) => d.id === x.id);
        const p = x.problem ? builtinProblems.find((q) => q.id === x.problem) : undefined;
        return (
          <li key={x.id}>
            <div className="lex-example-text">
              {p && (
                <a href={`#/p/${encodeURIComponent(p.id)}`} className="lex-example-source">
                  内蔵の問題「{p.title}」
                </a>
              )}
              <Rich text={exampleText(x)} />
            </div>
            <div className="lex-example-tags">
              <span className="count">ことば：</span>
              {[...(doc?.terms ?? [])].map((t) => (
                <span key={t} className="lex-tag">
                  {termOf(t, lex)?.label.replace(/\$/g, "") ?? t}
                </span>
              ))}
              <span className="count">解き方：</span>
              {x.methods.map((m) => (
                <span key={m} className="lex-tag is-method">
                  <Rich text={methodOf(m, lex)?.title ?? m} />
                </span>
              ))}
              {onRemove && (
                <button
                  type="button"
                  className="hint-button"
                  onClick={() => window.confirm("この問題文の例を消しますか？") && onRemove(x.id)}
                >
                  消す
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * 問題文を読み込んで、問題文の例を足す。ことばは問題文から自動で見つけ、使う解き方を選ぶ。
 * 足すと、ことばと解き方の近さ・ことばどうしの近さが計算し直される。
 */
export function ExamplesPanel({ lex, onSave }: { lex: LexiconData; onSave: (next: LexiconData) => void }) {
  const [text, setText] = useState("");
  const [unit, setUnit] = useState("");
  const [extra, setExtra] = useState<string[]>([]);
  const [methods, setMethods] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const found = useMemo(() => findTerms(text, lex), [text, lex]);
  const words = [...found, ...extra.filter((t) => !found.includes(t))];
  // 見つけたことばの連想にある解き方を、先に並べる
  const suggested = [...new Set(words.flatMap((t) => entriesOf(t, lex).map((e) => e.method)))].filter((m) => methodOf(m, lex));
  const example: LexExample = {
    id: freshId("x-new-", lex.examples.map((x) => x.id)),
    unit,
    text: text.trim(),
    ...(extra.length > 0 ? { terms: extra } : {}),
    methods,
  };
  const ready = text.trim() !== "" && methods.length > 0 && unit !== "";
  const next = useMemo<LexiconData | null>(
    () => (ready ? { ...lex, examples: [...lex.examples, example] } : null),
    // example は text・unit・extra・methods から作る
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, lex, text, unit, extra, methods],
  );
  /** 足すと変わる起こりやすさ（見つけたことばの連想ごと） */
  const changes = useMemo(() => {
    if (!next) return [];
    return words.flatMap((t) =>
      entriesOf(t, lex).flatMap((e) => {
        const a = chance(t, e.method, unitLexicon(lex, [unit]));
        const b = chance(t, e.method, unitLexicon(next, [unit]));
        return Math.round(a.p * 100) === Math.round(b.p * 100) ? [] : [{ term: t, entry: e, a, b }];
      }),
    );
    // words は found・extra から作る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next, lex, unit, found, extra]);

  const toggle = (m: string) => setMethods((ms) => (ms.includes(m) ? ms.filter((x) => x !== m) : [...ms, m]));
  const add = () => {
    if (!next) return;
    onSave(next);
    setText("");
    setExtra([]);
    setMethods([]);
    setMessage("問題文の例を足しました。近さを計算し直しました。");
  };

  return (
    <details className="panel lex-add-example">
      <summary>問題文を読み込む（いま{lex.examples.length}問）</summary>
      <p className="guide">
        近さは、ここに足した問題文の例から計算します。問題文を貼り付けると、辞書のことばを自動で見つけます。解くときに使う解き方を選んで足すと、ことばと解き方の近さ・ことばどうしの近さが計算し直されます。問題集の問題文はそのまま写さず、数や設定を変えた類題にしてください。
      </p>
      {message && <p className="message">{message}</p>}
      <label className="field">
        <span className="field-label">単元（シャボン玉の大きさは、同じ単元の例で数えます）</span>
        <select value={unit} onChange={(e) => setUnit(e.target.value)}>
          <option value="">選んでください</option>
          {lexUnits(lex).map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </label>
      <TextField label="問題文（数式は $ で囲む）" value={text} onChange={(v) => (setText(v), setMessage(""))} rows={3} tools />
      <div className="field">
        <span className="field-label">見つけたことば</span>
        <div className="chips">
          {found.length === 0 && <span className="guide">まだ見つかりません。</span>}
          {found.map((t) => (
            <span key={t} className="lex-tag">
              {termOf(t, lex)?.label.replace(/\$/g, "")}
            </span>
          ))}
          {extra.map((t) => (
            <span key={t} className="lex-tag is-extra">
              {termOf(t, lex)?.label.replace(/\$/g, "")}
              <button type="button" className="link-button" aria-label="このことばを外す" onClick={() => setExtra(extra.filter((x) => x !== t))}>
                ×
              </button>
            </span>
          ))}
        </div>
        <TermSelect
          lex={lex}
          value=""
          label="＋ 書き方では見つからないことばを足す"
          exclude={words}
          onChange={(t) => t && setExtra([...extra, t])}
        />
      </div>
      <div className="field">
        <span className="field-label">解くときに使う解き方</span>
        <div className="lex-method-choices">
          {[...suggested, ...methods.filter((m) => !suggested.includes(m))].map((m) => (
            <label key={m} className="check">
              <input type="checkbox" checked={methods.includes(m)} onChange={() => toggle(m)} />
              <Rich text={methodOf(m, lex)?.title ?? m} />
            </label>
          ))}
        </div>
        <MethodSelect lex={lex} value="" label="＋ ほかの解き方を選ぶ" exclude={methods} onChange={(m) => m && toggle(m)} />
      </div>
      {changes.length > 0 && (
        <div className="lex-preview">
          <span className="field-label">足すと変わる起こりやすさ</span>
          <ul className="lex-list">
            {changes.map((c) => (
              <li key={`${c.term}-${c.entry.id}`}>
                「{termOf(c.term, lex)?.label.replace(/\$/g, "")}」の
                <span className="lex-chip">
                  <Rich text={entryTitle(c.entry, lex)} />
                </span>
                {percent(c.a.p)} → {percent(c.b.p)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="card-actions">
        <button type="button" className="primary" disabled={!ready} onClick={add}>
          例を足す
        </button>
      </div>
    </details>
  );
}

/**
 * 単元の辞書の決まり：「この単元の問題で、問題文にことば○○があれば、解き方△△は使わない」と、生徒に見せる理由。
 * 生徒がそのシャボン玉を消したときに理由として出る（その問題で使う解き方には付かない）。
 */
export function RulesPanel({ lex, unit, dev, onSave }: { lex: LexiconData; unit: string; dev: boolean; onSave: (next: LexiconData) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  const rules = (lex.rules ?? []).filter((r) => r.unit === unit);
  if (!dev && rules.length === 0) return null;
  return (
    <section className="panel lex-rules">
      <h2>消せる理由の決まり（{rules.length}）</h2>
      <p className="guide">
        この単元の問題で、問題文にきっかけのことばがあるとき、その解き方のシャボン玉を生徒が消すと、理由が出ます（きっかけのことばが光ります）。その問題で使う解き方には付きません。
      </p>
      <ul className="lex-list">
        {rules.map((r) =>
          dev && editing === r.id ? (
            <li key={r.id}>
              <RuleForm lex={lex} unit={unit} rule={r} onSave={(n) => (onSave(n), setEditing(null))} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={r.id} className="lex-rule" data-rule={r.id}>
              <span>
                「<Rich text={termOf(r.term, lex)?.label ?? r.term} />」があれば
                <span className="lex-chip">
                  <Rich text={methodOf(r.method, lex)?.title ?? r.method} />
                </span>
                は使わない：<Rich text={r.reason} />
              </span>
              {dev && (
                <button type="button" className="hint-button" onClick={() => setEditing(r.id)}>
                  直す
                </button>
              )}
            </li>
          ),
        )}
      </ul>
      {dev &&
        (editing === "" ? (
          <RuleForm lex={lex} unit={unit} onSave={(n) => (onSave(n), setEditing(null))} onCancel={() => setEditing(null)} />
        ) : (
          <button type="button" className="hint-button" onClick={() => setEditing("")}>
            ＋ 決まりを足す
          </button>
        ))}
    </section>
  );
}

function RuleForm({
  lex,
  unit,
  rule,
  onSave,
  onCancel,
}: {
  lex: LexiconData;
  unit: string;
  rule?: LexRule;
  onSave: (next: LexiconData) => void;
  onCancel: () => void;
}) {
  const [term, setTerm] = useState(rule?.term ?? "");
  const [method, setMethod] = useState(rule?.method ?? "");
  const [reason, setReason] = useState(rule?.reason ?? "");
  const ul = unitLexicon(lex, [unit]);
  const methods = [...new Set(ul.entries.map((e) => e.method))].flatMap((id) => methodOf(id, lex) ?? []);
  const built: LexRule = {
    id: rule?.id ?? freshId(`r-`, (lex.rules ?? []).map((r) => r.id)),
    unit,
    term,
    method,
    reason: reason.trim(),
  };
  const next: LexiconData = {
    ...lex,
    rules: rule ? (lex.rules ?? []).map((r) => (r.id === rule.id ? built : r)) : [...(lex.rules ?? []), built],
  };
  const errors = [
    ...(term === "" ? ["きっかけのことばを選んでください。"] : []),
    ...(method === "" ? ["使わない解き方を選んでください。"] : []),
    ...(reason.trim() === "" ? ["理由を書いてください。"] : []),
    ...(term && method ? newErrors(lex, next) : []),
  ];
  const remove = () => {
    if (rule && window.confirm("この決まりを辞書から消しますか？")) onSave({ ...lex, rules: (lex.rules ?? []).filter((r) => r.id !== rule.id) });
  };
  return (
    <div className="lex-form">
      <label className="field">
        <span className="field-label">きっかけのことば（問題文にこれがあれば）</span>
        <select value={term} onChange={(e) => setTerm(e.target.value)}>
          <option value="">選んでください</option>
          {ul.terms.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label.replace(/\$/g, "")}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="field-label">使わない解き方</span>
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="">選んでください</option>
          {methods.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title.replace(/\$/g, "")}
            </option>
          ))}
        </select>
      </label>
      <TextField
        label="理由（生徒がこのシャボン玉を消したときに出る。問題文のことばと連想だけで分かるように）"
        rows={2}
        value={reason}
        placeholder="例：問題文に「2次関数」があるので、「平方完成」で考えられる。"
        onChange={setReason}
      />
      <Issues errors={errors} />
      <div className="card-actions">
        <button type="button" className="primary" disabled={errors.length > 0} onClick={() => onSave(next)}>
          {rule ? "直す" : "足す"}
        </button>
        <button type="button" onClick={onCancel}>
          やめる
        </button>
        {rule && (
          <button type="button" onClick={remove}>
            消す
          </button>
        )}
      </div>
    </div>
  );
}

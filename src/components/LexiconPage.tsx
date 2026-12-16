import { useMemo, useRef, useState, type MouseEvent } from "react";
import { builtinLexicon } from "../data/lexicon";
import { builtinProblems, useCustomProblems } from "../library";
import {
  corpusOf,
  entryDetail,
  entryEffects,
  entryTitle,
  LARGE_P,
  SMALL_P,
  termProfile,
  unitLexicon,
  validateLexicon,
  type Stat,
} from "../lexicon";
import { affectedProblems, lexiconChanges } from "../lexiconDiff";
import { discardDraft, draftIsStale, formatLexicon, parseLexicon, saveDraft, useDevState } from "../lexiconStore";
import type { LexEntry, LexiconData, Problem, Term } from "../types";
import { EntryForm, ExampleList, ExamplesPanel, Impact, lexUnits, MethodsPanel, RulesPanel, TermForm } from "./LexiconForms";
import { Rich } from "./Rich";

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

const sizeOf = (p: number) => (p >= LARGE_P ? "large" : p <= SMALL_P ? "small" : "medium");

/** 起こりやすさ（例のうち、その解き方を使った割合）を横棒で見せる。 */
function Meter({ stat }: { stat: Stat }) {
  return (
    <span className="lex-meter">
      <span className="lex-track" aria-hidden="true">
        <span className="lex-fill" style={{ width: `${Math.round(stat.p * 100)}%` }} />
      </span>
      <span className="lex-value">
        {Math.round(stat.p * 100)}%（{stat.n}問のうち{stat.k}問）
      </span>
    </span>
  );
}

const label = (t: Term) => `「${t.label.replace(/\$/g, "")}」`;

/**
 * ほかのことばと一緒のとき、この解き方を使う割合がどう変わるか（同じ単元の例から数えた事実。決まりを書くときの目安）。
 * シャボン玉の大きさは変えない。この解き方の消せる理由の決まりも見せる。
 */
function Effects({ entry, lex }: { entry: LexEntry; lex: LexiconData }) {
  const effects = useMemo(() => entryEffects(entry, lex), [entry, lex]);
  const grow = effects.filter((x) => x.shift > 0);
  const shrink = effects.filter((x) => x.shift < 0);
  const rules = (lex.rules ?? []).filter((r) => r.method === entry.method);
  if (effects.length === 0 && rules.length === 0) return null;
  const termLabel = (id: string) => {
    const t = lex.terms.find((x) => x.id === id);
    return t ? label(t) : id;
  };
  return (
    <ul className="lex-effects">
      {grow.length > 0 && <li className="is-grow">{grow.map((x) => label(x.term)).join("")}と一緒だと、よく使う</li>}
      {shrink.length > 0 && <li className="is-shrink">{shrink.map((x) => label(x.term)).join("")}と一緒だと、あまり使わない</li>}
      {rules.length > 0 && (
        <li className="is-pop">{rules.map((r) => termLabel(r.term)).join("")}があれば使わない（消せる理由の決まり）</li>
      )}
    </ul>
  );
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
          : "直したり、問題文の例を足したりすると、この端末にだけ保存されます。ほかの人の画面は変わりません。"}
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
  | { kind: "entry"; id?: string; term: string; method?: string; unit: string }
  | { kind: "term"; id?: string; unit: string };

interface TermPanelProps {
  term: Term;
  /** この単元の辞書として見せる */
  unit: string;
  lex: LexiconData;
  dev: boolean;
  problems: Problem[];
  before?: LexiconData;
  editing: Editing | null;
  setEditing: (e: Editing | null) => void;
  save: (next: LexiconData) => void;
}

/** ことば1つ：連想（解き方）ごとの起こりやすさ、ほかのことばによる変化、一緒に出ることば、もとにした例。 */
function TermPanel({ term: t, unit, lex: all, dev, problems, before, editing, setEditing, save }: TermPanelProps) {
  const [impact, setImpact] = useState(false);
  // この単元の辞書（連想・問題文の例・決まりは、この単元のものだけ）
  const lex = useMemo(() => unitLexicon(all, [unit]), [all, unit]);
  const profile = useMemo(() => termProfile(t.id, lex), [t.id, lex]);
  const examples = useMemo(() => {
    const ids = new Set((corpusOf(lex).byTerm.get(t.id) ?? []).map((d) => d.id));
    return lex.examples.filter((x) => ids.has(x.id));
  }, [t.id, lex]);
  const is = (e: Editing) => JSON.stringify(e) === JSON.stringify(editing);
  const termEdit: Editing = { kind: "term", id: t.id, unit };
  const newEntry: Editing = { kind: "entry", term: t.id, unit };
  const linked = profile.methods.filter((m) => m.entry);
  const unlinked = profile.methods.filter((m) => !m.entry);
  const removeExample = (id: string) => save({ ...all, examples: all.examples.filter((x) => x.id !== id) });

  return (
    <section className="panel lex-term" data-term={t.id}>
      <h2>
        <span className="flow-label">
          <Rich text={t.label} />
        </span>
        <span className="count">
          {t.aliases.length > 0 ? `問題文で：${t.aliases.join("、")}` : "問題文の書き方は決まっていない"}。例{profile.n}問
        </span>
      </h2>
      {dev && (
        <div className="toolbar">
          <button type="button" className="hint-button" onClick={() => setEditing(termEdit)}>
            ことばを直す
          </button>
          <button type="button" className="hint-button" onClick={() => setEditing(newEntry)}>
            連想を足す
          </button>
          <button type="button" className="hint-button" aria-expanded={impact} onClick={() => setImpact(!impact)}>
            問題での出方
          </button>
        </div>
      )}
      {dev && is(termEdit) && <TermForm lex={all} term={t} unit={t.unit} problems={problems} onSave={save} onCancel={() => setEditing(null)} />}
      {dev && impact && <Impact problems={problems} termId={t.id} lex={all} before={before} />}
      <ul className="lex-entries">
        {linked.map(({ entry, stat }) => {
          const e = entry!;
          const entryEdit: Editing = { kind: "entry", id: e.id, term: t.id, unit };
          return (
            <li key={e.id} className="lex-entry">
              {dev && is(entryEdit) ? (
                <EntryForm lex={all} entry={e} termId={t.id} problems={problems} onSave={save} onCancel={() => setEditing(null)} />
              ) : (
                <>
                  <div className="lex-entry-head">
                    <span className={`lex-chip is-${sizeOf(stat.p)}`}>
                      <Rich text={entryTitle(e, lex)} />
                    </span>
                    <Meter stat={stat} />
                    {dev && (
                      <button type="button" className="hint-button" onClick={() => setEditing(entryEdit)}>
                        直す
                      </button>
                    )}
                  </div>
                  <p className="lex-detail">
                    <Rich text={entryDetail(e, lex)} />
                  </p>
                  <Effects entry={e} lex={lex} />
                </>
              )}
            </li>
          );
        })}
        {dev && editing?.kind === "entry" && !editing.id && editing.term === t.id && editing.unit === unit && (
          <li className="lex-entry">
            <EntryForm
              lex={all}
              termId={t.id}
              unit={unit}
              methodId={editing.method}
              problems={problems}
              onSave={save}
              onCancel={() => setEditing(null)}
            />
          </li>
        )}
      </ul>
      {dev && unlinked.length > 0 && (
        <div className="lex-unlinked">
          <span className="field-label">例では使われているが、連想にない解き方</span>
          <ul className="lex-list">
            {unlinked.map(({ method, stat }) => (
              <li key={method.id}>
                <span className="lex-chip">
                  <Rich text={method.title} />
                </span>
                <span className="lex-size">
                  {stat.n}問のうち{stat.k}問
                </span>
                <button
                  type="button"
                  className="hint-button"
                  onClick={() => setEditing({ kind: "entry", term: t.id, method: method.id, unit })}
                >
                  連想に足す
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(profile.together.length > 0 || profile.similar.length > 0) && (
        <dl className="lex-near">
          {profile.together.length > 0 && (
            <>
              <dt>よく一緒に出ることば</dt>
              <dd>{profile.together.map((x) => `${label(x.term)}${x.n}問`).join("、")}</dd>
            </>
          )}
          {profile.similar.length > 0 && (
            <>
              <dt>解き方が似ていることば</dt>
              <dd>{profile.similar.map((x) => label(x.term)).join("、")}</dd>
            </>
          )}
        </dl>
      )}
      {examples.length > 0 && (
        <details className="lex-example-box">
          <summary>もとにした問題文の例（{examples.length}問）</summary>
          <ExampleList lex={all} examples={examples} onRemove={dev ? removeExample : undefined} />
        </details>
      )}
    </section>
  );
}

/**
 * 連想辞書。よく出ることばごとに、思い浮かぶ解き方と、その起こりやすさを見る。
 * 起こりやすさは、問題文の例から数える（手で決めない）。例を足すたびに計算し直す。
 * 開発用の機能を入れた端末では、ここで辞書を直したり、問題文の例を足したりできる。
 */
export function LexiconPage() {
  const { dev, draft, active } = useDevState();
  const lex = active;
  const custom = useCustomProblems();
  const problems = useMemo(() => [...builtinProblems, ...custom], [custom]);
  const [editing, setEditing] = useState<Editing | null>(null);
  // 単元ごとの辞書。連想のない（まだ足したばかりの）ことばは、ことばの単元に出す
  const withEntries = new Set(lex.entries.map((e) => e.term));
  const units = [...new Set([...lexUnits(lex), ...lex.terms.filter((t) => !withEntries.has(t.id)).map((t) => t.unit)])];
  const termsOf = (unit: string) =>
    lex.terms.filter((t) =>
      withEntries.has(t.id) ? lex.entries.some((e) => e.term === t.id && e.units.includes(unit)) : t.unit === unit,
    );

  const save = (next: LexiconData) => {
    saveDraft(next);
    setEditing(null);
  };

  return (
    <main className="page">
      <p className="guide">
        単元ごとに、よく出ることばと、そこから思い浮かぶ解き方をまとめた辞書です。問題には、その問題の単元の辞書の連想だけが出ます（ほかの単元の解き方は出ません）。問題文の中の辞書のことばは自動で押せるようになり、連想のシャボン玉が出ます。ことばは、問題文に書いてある言い方のまま（「並べる」「選ぶ」「接線」など）にしています。
      </p>
      <p className="guide">
        起こりやすさは手で決めず、同じ単元の問題文の例（いま全部で{lex.examples.length}問）から数えます。あることばが出てくる例のうち、その解き方を使った割合が大きいほど、シャボン玉は大きく出ます。この大きさはそのことばの一般的な大きさで、問題の中のほかのことばでは変わりません（問題を作る人が、問題ごとに変えられます）。シャボン玉は、ことばを押しても自動では消えません。生徒が自分で消したとき、単元ごとの「消せる理由の決まり」（問題文に○○があれば、△△は使わない）にあたれば、その理由が出ます。決まりを直すと、その単元のすべての問題で直ります。
      </p>
      {dev && <DevBar lex={lex} edited={!!draft} problems={problems} />}
      {dev && <ExamplesPanel lex={lex} onSave={saveDraft} />}
      {dev && <MethodsPanel lex={lex} onSave={saveDraft} />}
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
          <RulesPanel lex={lex} unit={unit} dev={dev} onSave={saveDraft} />
          {termsOf(unit).map((t) => (
              <TermPanel
                key={t.id}
                term={t}
                unit={unit}
                lex={lex}
                dev={dev}
                problems={problems}
                before={draft ? builtinLexicon : undefined}
                editing={editing}
                setEditing={setEditing}
                save={save}
              />
            ))}
          {dev &&
            (editing?.kind === "term" && !editing.id && editing.unit === unit ? (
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
      {dev &&
        (editing?.kind === "term" && !editing.id && editing.unit === "" ? (
          <section className="panel lex-term">
            <TermForm lex={lex} unit="" problems={problems} onSave={save} onCancel={() => setEditing(null)} />
          </section>
        ) : (
          <button type="button" className="hint-button" onClick={() => setEditing({ kind: "term", unit: "" })}>
            ＋ 新しい単元のことばを足す
          </button>
        ))}
    </main>
  );
}

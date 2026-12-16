import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  addMark,
  editLexReason,
  editText,
  fromProblem,
  issues,
  label,
  nextId,
  removeLexRejection,
  setLexKeepReason,
  removeMark,
  removeThought,
  setLexSize,
  toProblem,
  type Draft,
  type Section,
} from "../editor/draft";
import {
  allPatterns,
  newPatternId,
  saveCustom,
  saveCustomPattern,
  useCustomPatterns,
} from "../library";
import { checkLexSettings, expandProblem, fragmentText, isWordSpot, planProblem, spotProblem, type FragmentPlan } from "../lexicon";
import { useDevState } from "../lexiconStore";
import { MAX_ASSOCIATIONS, sourcesOf } from "../thoughts";
import type { Problem } from "../types";
import { GraphEditor } from "./GraphEditor";
import { LexSettings } from "./LexSettings";
import { downloadProblem } from "./MyProblems";
import { ProblemText } from "./ProblemText";
import { Rich } from "./Rich";
import { TextField } from "./TextField";

const circled = (n: number) => (n <= 20 ? String.fromCharCode(0x245f + n) : `(${n})`);

function move<T>(list: T[], index: number, by: number): T[] {
  const to = index + by;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

export function Editor({ problem }: { problem: Problem }) {
  const [draft, setDraft] = useState<Draft>(() => fromProblem(problem));
  const [pickError, setPickError] = useState<string | null>(null);
  /** 新しい型を作っている途中の連想と、入力中の「きっかけ」 */
  const [newPattern, setNewPattern] = useState<{ for: string; trigger: string } | null>(null);
  const patterns = allPatterns(useCustomPatterns());
  const textRef = useRef<HTMLTextAreaElement | null>(null);

  const update = (fn: (d: Draft) => Draft) => setDraft(fn);
  useEffect(() => saveCustom(toProblem(draft)), [draft]);

  const built = useMemo(() => toProblem(draft), [draft]);
  // 連想辞書から自動で足される連想（着眼点ごとに見せる）
  const { active: lex } = useDevState();
  const terms = lex.terms;
  const expanded = useMemo(() => expandProblem(built, lex), [built, lex]);
  // 辞書の連想の出方（大きさの順・消せる理由の提案）。辞書のことばは、着眼点にしなくても押せる
  const spotted = useMemo(() => spotProblem(built, lex), [built, lex]);
  const plan = useMemo(() => planProblem(spotted, lex), [spotted, lex]);
  const list = useMemo(
    () => [
      ...issues(draft),
      ...checkLexSettings(built, lex).map((x) => ({ section: "marks" as const, message: x.message, blocking: false })),
    ],
    [draft, built, lex],
  );
  /** ある着眼点のことばから出る辞書の連想と、この問題での設定 */
  const lexSettingsOf = (f: FragmentPlan) => (
    <LexSettings
      problem={spotted}
      plan={f}
      settings={draft.lexSettings}
      onSize={(entry, size) => update((d) => setLexSize(d, entry, size))}
      onReason={(entry, at, reason) => update((d) => editLexReason(d, entry, at, reason))}
      onRemove={(entry, at) => update((d) => removeLexRejection(d, entry, at))}
      onKeep={(entry, reason) => update((d) => setLexKeepReason(d, entry, reason))}
    />
  );
  const autoWords = plan.filter((f) => isWordSpot(f.fragmentId));
  const blocking = list.filter((x) => x.blocking);
  const thoughts = [...draft.associations, ...draft.combinations];
  const units = [...new Set(patterns.map((p) => p.unit))];
  /** 辞書のある単元（ほかの単元の辞書も使うときに選ぶ） */
  const lexUnits = [...new Set(lex.entries.flatMap((e) => e.units))].sort();

  const markText = (id: string) => {
    const m = draft.marks.find((x) => x.id === id);
    return m ? draft.text.slice(m.start, m.end) : "";
  };

  const pick = () => {
    const el = textRef.current;
    if (!el) return;
    const result = addMark(draft, el.selectionStart, el.selectionEnd);
    if ("error" in result) return setPickError(result.error);
    setPickError(null);
    update(() => result.draft);
  };

  const notes = (section: Section) => {
    const mine = list.filter((x) => x.section === section);
    if (mine.length === 0) return null;
    return (
      <ul className="issues">
        {mine.map((x, i) => (
          <li key={i} className={x.blocking ? "" : "is-note"}>
            {x.message}
          </li>
        ))}
      </ul>
    );
  };

  /** 組み合わせ c のもとに選べる考え（自分と、自分から生まれた考えは選べない）。 */
  const sourceOptions = (comboId: string, current: string) =>
    thoughts.filter((t) => {
      if (t.id === comboId) return false;
      try {
        if (sourcesOf(built, t.id).includes(comboId)) return false;
      } catch {
        return false;
      }
      const usedElsewhere = draft.combinations.some(
        (c) => c.id !== comboId && c.from.includes(t.id),
      );
      return !usedElsewhere || t.id === current;
    });

  return (
    <main className="page editor">
      <div className="editor-bar">
        <span>
          {blocking.length === 0
            ? "この問題は試せます。"
            : `試せるようになるまで、あと ${blocking.length} か所です。`}
          <span className="saved">入力はこの端末に自動で保存されます</span>
        </span>
        <span className="editor-bar-actions">
          <a href="#/edit">一覧へ</a>
          {blocking.length === 0 ? (
            <a className="primary" href={`#/p/${draft.id}`}>
              試す
            </a>
          ) : (
            <span className="primary is-disabled">試す</span>
          )}
        </span>
      </div>

      <Step number={1} title="タイトルと単元">
        <TextField
          label="タイトル"
          value={draft.title}
          placeholder="例：文字を含む2次関数の最小値"
          onChange={(title) => update((d) => ({ ...d, title }))}
        />
        <label className="field">
          <span className="field-label">単元</span>
          <input
            type="text"
            list="units"
            value={draft.unit}
            placeholder="例：数学Ⅰ 2次関数"
            onChange={(e) => update((d) => ({ ...d, unit: e.target.value }))}
          />
          <datalist id="units">
            {[...new Set([...lexUnits, ...units])].map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </label>
        <fieldset className="field extra-units">
          <legend className="field-label">
            ほかの単元の辞書も使う（いくつもの単元にまたがる問題のときだけ。ふだんは、上の単元の辞書の連想だけが出ます）
          </legend>
          {lexUnits
            .filter((u) => u !== draft.unit)
            .map((u) => (
              <label key={u} className="check">
                <input
                  type="checkbox"
                  checked={(draft.extraUnits ?? []).includes(u)}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      extraUnits: e.target.checked ? [...(d.extraUnits ?? []), u] : (d.extraUnits ?? []).filter((x) => x !== u),
                    }))
                  }
                />
                {u}
              </label>
            ))}
        </fieldset>
        {notes("basic")}
      </Step>

      <Step number={2} title="問題文と着眼点">
        <p className="guide">数式は $ で囲みます（例：$y=x^2-2ax+3$）。</p>
        <TextField
          label="問題文"
          rows={3}
          tools
          fieldRef={textRef}
          value={draft.text}
          onChange={(text) => {
            setPickError(null);
            update((d) => editText(d, text));
          }}
        />
        <p className="guide">
          着眼点にしたい部分を、上の問題文の中でドラッグして選び、ボタンを押します。数式は途中で切っても、数式全体が選ばれます。
        </p>
        <button type="button" className="hint-button" onClick={pick}>
          選んだ部分を着眼点にする
        </button>
        {pickError && (
          <p className="message" role="status">
            {pickError}
          </p>
        )}
        {draft.marks.length > 0 && (
          <>
            <div className="field-label">
              生徒に見える形（色と丸数字は「見る順番を表示」を押したとき。辞書のことばは、着眼点にしなくても押せます）
            </div>
            <div className="editor-preview">
              <ProblemText
                problem={expanded}
                found={[]}
                showOrder
                active={null}
                highlighted={[]}
                onSelect={() => {}}
                onMiss={() => {}}
                preview
              />
            </div>
          </>
        )}
        {notes("text")}
      </Step>

      <Step number={3} title="着眼点ごとの連想">
        <p className="guide">
          上から順に「見る順番」になります。着眼点が連想辞書のことば（「最小値」「2次関数」「並べる」など、問題文に書いてある言い方）にあたるときは、ことばを選ぶだけで、辞書の連想が自動で出ます（<a href="#/lexicon">連想辞書を見る</a>）。辞書の連想は、そのことばからの一般的な大きさで、大きい順に並びます。この問題で大きさを変えたいときは選んでください。辞書にない、この問題だけの連想は、ここに入れます（{MAX_ASSOCIATIONS}つまで）。連想はシャボン玉になって浮かぶので、単語や短い文にします。理由や使い方は「くわしい説明」に書きます。
          シャボン玉は、ことばを押しても自動では消えません。いらないと思ったものを、生徒がダブルクリック（スマホはダブルタップ）して自分で消します。思い浮かびやすいけれど実は使わない連想には「消せる理由」を、解くのに使う連想には「残す理由」を書けます（どちらも書かなくてかまいません）。理由は、問題文のことばやほかの連想から判断できるように書きます（例：「最小値」→「微分」の消せる理由は、きっかけのことば「2次関数」、理由「問題文に「2次関数」があるので、「平方完成」で考えられる。「微分」は使わなくてよい。」）。「消した理由を確かめる」を入れている生徒には、消したときにこの理由が出ます。辞書の連想には、辞書が消せる理由を提案します。使うのは「この理由を使う」を押したものだけです。
        </p>
        {draft.marks.length === 0 && <p className="guide">まだ着眼点がありません。2 で作ってください。</p>}
        {draft.marks.map((m, i) => {
          const mine = draft.associations.filter((a) => a.fragmentId === m.id);
          return (
            <div key={m.id} className="block">
              <div className="block-head">
                <span className="block-title">
                  {circled(i + 1)} <Rich text={markText(m.id)} />
                </span>
                <RowButtons
                  onUp={i > 0 ? () => update((d) => ({ ...d, marks: move(d.marks, i, -1) })) : undefined}
                  onDown={
                    i < draft.marks.length - 1
                      ? () => update((d) => ({ ...d, marks: move(d.marks, i, 1) }))
                      : undefined
                  }
                  onDelete={() => {
                    if (mine.length === 0 || confirm("この着眼点と、その連想を消します。よろしいですか？")) {
                      update((d) => removeMark(d, m.id));
                    }
                  }}
                />
              </div>
              <label className="field">
                <span className="field-label">連想辞書のことば（選ぶと、辞書の連想が自動で出る）</span>
                <select
                  value={m.term ?? ""}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      marks: d.marks.map((x) =>
                        x.id === m.id ? { ...x, term: e.target.value === "" ? undefined : e.target.value } : x,
                      ),
                    }))
                  }
                >
                  <option value="">辞書を使わない</option>
                  {[...new Set(terms.map((t) => t.unit))].map((unit) => (
                    <optgroup key={unit} label={unit}>
                      {terms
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
              {m.term && (
                <div className="lex-preview">
                  <span className="field-label">辞書から自動で出る連想（大きい順）</span>
                  {plan.filter((f) => f.fragmentId === m.id).map((f) => (
                    <div key={f.fragmentId}>{lexSettingsOf(f)}</div>
                  ))}
                </div>
              )}
              {m.term && mine.length > 0 && <div className="field-label">この問題だけの連想</div>}
              {mine.map((a) => {
                const set = (patch: Partial<typeof a>) =>
                  update((d) => ({
                    ...d,
                    associations: d.associations.map((x) => (x.id === a.id ? { ...x, ...patch } : x)),
                  }));
                return (
                  <div key={a.id} className="item">
                    <label className="field">
                      <span className="field-label">型（連想ノートに貯まる分類）</span>
                      <select
                        value={a.patternId ?? ""}
                        onChange={(e) => {
                          if (e.target.value === "__new") {
                            return setNewPattern({ for: a.id, trigger: "" });
                          }
                          const p = patterns.find((x) => x.id === e.target.value);
                          set({
                            patternId: p?.id,
                            title: a.title.trim() === "" && p ? p.idea : a.title,
                            detail: a.detail.trim() === "" && p ? p.detail : a.detail,
                          });
                        }}
                      >
                        <option value="">型なし（この問題だけの連想）</option>
                        <option value="__new">＋ 新しい型を作る…</option>
                        {units.map((u) => (
                          <optgroup key={u} label={u || "単元なし"}>
                            {patterns
                              .filter((p) => p.unit === u)
                              .map((p) => (
                                <option key={p.id} value={p.id}>
                                  {label(p.trigger, 16)} → {label(p.idea, 20)}
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </select>
                    </label>
                    {newPattern?.for === a.id && (
                      <div className="new-pattern">
                        <p className="guide">
                          型は、別の問題でも使える「何を見たら → 何を連想するか」です。下の「連想」と「くわしい説明」が、そのまま型の中身になります。この問題だけの数値は入れないようにします。
                        </p>
                        <TextField
                          label="きっかけ（何を見たら）"
                          value={newPattern.trigger}
                          placeholder="例：「接する」"
                          onChange={(trigger) => setNewPattern({ for: a.id, trigger })}
                        />
                        <span className="row-buttons">
                          <button type="button" onClick={() => setNewPattern(null)}>
                            やめる
                          </button>
                          <button
                            type="button"
                            disabled={newPattern.trigger.trim() === "" || a.title.trim() === ""}
                            onClick={() => {
                              const id = newPatternId();
                              saveCustomPattern({
                                id,
                                unit: draft.unit.trim(),
                                trigger: newPattern.trigger.trim(),
                                idea: a.title.trim(),
                                detail: a.detail.trim(),
                              });
                              set({ patternId: id });
                              setNewPattern(null);
                            }}
                          >
                            この型を作る
                          </button>
                        </span>
                        {a.title.trim() === "" && (
                          <p className="guide">先に、下の「連想」を入れてください。</p>
                        )}
                      </div>
                    )}
                    <TextField
                      label="連想（単語や短い文。思考ボードのカードに出る）"
                      value={a.title}
                      placeholder="例：平方完成"
                      onChange={(title) => set({ title })}
                    />
                    <TextField
                      label="くわしい説明（カードをタップすると開く）"
                      rows={2}
                      tools
                      value={a.detail}
                      placeholder="例：平方完成すると、頂点と軸が分かる"
                      onChange={(detail) => set({ detail })}
                    />
                    <GraphEditor value={a.graph} onChange={(graph) => set({ graph })} />
                    <div className="reject-editor">
                      {(a.rejectedBy ?? []).map((r, ri) => {
                        const setRejection = (patch: Partial<typeof r>) =>
                          set({
                            rejectedBy: (a.rejectedBy ?? []).map((x, xi) => (xi === ri ? { ...x, ...patch } : x)),
                          });
                        return (
                          <div key={ri} className="pair">
                            <label className="field">
                              <span className="field-label">きっかけのことば（これがあるので、この連想は使わない）</span>
                              <select
                                value={r.fragmentId}
                                onChange={(e) => setRejection({ fragmentId: e.target.value })}
                              >
                                <option value="">選んでください</option>
                                {draft.marks
                                  .filter((x) => x.id !== m.id)
                                  .map((x) => (
                                    <option key={x.id} value={x.id}>
                                      {label(markText(x.id), 24)}
                                    </option>
                                  ))}
                              </select>
                            </label>
                            <TextField
                              label="消せる理由（生徒がこのシャボン玉を消したときに出る）"
                              rows={2}
                              value={r.reason}
                              placeholder="例：問題文に「2次関数」があるので、「平方完成」で考えられる。「微分」は使わなくてよい。"
                              onChange={(reason) => setRejection({ reason })}
                            />
                            <span className="row-buttons">
                              <button
                                type="button"
                                onClick={() => {
                                  const rest = (a.rejectedBy ?? []).filter((_, xi) => xi !== ri);
                                  set({ rejectedBy: rest.length > 0 ? rest : undefined });
                                }}
                              >
                                この理由を外す
                              </button>
                            </span>
                          </div>
                        );
                      })}
                      {a.keepReason !== undefined && (
                        <div className="pair">
                          <TextField
                            label="残す理由（解くのに使う連想。生徒がこのシャボン玉を消したときに出る）"
                            rows={2}
                            value={a.keepReason}
                            placeholder="例：問題文に「2次関数」と「最小値」があるので、頂点が分かる平方完成を使う。"
                            onChange={(keepReason) => set({ keepReason })}
                          />
                          <span className="row-buttons">
                            <button type="button" onClick={() => set({ keepReason: undefined })}>
                              残す理由を外す
                            </button>
                          </span>
                        </div>
                      )}
                      <span className="reason-buttons">
                        {draft.marks.length > 1 && a.keepReason === undefined && (
                          <button
                            type="button"
                            className="add-button"
                            onClick={() =>
                              set({ rejectedBy: [...(a.rejectedBy ?? []), { fragmentId: "", reason: "" }] })
                            }
                          >
                            ＋ 消せる理由を書く（使わない連想のとき）
                          </button>
                        )}
                        {a.keepReason === undefined && !(a.rejectedBy ?? []).some((r) => r.fragmentId !== "") && (
                          <button type="button" className="add-button" onClick={() => set({ keepReason: "" })}>
                            ＋ 残す理由を書く（解くのに使う連想のとき）
                          </button>
                        )}
                      </span>
                    </div>
                    <RowButtons onDelete={() => update((d) => removeThought(d, a.id))} />
                  </div>
                );
              })}
              {mine.length < MAX_ASSOCIATIONS && (
                <button
                  type="button"
                  className="add-button"
                  onClick={() =>
                    update((d) => ({
                      ...d,
                      associations: [
                        ...d.associations,
                        {
                          id: nextId("a", d.associations.map((x) => x.id)),
                          fragmentId: m.id,
                          title: "",
                          detail: "",
                        },
                      ],
                    }))
                  }
                >
                  ＋ 連想を足す
                </button>
              )}
            </div>
          );
        })}
        {autoWords.length > 0 && (
          <div className="block">
            <div className="block-head">
              <span className="block-title">着眼点にしていない、問題文の辞書のことば</span>
            </div>
            <p className="guide">
              問題文にある辞書のことばは、着眼点にしなくても押せて、辞書の連想が出ます（見る順番は、上の着眼点のあと）。
            </p>
            {autoWords.map((f) => (
              <div key={f.fragmentId} className="lex-preview">
                <span className="field-label">
                  「<Rich text={fragmentText(spotted, f.fragmentId)} />」から出る連想（大きい順）
                </span>
                {lexSettingsOf(f)}
              </div>
            ))}
          </div>
        )}
        {notes("marks")}
      </Step>

      <Step number={4} title="考えの組み合わせ">
        <p className="guide">
          2つの考えをくっつけると生まれる、新しい考えを作ります。なくても構いません。組み合わせから生まれた考えを、さらに別の考えとくっつけることもできます。
        </p>
        {draft.combinations.map((c) => {
          const set = (patch: Partial<typeof c>) =>
            update((d) => ({
              ...d,
              combinations: d.combinations.map((x) => (x.id === c.id ? { ...x, ...patch } : x)),
            }));
          return (
            <div key={c.id} className="block">
              <div className="pair">
                {[0, 1].map((n) => (
                  <label key={n} className="field">
                    <span className="field-label">{n === 0 ? "この考えと" : "この考えをくっつけると"}</span>
                    <select
                      value={c.from[n]}
                      onChange={(e) => {
                        const from: [string, string] = [...c.from];
                        from[n] = e.target.value;
                        set({ from });
                      }}
                    >
                      <option value="">選んでください</option>
                      {sourceOptions(c.id, c.from[n]).map((t) => (
                        <option key={t.id} value={t.id}>
                          {label(t.title, 28)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <TextField
                label="生まれる考え（単語や短い文）"
                value={c.title}
                placeholder="例：軸 $x=a$ が動く"
                onChange={(title) => set({ title })}
              />
              <TextField
                label="くわしい説明"
                rows={2}
                tools
                value={c.detail}
                onChange={(detail) => set({ detail })}
              />
              <GraphEditor value={c.graph} onChange={(graph) => set({ graph })} />
              <RowButtons onDelete={() => update((d) => removeThought(d, c.id))} />
            </div>
          );
        })}
        <button
          type="button"
          className="add-button"
          disabled={thoughts.length < 2}
          onClick={() =>
            update((d) => ({
              ...d,
              combinations: [
                ...d.combinations,
                { id: nextId("c", d.combinations.map((x) => x.id)), from: ["", ""], title: "", detail: "" },
              ],
            }))
          }
        >
          ＋ 組み合わせを足す
        </button>
        {notes("combos")}
      </Step>

      <Step number={5} title="模範の骨組み（なくてもよい）">
        <p className="guide">
          設定で「配置を確かめる」を使うときに、生徒の並べ方とくらべる模範です。使わないなら、空のままで構いません。解答で使う考えを、使う順に上から選びます。くっつける前の考えでも合っている扱いにしたいときは、「これでもよい」に選びます。
        </p>
        {draft.skeleton.map((k, i) => {
          const setThoughts = (next: string[]) =>
            update((d) => ({
              ...d,
              skeleton: d.skeleton.map((x) => (x.id === k.id ? { ...x, thoughts: next } : x)),
            }));
          return (
            <div key={k.id} className="block">
              <div className="block-head">
                <span className="block-title">{i + 1}段目</span>
                <RowButtons
                  onUp={i > 0 ? () => update((d) => ({ ...d, skeleton: move(d.skeleton, i, -1) })) : undefined}
                  onDown={
                    i < draft.skeleton.length - 1
                      ? () => update((d) => ({ ...d, skeleton: move(d.skeleton, i, 1) }))
                      : undefined
                  }
                  onDelete={() =>
                    update((d) => ({ ...d, skeleton: d.skeleton.filter((x) => x.id !== k.id) }))
                  }
                />
              </div>
              <div className="pair">
                <label className="field">
                  <span className="field-label">この段で使う考え</span>
                  <select
                    value={k.thoughts[0] ?? ""}
                    onChange={(e) =>
                      setThoughts([e.target.value, ...k.thoughts.slice(1)].filter((x) => x !== ""))
                    }
                  >
                    <option value="">選んでください</option>
                    {thoughts.map((t) => (
                      <option key={t.id} value={t.id}>
                        {label(t.title, 28)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">これでもよい（なくてもよい）</span>
                  <select
                    value={k.thoughts[1] ?? ""}
                    disabled={k.thoughts.length === 0}
                    onChange={(e) =>
                      setThoughts([k.thoughts[0], e.target.value].filter((x) => x !== ""))
                    }
                  >
                    <option value="">なし</option>
                    {thoughts
                      .filter((t) => t.id !== k.thoughts[0])
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {label(t.title, 28)}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
            </div>
          );
        })}
        <button
          type="button"
          className="add-button"
          disabled={thoughts.length === 0}
          onClick={() =>
            update((d) => ({
              ...d,
              skeleton: [...d.skeleton, { id: nextId("k", d.skeleton.map((x) => x.id)), thoughts: [] }],
            }))
          }
        >
          ＋ 段を足す
        </button>
        {notes("skeleton")}
      </Step>

      <Step number={6} title="模範解答">
        <p className="guide">
          1行ずつ入れ、その行がどの着眼点・どの考えから生まれたかを選びます。生徒が行をタップしたとき、選んだものが光ります。
        </p>
        {draft.solution.map((s, i) => {
          const set = (patch: Partial<typeof s>) =>
            update((d) => ({
              ...d,
              solution: d.solution.map((x) => (x.id === s.id ? { ...x, ...patch } : x)),
            }));
          return (
            <div key={s.id} className="block">
              <div className="block-head">
                <span className="block-title">{i + 1}行目</span>
                <RowButtons
                  onUp={i > 0 ? () => update((d) => ({ ...d, solution: move(d.solution, i, -1) })) : undefined}
                  onDown={
                    i < draft.solution.length - 1
                      ? () => update((d) => ({ ...d, solution: move(d.solution, i, 1) }))
                      : undefined
                  }
                  onDelete={() =>
                    update((d) => ({ ...d, solution: d.solution.filter((x) => x.id !== s.id) }))
                  }
                />
              </div>
              <TextField label="解答の文" rows={2} tools value={s.text} onChange={(text) => set({ text })} />
              <div className="field-label">もとになった着眼点</div>
              <div className="chips">
                {draft.marks.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={s.fromFragments.includes(m.id)}
                    onClick={() => set({ fromFragments: toggle(s.fromFragments, m.id) })}
                  >
                    <Rich text={markText(m.id)} />
                  </button>
                ))}
              </div>
              <div className="field-label">もとになった考え</div>
              <div className="chips">
                {thoughts.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={s.fromThoughts.includes(t.id)}
                    onClick={() => set({ fromThoughts: toggle(s.fromThoughts, t.id) })}
                  >
                    <Rich text={t.title || "（未入力）"} />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        <button
          type="button"
          className="add-button"
          onClick={() =>
            update((d) => ({
              ...d,
              solution: [
                ...d.solution,
                {
                  id: nextId("s", d.solution.map((x) => x.id)),
                  text: "",
                  fromFragments: [],
                  fromThoughts: [],
                },
              ],
            }))
          }
        >
          ＋ 行を足す
        </button>
        {notes("solution")}
      </Step>

      <Step number={7} title="確かめて試す">
        {blocking.length === 0 ? (
          <p className="guide">直すところはありません。学習画面で試せます。</p>
        ) : (
          <p className="guide">
            各欄の下に出ている赤い注意（あと {blocking.length} か所）を直すと、試せるようになります。
          </p>
        )}
        <div className="editor-bar-actions">
          {blocking.length === 0 ? (
            <a className="primary" href={`#/p/${draft.id}`}>
              この問題を試す
            </a>
          ) : (
            <span className="primary is-disabled">この問題を試す</span>
          )}
          <button type="button" className="hint-button" onClick={() => downloadProblem(built)}>
            ファイルに書き出す
          </button>
        </div>
      </Step>
    </main>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="panel step-panel">
      <h2>
        <span>
          <span className="slot-number step-number">{number}</span>
          {title}
        </span>
      </h2>
      {children}
    </section>
  );
}

function RowButtons({
  onUp,
  onDown,
  onDelete,
}: {
  onUp?: () => void;
  onDown?: () => void;
  onDelete: () => void;
}) {
  return (
    <span className="row-buttons">
      {(onUp || onDown) && (
        <>
          <button type="button" disabled={!onUp} onClick={onUp} aria-label="上へ">
            ↑
          </button>
          <button type="button" disabled={!onDown} onClick={onDown} aria-label="下へ">
            ↓
          </button>
        </>
      )}
      <button type="button" onClick={onDelete}>
        消す
      </button>
    </span>
  );
}

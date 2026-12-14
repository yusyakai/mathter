import { fragmentText, likelySize, resolveFragment, settingFragmentId, type FragmentPlan } from "../lexicon";
import type { BubbleSize, LexSetting, Problem } from "../types";
import { Rich } from "./Rich";
import { TextField } from "./TextField";

/** 辞書の連想のシャボン玉の大きさ（作る人に見せる言い方）。 */
export const SIZE_LABEL: Record<BubbleSize, string> = { small: "小", medium: "中", large: "大" };

interface Props {
  /** 辞書のことばを押せるようにした問題（spotProblem したもの） */
  problem: Problem;
  /** ある着眼点のことばから出る、辞書の連想（planProblem の1つ） */
  plan: FragmentPlan;
  settings: LexSetting[];
  onSize: (entry: string, size: BubbleSize | undefined) => void;
  onAdd: (entry: string, fragmentId: string, reason: string) => void;
  onReason: (entry: string, fragmentId: string, reason: string) => void;
  onRemove: (entry: string, fragmentId: string) => void;
}

/**
 * ある着眼点のことばから出る辞書の連想を、起こりやすい順（一般的な大きさの順）に並べ、この問題での設定を決める。
 * 大きさは変えられる。辞書の「はじける提案」は、作る人が「はじけさせる」を押したものだけが、はじける。
 */
export function LexSettings({ problem, plan, settings, onSize, onAdd, onReason, onRemove }: Props) {
  const shown = plan.results.flatMap((r) => (r.outcome.kind === "shown" ? [{ r, outcome: r.outcome }] : []));
  if (shown.length === 0) {
    return <p className="guide">この問題では、足される連想はありません（手で書いた連想と同じものは出しません）。</p>;
  }
  return (
    <ul className="lex-list lex-settings">
      {shown.map(({ r, outcome }) => {
        const setting = settings.find((s) => s.entry === r.entry.id);
        const general = likelySize({ base: outcome.likely.base });
        const confirmed = setting?.rejectedBy ?? [];
        const at = new Set(confirmed.map((c) => resolveFragment(problem, c.fragmentId)));
        const open = outcome.suggested.filter((s) => !at.has(s.fragmentId));
        return (
          <li key={r.entry.id} data-entry={r.entry.id}>
            <div className="lex-row">
              <span className={`lex-chip is-${likelySize(outcome.likely)}`}>
                <Rich text={r.title} />
              </span>
              <label className="lex-size">
                大きさ
                <select
                  value={setting?.size ?? ""}
                  onChange={(e) => onSize(r.entry.id, e.target.value === "" ? undefined : (e.target.value as BubbleSize))}
                >
                  <option value="">自動（{SIZE_LABEL[general]}）</option>
                  <option value="large">{SIZE_LABEL.large}</option>
                  <option value="medium">{SIZE_LABEL.medium}</option>
                  <option value="small">{SIZE_LABEL.small}</option>
                </select>
              </label>
            </div>
            {confirmed.map((c) => {
              const where = resolveFragment(problem, c.fragmentId);
              return (
                <div key={c.fragmentId} className="lex-pop">
                  <div className="lex-pop-head">
                    <span>
                      「{where ? <Rich text={fragmentText(problem, where)} /> : "問題文にない所"}」を見つけるとはじける
                    </span>
                    <button type="button" onClick={() => onRemove(r.entry.id, c.fragmentId)}>
                      はじけさせない
                    </button>
                  </div>
                  <TextField
                    label="はじける理由（生徒が跡をタップすると出る）"
                    rows={2}
                    value={c.reason}
                    onChange={(v) => onReason(r.entry.id, c.fragmentId, v)}
                  />
                </div>
              );
            })}
            {open.map((s) => (
              <div key={s.fragmentId} className="lex-proposal">
                <span>
                  辞書の提案：「<Rich text={fragmentText(problem, s.fragmentId)} />」を見つけるとはじける。
                  <Rich text={s.reason} />
                </span>
                <button type="button" onClick={() => onAdd(r.entry.id, settingFragmentId(problem, s.fragmentId), s.reason)}>
                  はじけさせる
                </button>
              </div>
            ))}
          </li>
        );
      })}
    </ul>
  );
}

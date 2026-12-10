import { setDevMode, useDevState } from "../lexiconStore";

/**
 * 開発用の機能の入り切り（#/dev）。メニューには出さない。
 * 入れると、連想辞書を画面で直せる（直したものはこの端末にだけ保存される）。
 */
export function DevPage() {
  const { dev, draft } = useDevState();
  return (
    <main className="page">
      <h2 className="page-heading">開発用の機能</h2>
      <section className="panel">
        <label className="check">
          <input type="checkbox" checked={dev} onChange={(e) => setDevMode(e.target.checked)} />
          開発用の機能を使う
        </label>
        <p className="guide">
          入れると、<a href="#/lexicon">連想辞書</a>を画面で直せます（ことば・連想・近さ・軸）。直した辞書はこの端末にだけ保存され、この端末の学習画面・問題を作る画面もその辞書で動きます。ほかの人の画面は変わりません。
        </p>
        <p className="guide">
          直したら、連想辞書の画面の「ファイルに書き出す」で lexicon.json を作り、Claude Code に渡すと、アプリの辞書として取り込めます。
        </p>
        <p className="guide">
          切ると、アプリに入っている辞書に戻ります。直したものは消えずに残り、もう一度入れると使えます。
          {draft && "（いま、直した辞書がこの端末に残っています）"}
        </p>
      </section>
    </main>
  );
}

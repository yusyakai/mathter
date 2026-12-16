import { expect, type Locator, test } from "@playwright/test";
import {
  board,
  boardCard,
  candidate,
  chipCounts,
  collect,
  drag,
  fragment,
  newRow,
  plainText,
  rowEnd,
  rows,
  turnOnJudge,
} from "./helpers";

test("連想辞書のページで、単元ごとに、ことばの解き方と起こりやすさ、消せる理由の決まりが見られる", async ({ page }) => {
  await page.goto("/#/edit");
  await page.getByRole("link", { name: "連想辞書" }).first().click();
  const quad = page.locator(".lex-unit").filter({ has: page.getByRole("heading", { name: "数学Ⅰ 2次関数", exact: true }) });
  const replace = quad.locator('.lex-term[data-term="t-maxmin"] .lex-entry').filter({ has: page.locator(".lex-chip", { hasText: "置きかえ" }) });
  await expect(replace.locator(".lex-value")).toContainText("問のうち");
  await expect(quad.locator(".lex-rules")).toContainText("かたまりを置きかえなくても");
  // 2次関数の単元の辞書に「微分」はない（数学Ⅱ 微分法の単元の辞書にある）
  await expect(quad.locator('.lex-term[data-term="t-maxmin"] .lex-chip', { hasText: "微分" })).toHaveCount(0);
  const diffUnit = page.locator(".lex-unit").filter({ has: page.getByRole("heading", { name: "数学Ⅱ 微分法", exact: true }) });
  await expect(diffUnit.locator('.lex-term[data-term="t-maxmin"] .lex-chip', { hasText: "微分" })).toHaveCount(1);
  // ことばは問題文の言い方のまま（「並べる」と「選ぶ」は別のことば）
  const counting = page.locator(".lex-unit").filter({ has: page.getByRole("heading", { name: "数学Ａ 場合の数と確率", exact: true }) });
  await expect(counting.locator('.lex-term[data-term="t-arrange"] h2')).toContainText("並べる");
  await expect(counting.locator('.lex-term[data-term="t-choose"] h2')).toContainText("選ぶ");
});

test("問題一覧から問題を開ける", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".problem-item")).toHaveCount(26);
  await page.getByText("文字を含む2次関数の最小値").click();
  await expect(page.locator(".crumb")).toContainText("文字を含む2次関数の最小値");
});

test("最初は色が付かず、タップした所だけ色が付く。見る順番はボタンで出る", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");
  await expect(page.locator(".fragment.is-found")).toHaveCount(0);
  // 押せる所は、見つける前はほかの部分と見分けがつかない（指したときの形も同じ）
  const cursor = (l: Locator) => l.evaluate((e) => getComputedStyle(e).cursor);
  expect(await cursor(fragment(page, "f4"))).toBe(await cursor(plainText(page, "における")));
  await plainText(page, "における").click();
  await expect(page.locator(".message").first()).toContainText("特に連想するものはありません");
  await fragment(page, "f4").click();
  await expect(page.locator(".fragment.is-found")).toHaveCount(1);
  await expect(page.locator(".priority")).toHaveCount(0);
  await page.getByText("見る順番を表示").click();
  await expect(page.locator(".priority")).toHaveCount(4);
  await page.getByText("見る順番をかくす").click();
  await expect(page.locator(".priority")).toHaveCount(0);
  await expect(page.locator(".fragment.is-found")).toHaveCount(1);
});

test("着眼点をタップすると連想がシャボン玉で浮かび、起こりにくいものは小さい。ほかのことばを押しても、シャボン玉は自動では消えない", async ({
  page,
}) => {
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f4").click(); // 最小値
  const diff = candidate(page, "L:f4:maxmin.replace");
  await expect(diff).toHaveText("置きかえて2次関数にする");
  // 大きさは、問題文の例から数えた起こりやすさで決まる
  await expect(diff).toHaveAttribute("data-size", "small");
  await expect(candidate(page, "L:f4:maxmin.no-extreme")).toHaveText("存在しないこともある");
  await expect(candidate(page, "a6")).toBeVisible();

  await collect(page, "f4", "L:f4:maxmin.no-extreme");
  const center = async (id: string) => {
    const b = (await candidate(page, id).boundingBox())!;
    return [Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)];
  };
  const before = await center("a6");
  await fragment(page, "f1").click(); // 2次関数
  // 「2次関数」があると使わない連想も、自動では消えない（消すかどうかは、生徒が自分で判断する）
  await expect(diff).toBeVisible();
  await expect(candidate(page, "L:f1:quadfn.formula")).toBeVisible();
  await expect(candidate(page, "a1")).toHaveText("平方完成");
  await expect(page.locator(".bubble.is-ghost")).toHaveCount(0);
  await expect(page.locator(".problem-panel .message")).toHaveCount(0);
  // ほかのシャボン玉は動かない
  expect(await center("a6")).toEqual(before);
  // 思考ボードに置いた連想にも、印は付けない
  await expect(board(page).locator('[data-thought="L:f4:maxmin.no-extreme"]')).not.toContainText("いらないかも");
});

test("消した理由を確かめる：消すと、消せる理由が出て、きっかけの問題文のことばが光る。使う連想を消すと、残す理由が出る", async ({
  page,
}) => {
  await page.goto("/#/p/quadratic-min");
  await expect(page.getByRole("button", { name: "消した理由を確かめる：オン" })).toHaveAttribute("aria-pressed", "true");
  await fragment(page, "f4").click(); // 最小値
  await candidate(page, "L:f4:maxmin.replace").dblclick();
  const reason = page.locator(".ghost-reason");
  await expect(reason).toContainText("消してOK");
  await expect(reason).toContainText("かたまりを置きかえなくても、平方完成で調べられる。");
  // 消したすぐあとの吹き出しは「OK」で閉じる（「もどす」は、跡をタップしたときに出す）
  await expect(reason.getByRole("button", { name: "OK" })).toBeVisible();
  await expect(reason.getByRole("button", { name: "もどす" })).toHaveCount(0);
  // まだ押していなくても、きっかけのことば（2次関数）が光る
  await expect(fragment(page, "f1")).toHaveClass(/is-highlighted/);
  // ほかの所をタップすると閉じて、光も消える
  await page.locator(".problem-panel .guide").click();
  await expect(reason).toHaveCount(0);
  await expect(fragment(page, "f1")).not.toHaveClass(/is-highlighted/);
  // 跡をタップすると、もう一度出る（こんどは「もどす」）。吹き出しをタップしても閉じる
  await page.locator('[data-ghost="L:f4:maxmin.replace"]').click();
  await expect(reason).toContainText("消してOK");
  await expect(reason.getByRole("button", { name: "もどす" })).toBeVisible();
  await expect(reason.getByRole("button", { name: "OK" })).toHaveCount(0);
  await reason.click();
  await expect(reason).toHaveCount(0);

  // 解答で使う連想を消すと、残す理由と、もどし方が出る。「OK」で閉じて、跡からもどせる
  const a6 = candidate(page, "a6");
  await a6.dblclick();
  await expect(reason).toContainText("残しておこう");
  await expect(reason).toContainText("この問題を解くのに使う連想です。");
  await expect(reason).toContainText("点線の跡をタップすると、もどせます。");
  await reason.getByRole("button", { name: "OK" }).click();
  await expect(reason).toHaveCount(0);
  await page.locator('[data-ghost="a6"]').click();
  await expect(reason).toContainText("もどして、使い方を考えてみよう。");
  await reason.getByRole("button", { name: "もどす" }).click();
  await expect(a6).toBeVisible();
  await expect(reason).toHaveCount(0);
});

test("消した理由を確かめる：オフにすると、消しても理由は出ない（先生が説明しながら消すとき）", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");
  const mode = page.getByRole("button", { name: /消した理由を確かめる/ });
  await mode.click();
  await expect(mode).toHaveText("消した理由を確かめる：オフ");
  await fragment(page, "f4").click();
  await candidate(page, "L:f4:maxmin.replace").dblclick();
  await expect(page.locator(".ghost-reason")).toHaveCount(0);
  await expect(fragment(page, "f1")).not.toHaveClass(/is-highlighted/);
  // 跡をタップすると「もどす」だけが出る
  await page.locator('[data-ghost="L:f4:maxmin.replace"]').click();
  await expect(page.locator(".ghost-reason")).toContainText("自分で消しました。");
  await expect(page.locator(".ghost-reason")).not.toContainText("消してOK");
  await expect(page.locator(".ghost-reason").getByRole("button", { name: "もどす" })).toBeVisible();
  // 設定の画面でも同じ設定が見える
  await page.goto("/#/settings");
  await expect(page.getByLabel("消した理由を確かめる")).not.toBeChecked();
  await page.getByLabel("消した理由を確かめる").check();
  await page.goto("/#/p/quadratic-min");
  await expect(page.getByRole("button", { name: "消した理由を確かめる：オン" })).toBeVisible();
});

test("いらないと思ったシャボン玉は、ダブルクリックで自分で消せる。跡からもどせて、消したことは開き直しても残る", async ({
  page,
}) => {
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f4").click(); // 最小値
  const a6 = candidate(page, "a6");
  await expect(a6).toBeVisible();
  const center = async () => {
    const b = (await candidate(page, "a6").boundingBox())!;
    return [Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)];
  };
  const before = await center();
  // 1回のクリックでは消えない（ぷるっと揺れるだけ）
  await a6.click();
  await page.waitForTimeout(500);
  await expect(a6).toBeVisible();
  await a6.dblclick();
  await expect(a6).toHaveCount(0);
  const ghost = page.locator('[data-ghost="a6"]');
  await expect(ghost).toBeVisible();
  // 消すとすぐに吹き出しが出て、「OK」で閉じる
  const popup = page.locator(".ghost-reason");
  await popup.getByRole("button", { name: "OK" }).click();
  await expect(popup).toHaveCount(0);
  await expect(ghost).toBeVisible();
  // 跡をタップすると「もどす」が出て、もとの場所にもどる
  await ghost.click();
  await popup.getByRole("button", { name: "もどす" }).click();
  await expect(a6).toBeVisible();
  expect(await center()).toEqual(before);
  // キーボードでも消せる（Delete キー）。吹き出しの「OK」にそのまま移り、Enter で閉じる
  const noExtreme = candidate(page, "L:f4:maxmin.no-extreme");
  await noExtreme.focus();
  await page.keyboard.press("Delete");
  await expect(noExtreme).toHaveCount(0);
  await expect(page.locator('[data-ghost="L:f4:maxmin.no-extreme"]')).toBeVisible();
  await expect(popup.getByRole("button", { name: "OK" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(popup).toHaveCount(0);
  // 開き直しても、自分で消したものは消えたまま
  await page.reload();
  await expect(page.locator('[data-ghost="L:f4:maxmin.no-extreme"]')).toBeVisible();
  await expect(noExtreme).toHaveCount(0);
  await expect(a6).toBeVisible();
});

test("スマホでは、シャボン玉をダブルタップすると消える", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f4").tap();
  const a6 = candidate(page, "a6");
  await expect(a6).toBeVisible();
  // 人がすばやく2回たたくのと同じように、間をあけずに2回タップする
  const box = (await a6.boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await expect(a6).toHaveCount(0);
  await expect(page.locator('[data-ghost="a6"]')).toBeVisible();
  await context.close();
});

test("辞書のことばは、着眼点として書いていなくても押せる。同じ連想は、どのことばから出ても1つだけ浮かぶ", async ({
  page,
}) => {
  await page.goto("/#/p/logic-set-count");
  const venn = page.locator(".stage .bubble[data-thought]", { hasText: "ベン図をかく" });
  const center = async () => {
    const b = (await venn.boundingBox())!;
    return [Math.round(b.x + b.width / 2), Math.round(b.y + b.height / 2)];
  };
  await page.locator('.problem-text [data-fragment="w:t-set"]').first().click(); // 全体集合
  await expect(page.locator('.problem-text [data-fragment="w:t-set"].is-found')).toHaveCount(3);
  await expect(venn).toHaveCount(1);
  const before = await center();
  // 同じ連想が出る、ほかの着眼点を押しても、増えたり動いたりしない
  await fragment(page, "f3").click();
  await expect(venn).toHaveCount(1);
  expect(await center()).toEqual(before);
});

test("シャボン玉は押したことばのまわりに浮かび、問題文には重ならない", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f4").click();
  const text = (await page.locator(".problem-text").boundingBox())!;
  const word = (await fragment(page, "f4").boundingBox())!;
  for (const b of await page.locator(".stage .bubble[data-thought]").all()) {
    const r = (await b.boundingBox())!;
    const overlapsText =
      r.x < text.x + text.width && text.x < r.x + r.width && r.y < text.y + text.height && text.y < r.y + r.height;
    expect(overlapsText).toBe(false);
    // ことばから遠く離れすぎない
    expect(Math.abs(r.y + r.height / 2 - (word.y + word.height / 2))).toBeLessThan(300);
  }
});

test("シャボン玉をタップしても説明は出ず、思考ボードに運ぶと雲で説明が見られる", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f1").click();
  await candidate(page, "a1").click();
  await expect(page.locator(".bubble-detail, .card-detail")).toHaveCount(0);
  await collect(page, "f1", "a1");
  await boardCard(page, "a1").click();
  await expect(board(page).locator('[data-thought="a1"] .card-detail')).toContainText("頂点");
});

test("ことばを押しても、見る順番を出しても、問題文の位置は動かない", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");
  const where = () =>
    page.evaluate(() =>
      [...document.querySelectorAll(".problem-text [data-fragment]")].map((e) => {
        const r = e.getBoundingClientRect();
        return [Math.round(r.x + scrollX), Math.round(r.y + scrollY)];
      }),
    );
  await fragment(page, "f1").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const before = await where();
  for (const f of ["f4", "f1", "f3", "f2"]) await fragment(page, f).click();
  expect(await where()).toEqual(before);
  await page.getByText("見る順番を表示").click();
  expect(await where()).toEqual(before);
});

test("思考ボードのカードは単語や短い文で、タップすると説明が開く", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");
  await collect(page, "f1", "a1");
  const card = board(page).locator('[data-thought="a1"]');
  await expect(card.locator(".card-title")).toHaveText("平方完成");
  await expect(card.locator(".card-detail")).toHaveCount(0);
  await boardCard(page, "a1").click();
  await expect(card.locator(".card-detail")).toContainText("頂点");
  // ボードに運んだ連想は、シャボン玉からは消える（説明が2か所に出ないように）
  await expect(candidate(page, "a1")).toHaveCount(0);
  await expect(page.locator(".card-detail")).toHaveCount(1);
  await boardCard(page, "a1").click();
  await expect(card.locator(".card-detail")).toHaveCount(0);
});

test("連想を集めて、くっつけられる。合わない2枚はくっつかない", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");
  await collect(page, "f1", "a1");
  await collect(page, "f2", "a4");
  await collect(page, "f3", "a5");
  await expect(board(page).locator(".thought")).toHaveCount(3);

  await drag(page, boardCard(page, "a1"), boardCard(page, "a5"));
  await expect(board(page).locator(".message")).toContainText("生まれませんでした");
  await expect(board(page).locator(".thought")).toHaveCount(3);

  await drag(page, boardCard(page, "a1"), boardCard(page, "a4"));
  await expect(board(page).locator(".message")).toContainText("新しい考えになりました");
  await expect(board(page).locator(".thought")).toHaveCount(2);
  // 生まれた考えは開いた状態で出て、もとの考えが分かる。ばらすと元に戻る
  const born = board(page).locator('[data-thought="c1"]');
  await expect(born.locator(".sources")).toContainText("平方完成");
  await born.getByText("ばらす").click();
  await expect(board(page).locator(".thought")).toHaveCount(3);
});

test("問題文のことばや思考ボードのカードを、解答ボードへ自由に並べられる", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");

  // 問題文は、見つける前は運べない（運べるかどうかで押せる所が分からないように）
  await drag(page, fragment(page, "f4"), newRow(page));
  expect(await chipCounts(page)).toEqual([]);
  await expect(page.locator(".fragment.is-found")).toHaveCount(0);

  // 見つけた着眼点は、まるごと運べる
  await fragment(page, "f4").click();
  await drag(page, fragment(page, "f4"), newRow(page));
  expect(await chipCounts(page)).toEqual([1]);
  await expect(rows(page).first()).toContainText("最小値");

  // 段の上に落とすと、その段に入る
  await fragment(page, "f3").click();
  await drag(page, fragment(page, "f3"), rowEnd(page, 0));
  expect(await chipCounts(page)).toEqual([2]);

  // カードを運ぶと、ことばの写しが置かれる。カードは思考ボードに残る
  await collect(page, "f1", "a1");
  await drag(page, boardCard(page, "a1"), newRow(page));
  expect(await chipCounts(page)).toEqual([2, 1]);
  await expect(rows(page).nth(1)).toContainText("平方完成");
  await expect(board(page).locator('[data-thought="a1"]')).toContainText("解答に使用");

  // カードを開くと、説明の中のことばも運べる。ことばの上に落とすと、その前に入る
  await collect(page, "f3", "a5");
  await boardCard(page, "a5").click();
  const word = board(page).locator('[data-thought="a5"] .card-text .word', { hasText: "頂点" });
  await drag(page, word, rows(page).nth(1).locator(".snippet"));
  expect(await chipCounts(page)).toEqual([2, 2]);
  await expect(rows(page).nth(1).locator(".snippet").first()).toContainText("頂点");

  // 段を上下に入れかえられる
  await page.getByLabel("2段目を上へ").click();
  await expect(rows(page).first()).toContainText("平方完成");

  // 置いたことばを、別の段や新しい段へ移せる
  await drag(page, rows(page).nth(1).locator(".snippet").first(), newRow(page));
  expect(await chipCounts(page)).toEqual([2, 1, 1]);

  // × で外せる。空になった段はなくなる
  await rows(page).nth(2).locator(".snippet-remove").click();
  expect(await chipCounts(page)).toEqual([2, 1]);

  // 正誤の判定は、設定で入れない限り出ない
  await expect(page.getByText("配置を確かめる")).toHaveCount(0);

  // 開き直しても残る。一覧では「取り組み中」になる
  await page.reload();
  expect(await chipCounts(page)).toEqual([2, 1]);
  await page.goto("/#/");
  await expect(page.locator(".status", { hasText: "取り組み中" })).toHaveCount(1);
  await expect(page.locator(".status", { hasText: "骨組み完成" })).toHaveCount(0);
});

test("まだ集めていない連想を解答ボードへ直接運ぶと、思考ボードにも集まる", async ({ page }) => {
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f1").click();
  await drag(page, candidate(page, "a1"), newRow(page));
  expect(await chipCounts(page)).toEqual([1]);
  await expect(board(page).locator('[data-thought="a1"]')).toHaveCount(1);
});

test("設定で入れると、並べ方を模範の骨組みとくらべて確かめられる", async ({ page }) => {
  await turnOnJudge(page);
  await page.goto("/#/p/quadratic-min");
  await collect(page, "f1", "a1");
  await collect(page, "f1", "a2");
  await collect(page, "f2", "a3");
  await collect(page, "f3", "a5");
  await collect(page, "f4", "a6");
  await drag(page, boardCard(page, "a2"), boardCard(page, "a5")); // → c3 場合分け

  // わざと違う順に置く
  await drag(page, boardCard(page, "c3"), newRow(page));
  await drag(page, boardCard(page, "a1"), newRow(page));
  await page.getByText("配置を確かめる").click();
  await expect(page.locator(".slot-result").nth(0)).toContainText("ここではありません");
  await expect(page.locator(".slot-result").nth(1)).toContainText("ここではありません");
  await expect(page.getByText("模範の骨組みには、あと 1 段あります。")).toBeVisible();

  // 並べ直す。くっつける前の考えを置くと、そのことが分かる
  await page.getByLabel("2段目を上へ").click();
  await expect(page.locator(".slot-result")).toHaveCount(0);
  await drag(page, boardCard(page, "a3"), newRow(page));
  await page.getByText("配置を確かめる").click();
  await expect(page.locator(".answer-row.is-ok")).toHaveCount(2);
  await expect(page.locator(".slot-result").nth(2)).toContainText("くっつけてから");

  // くっつけた考えを同じ段に足すと、合う
  await drag(page, boardCard(page, "a3"), boardCard(page, "a6")); // → c2
  await drag(page, boardCard(page, "c2"), rowEnd(page, 2));
  await page.getByText("配置を確かめる").click();
  await expect(page.locator(".answer-row.is-ok")).toHaveCount(3);
  await expect(page.getByText("模範の骨組みと同じ流れになりました")).toBeVisible();

  // 模範解答の行と、問題文・カード・解答ボードのことばがつながる
  await page.getByText("模範解答を見る").click();
  await page.locator(".step").nth(1).click();
  await expect(page.locator(".fragment.is-highlighted")).toHaveCount(2);
  await expect(board(page).locator(".thought.is-highlighted")).toHaveCount(1);
  await expect(page.locator(".snippet.is-highlighted")).toHaveCount(1);

  await page.goto("/#/");
  await expect(page.locator(".status", { hasText: "骨組み完成" })).toHaveCount(1);
});

test("集めた型が連想ノートに貯まり、「もう分かる」を付けられる", async ({ page }) => {
  await page.goto("/#/p/quadratic-tangent");
  await collect(page, "f2", "a1");
  await boardCard(page, "a1").click();
  await board(page).locator(".known-button").click();
  await expect(board(page).locator(".thought.is-known")).toHaveCount(1);

  await page.getByRole("link", { name: "連想ノート" }).click();
  await expect(page.locator(".page-heading").first()).toContainText("集めた型 1 /");
  await expect(page.locator(".pattern.is-known")).toHaveCount(1);
  await page.locator(".pattern").first().getByText("くわしく").click();
  await page.locator(".pattern-links a").first().click();
  await expect(page.locator(".crumb")).toContainText("接する");
});

test("すべての内蔵の問題が、数式の誤りなく開ける", async ({ page }) => {
  // 問題が多いので、1問ずつ開くと時間がかかる
  test.setTimeout(180_000);
  await page.goto("/");
  const count = await page.locator(".problem-item").count();
  for (let i = 0; i < count; i++) {
    await page.goto("/#/");
    await page.locator(".problem-item").nth(i).click();
    await page.locator(".problem-text .fragment").first().waitFor();
    const fragments = await page.locator(".problem-text .fragment").count();
    for (let j = 0; j < fragments; j++) {
      await page.locator(".problem-text .fragment").nth(j).click();
    }
    // ことばをすべて押しても、シャボン玉は浮かんだまま（自動では消えない）で、数式の誤りがない
    // （説明とグラフの中身は、ロジックのテストで全問を検査している）
    await expect(page.locator(".bubble.is-popping")).toHaveCount(0);
    expect(await page.locator(".stage .bubble[data-thought]").count()).toBeGreaterThan(0);
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await page.getByText("模範解答を見る").click();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator(".graph-error")).toHaveCount(0);
  }
});

test("スマホでは、運んでいる間だけ画面の下に置き場所が出て、長押しで運べる", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 740 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto("/#/p/quadratic-min");
  const cdp = await context.newCDPSession(page);
  const touch = (type: string, x: number, y: number) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: type as "touchStart",
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  const center = async (selector: string, text?: string) => {
    const target = page.locator(selector, text ? { hasText: text } : undefined).first();
    // 前に運んだときに画面が動いていることがあるので、運ぶものを画面に入れてから位置を取る
    await target.scrollIntoViewIfNeeded();
    const box = (await target.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  /** 長押しして、画面の下に出た置き場所（label）まで指を動かして離す。 */
  const touchDragTo = async (from: { x: number; y: number }, label: string) => {
    await touch("touchStart", from.x, from.y);
    await page.waitForTimeout(300);
    await touch("touchMove", from.x, from.y + 12);
    const zone = page.locator(".quick-zone", { hasText: label });
    await expect(zone).toBeVisible();
    const to = await center(".quick-zone", label);
    for (let i = 1; i <= 10; i++) {
      await touch("touchMove", from.x + ((to.x - from.x) * i) / 10, from.y + 12 + ((to.y - from.y - 12) * i) / 10);
      await page.waitForTimeout(20);
    }
    await touch("touchEnd", 0, 0);
    await page.waitForTimeout(400);
  };

  // 運んでいないときは、置き場所は出ていない
  await expect(page.locator(".quick-drop")).toHaveCount(0);

  await fragment(page, "f4").tap();
  await touchDragTo(await center('.stage [data-thought="a6"]'), "思考ボードへ");
  await expect(board(page).locator(".thought")).toHaveCount(1);

  await touchDragTo(await center('.problem-text [data-fragment="f4"]'), "解答ボードへ");
  expect(await chipCounts(page)).toEqual([1]);
  await fragment(page, "f1").tap();
  await touchDragTo(await center('.stage [data-thought="a1"]'), "解答ボードへ");
  expect(await chipCounts(page)).toEqual([1, 1]);
  await expect(board(page).locator(".thought")).toHaveCount(2);

  await expect(page.locator(".quick-drop")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await context.close();
});

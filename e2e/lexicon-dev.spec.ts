import { expect, test, type Page } from "@playwright/test";
import { candidate, fragment } from "./helpers";

async function turnOnDev(page: Page) {
  await page.goto("/#/dev");
  await page.getByLabel("開発用の機能を使う").check();
  await page.goto("/#/lexicon");
  await expect(page.locator(".dev-panel")).toBeVisible();
}

const termPanel = (page: Page, termId: string) => page.locator(`.lex-term[data-term="${termId}"]`);

test("開発用の機能を入れると、連想辞書を直せて、学習画面にも効き、書き出せる", async ({ page }) => {
  // ふだんは直せない
  await page.goto("/#/lexicon");
  await expect(page.locator(".lex-term").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "直す", exact: true })).toHaveCount(0);

  await turnOnDev(page);
  // 「最大値・最小値」の「微分」の言い方を直す
  const term = termPanel(page, "t-maxmin");
  await term
    .locator(".lex-entry")
    .filter({ has: page.locator(".lex-chip", { hasText: "微分" }) })
    .getByRole("button", { name: "直す" })
    .click();
  const form = term.locator(".lex-form");
  await form.getByLabel(/^このことばのときだけの言い方/).fill("微分してみる");
  // 保存する前に、問題での出方が見える
  await expect(form.locator(".impact")).toContainText("文字を含む2次関数の最小値");
  await expect(form.locator(".impact")).toContainText("を見つけるとはじける");
  await form.getByRole("button", { name: "保存" }).click();

  await expect(page.locator(".dev-badge")).toBeVisible();
  await expect(page.locator(".dev-changes")).toContainText("連想を直した：微分してみる（最大値・最小値）");

  // 学習画面も、直した辞書で動く
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f4").click();
  await expect(candidate(page, "L:f4:maxmin.derivative")).toContainText("微分してみる");

  // 書き出すと、src/data/lexicon.json と同じ形のファイルになる
  await page.goto("/#/lexicon");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "ファイルに書き出す" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("lexicon.json");
  const text = await (await download.createReadStream()).toArray();
  const data = JSON.parse(Buffer.concat(text).toString("utf8"));
  expect(Object.keys(data)).toEqual(["methods", "terms", "entries", "examples"]);
  expect(data.entries.find((e: { id: string }) => e.id === "maxmin.derivative").title).toBe("微分してみる");

  // 取り消すと、アプリに入っている辞書に戻る
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "直したものをすべて取り消す" }).click();
  await expect(page.locator(".dev-badge")).toHaveCount(0);
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f4").click();
  await expect(candidate(page, "L:f4:maxmin.derivative")).toContainText("微分");
  await expect(candidate(page, "L:f4:maxmin.derivative")).not.toContainText("してみる");
});

test("問題文を読み込んで例を足すと、ことばを自動で見つけ、起こりやすさが計算し直される", async ({ page }) => {
  await turnOnDev(page);
  const perm = termPanel(page, "t-choose")
    .locator(".lex-entry")
    .filter({ has: page.locator(".lex-chip", { hasText: /^順列/ }) })
    .locator(".lex-value");
  const before = await perm.textContent();

  const panel = page.locator(".lex-add-example");
  await panel.locator("summary").click();
  await panel.getByLabel(/^問題文/).fill("8人の中から委員長と副委員長を1人ずつ選ぶ方法は何通りあるか。");
  // 問題文の言い方から、辞書のことばを見つける（「順列」とは書いていない）
  for (const word of ["選ぶ", "何通り", "委員長"]) await expect(panel.locator(".chips")).toContainText(word);
  await expect(panel.getByRole("button", { name: "例を足す" })).toBeDisabled();
  await panel.locator(".lex-method-choices label", { hasText: "順列" }).first().locator("input").check();
  await expect(panel.locator(".lex-preview")).toContainText("足すと変わる起こりやすさ");
  await panel.getByRole("button", { name: "例を足す" }).click();
  await expect(panel.locator(".message")).toContainText("問題文の例を足しました");
  await expect(page.locator(".dev-changes")).toContainText("問題文の例を足した：8人の中から委員長と副委員長");
  await expect(perm).not.toHaveText(before ?? "");
});

test("開発用の機能で、連想を足すと、問題に出る", async ({ page }) => {
  await turnOnDev(page);
  const term = termPanel(page, "t-cond");
  await term.getByRole("button", { name: "連想を足す" }).click();
  const form = term.locator(".lex-form");
  await expect(form.getByRole("button", { name: "保存" })).toBeDisabled();
  await form.getByLabel("解き方を選ぶ").selectOption({ label: "くじは順番によらない" });
  await form.getByRole("button", { name: "保存" }).click();
  await expect(page.locator(".dev-changes")).toContainText("連想を足した：くじは順番によらない（〜であったとき（条件付き確率））");

  await page.goto("/#/p/probability-conditional");
  await fragment(page, "f3").click();
  await expect(page.locator(".stage .bubble", { hasText: "くじは順番によらない" })).toBeVisible();

  // 開発用の機能を切ると、アプリに入っている辞書に戻る（直したものは残る）
  await page.goto("/#/dev");
  await page.getByLabel("開発用の機能を使う").uncheck();
  await page.goto("/#/p/probability-conditional");
  await fragment(page, "f3").click();
  await expect(page.locator(".stage .bubble", { hasText: "全体を A にしぼる" })).toBeVisible();
  await expect(page.locator(".stage .bubble", { hasText: "くじは順番によらない" })).toHaveCount(0);
});

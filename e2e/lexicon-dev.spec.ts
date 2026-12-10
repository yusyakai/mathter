import { expect, test } from "@playwright/test";
import { candidate, fragment } from "./helpers";

test("開発用の機能を入れると、連想辞書を直せて、学習画面にも効き、書き出せる", async ({ page }) => {
  // ふだんは直せない
  await page.goto("/#/lexicon");
  await expect(page.locator(".lex-term").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "直す", exact: true })).toHaveCount(0);

  await page.goto("/#/dev");
  await page.getByLabel("開発用の機能を使う").check();
  await page.goto("/#/lexicon");
  await expect(page.locator(".dev-panel")).toBeVisible();

  // 「最大値・最小値」の「微分」を直す
  const term = page.locator(".lex-term", { has: page.locator("h2", { hasText: "最大値・最小値" }) });
  await term.locator(".lex-entry", { hasText: "微分" }).getByRole("button", { name: "直す" }).click();
  const form = term.locator(".lex-form");
  await form.getByLabel(/^連想（シャボン玉/).fill("微分してみる");
  // 保存する前に、問題での出方が見える
  await expect(form.locator(".impact")).toContainText("2次関数の最小値");
  await form.getByRole("button", { name: "保存" }).click();

  await expect(page.locator(".dev-badge")).toBeVisible();
  await expect(page.locator(".dev-changes")).toContainText("連想を直した：微分してみる（最大値・最小値）");

  // 学習画面も、直した辞書で動く
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f4").click();
  await expect(candidate(page, "L:f4:lx-diff")).toContainText("微分してみる");

  // 書き出すと、src/data/lexicon.json と同じ形のファイルになる
  await page.goto("/#/lexicon");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "ファイルに書き出す" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("lexicon.json");
  const text = await (await download.createReadStream()).toArray();
  const data = JSON.parse(Buffer.concat(text).toString("utf8"));
  expect(data.entries.find((e: { id: string }) => e.id === "lx-diff").title).toBe("微分してみる");

  // 取り消すと、アプリに入っている辞書に戻る
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "直したものをすべて取り消す" }).click();
  await expect(page.locator(".dev-badge")).toHaveCount(0);
  await page.goto("/#/p/quadratic-min");
  await fragment(page, "f4").click();
  await expect(candidate(page, "L:f4:lx-diff")).toContainText("微分");
  await expect(candidate(page, "L:f4:lx-diff")).not.toContainText("してみる");
});

test("開発用の機能で、連想を足すと、問題に出る", async ({ page }) => {
  await page.goto("/#/dev");
  await page.getByLabel("開発用の機能を使う").check();
  await page.goto("/#/lexicon");
  const term = page.locator(".lex-term", { has: page.locator("h2", { hasText: "条件付き確率" }) });
  await term.getByRole("button", { name: "連想を足す" }).click();
  const form = term.locator(".lex-form");
  await expect(form.getByRole("button", { name: "保存" })).toBeDisabled();
  await form.getByLabel(/^連想（シャボン玉/).fill("樹形図で確かめる");
  await form.getByLabel(/^くわしい説明/).fill("条件が起きた枝だけをたどる。");
  await form.getByRole("button", { name: "保存" }).click();
  await expect(page.locator(".dev-changes")).toContainText("連想を足した：樹形図で確かめる（条件付き確率）");

  await page.goto("/#/p/probability-conditional");
  await fragment(page, "f3").click();
  await expect(page.locator(".stage .bubble", { hasText: "樹形図で確かめる" })).toBeVisible();

  // 開発用の機能を切ると、アプリに入っている辞書に戻る（直したものは残る）
  await page.goto("/#/dev");
  await page.getByLabel("開発用の機能を使う").uncheck();
  await page.goto("/#/p/probability-conditional");
  await fragment(page, "f3").click();
  await expect(page.locator(".stage .bubble", { hasText: "全体を A にしぼる" })).toBeVisible();
  await expect(page.locator(".stage .bubble", { hasText: "樹形図で確かめる" })).toHaveCount(0);
});

// 資料から連想辞書を作るときの道具（手順は docs/lexicon-ai/README.md）。中身は src/lexiconAi.ts。
//
//   npm run lexicon -- export <単元> <出力する current.json> [--without-unit]
//   npm run lexicon -- check <additions.json> [--source <source.md>] [--current <current.json>]
//   npm run lexicon -- compare <単元> <source.md> <名前>=<additions.json> ... [--out <compare.md>]
//
// source.md と current.json は、省くと additions.json と同じフォルダか、1つ上のフォルダから探す。
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { runnerImport } from "vite";

const root = resolve(import.meta.dirname, "..");
const read = (path) => readFileSync(path, "utf8");
const { module: ai } = await runnerImport(join(root, "src/lexiconAi.ts"));
const lexicon = JSON.parse(read(join(root, "src/data/lexicon.json")));

const [command, ...rest] = process.argv.slice(2);
const args = [];
const flags = {};
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith("--")) args.push(rest[i]);
  else if (rest[i + 1] !== undefined && !rest[i + 1].startsWith("--")) flags[rest[i].slice(2)] = rest[++i];
  else flags[rest[i].slice(2)] = true;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

/** additions.json の近く（同じフォルダか、1つ上）から探す。 */
function near(file, name) {
  for (const dir of [dirname(file), dirname(dirname(file))]) {
    const path = join(dir, name);
    if (existsSync(path)) return path;
  }
  return undefined;
}

/** 出してはいけないことば（materials/forbidden.txt。1行に1つ）。 */
function forbidden() {
  const path = join(root, "materials/forbidden.txt");
  return existsSync(path) ? read(path).split(/\r?\n/).filter((w) => w.trim() !== "") : [];
}

/** 足す分を1つ確かめ、予測テストもする。 */
function checkOne(file, sourcePath, currentPath) {
  const parsed = ai.parseAdditions(read(file));
  if (typeof parsed === "string") fail(`${file}：${parsed}`);
  const { add, notes } = parsed;
  const source = sourcePath ?? near(file, "source.md");
  const current = currentPath ?? near(file, "current.json");
  if (!source) fail(`${file} の近くに source.md がありません（--source で指定できます）。`);
  if (!current) fail(`${file} の近くに current.json がありません（--current で指定できます）。`);
  const questions = ai.parseSource(read(source));
  const cur = JSON.parse(read(current));
  const check = ai.checkAdditions(add, cur, questions, { forbidden: forbidden(), problemTexts: ai.builtin.problemTexts() });
  for (const what of notes) check.warnings.unshift({ kind: "all", index: -1, where: "全体", what });
  const lex = ai.withAdditions(ai.currentLexicon(cur), add);
  const score = ai.predict(lex, ai.casesOfAdditions(add));
  return { add, questions, check, lex, score };
}

if (command === "export") {
  const [unit, out] = args;
  if (!unit || !out) fail("使い方：npm run lexicon -- export <単元> <出力する current.json> [--without-unit]");
  const cur = ai.exportCurrent(lexicon, ai.builtin.patterns, unit, flags["without-unit"] === true);
  writeFileSync(out, ai.formatCurrent(cur));
  console.log(`${out}：ことば ${cur.terms.length}、解き方 ${cur.methods.length}、連想 ${cur.entries.length}、型 ${cur.patterns.length}`);
} else if (command === "check") {
  const [file] = args;
  if (!file) fail("使い方：npm run lexicon -- check <additions.json> [--source <source.md>] [--current <current.json>]");
  const { add, check, score, lex } = checkOne(file, flags.source, flags.current);
  const out = flags.out ?? join(dirname(file), "report.md");
  writeFileSync(out, ai.checkReport(file, add, check, score, lex));
  console.log(`${out}：通らないもの ${check.errors.length}、見るとよいもの ${check.warnings.length}`);
  for (const [k, v] of ai.scoreRows(score)) console.log(`  ${k}：${v}`);
} else if (command === "compare") {
  const [unit, source, ...pairs] = args;
  if (!unit || !source || pairs.length === 0) fail("使い方：npm run lexicon -- compare <単元> <source.md> <名前>=<additions.json> ... [--out <compare.md>]");
  const rivals = pairs.map((pair) => {
    const [name, file] = pair.split("=");
    const r = checkOne(file, source, flags.current);
    writeFileSync(join(dirname(file), "report.md"), ai.checkReport(file, r.add, r.check, r.score, r.lex));
    return { name, ...r };
  });
  const questions = ai.parseSource(read(source));
  const nowScore = ai.predict(lexicon, ai.casesOfLexicon(lexicon, unit));
  const out = flags.out ?? join(dirname(source), "compare.md");
  writeFileSync(out, ai.compareReport(unit, questions, lexicon, nowScore, rivals));
  console.log(`${out} に書きました。`);
} else {
  fail("使い方：npm run lexicon -- export | check | compare（くわしくは scripts/lexicon-ai.mjs の先頭）");
}

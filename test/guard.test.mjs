import { test } from "node:test";
import assert from "node:assert/strict";
import { internals } from "../lib/index.js";

const CFG = { maxOutputChars: 800, growthRatio: 2.5, skipGreetings: true };
const { lintDraft, buildSkeleton, composeExecutionContract, contractFor, contractLevel, CLAUSES } = internals;

function level(draft) {
  return contractFor(draft, lintDraft(draft, CFG)).level;
}

test("a draft that already states format and boundary gets no contract at all", () => {
  assert.equal(level("把下面 3 段英文翻成中文，保留专业术语，每段一段译文，不要解释"), "none");
  assert.equal(level("帮我写个新品上市的文案，200 字以内，不要喊口号"), "none");
  assert.equal(level("用表格列出三款机型的价格和重量，不超过 6 行，不要推荐"), "none");
});

test("a bare question is not a task, so it gets no delivery contract", () => {
  assert.equal(level("明天几号"), "none");
  assert.equal(level("这个项目的负责人是谁"), "none");
});

test("one open slot earns one sentence, not a block", () => {
  const draft = "帮我写个周报";
  const result = contractFor(draft, lintDraft(draft, CFG));
  assert.equal(result.level, "minimal");
  assert.equal(result.text, CLAUSES.defaults);
  assert.ok(!result.text.includes("##"));
  assert.ok(!result.text.includes("复述"));
  assert.ok(!result.text.includes("确认"));
});

test("vague or deictic drafts get restate + one-question + defaults", () => {
  const draft = "这个改一下";
  const result = contractFor(draft, lintDraft(draft, CFG));
  assert.equal(result.level, "standard");
  assert.match(result.text, /## 执行约定/);
  assert.match(result.text, /3 行写「目标 \/ 不做 \/ 验收」/);
  assert.match(result.text, /最多 1 个问题/);
  assert.doesNotMatch(result.text, /高风险确认|回复“确认”/);
});

test("irreversible actions keep the confirmation gate, plain code work does not", () => {
  const del = contractFor("删除生产数据库里的旧表并发布新版本", lintDraft("删除生产数据库里的旧表并发布新版本", CFG));
  assert.equal(del.level, "strict");
  assert.match(del.text, /影响范围 \/ 不可逆动作 \/ 回滚方式/);
  assert.match(del.text, /回复“确认”再执行/);
  assert.doesNotMatch(del.text, /测试或检查结果/);

  const code = contractFor("修复登录接口报错", lintDraft("修复登录接口报错", CFG));
  assert.equal(code.level, "standard");
  assert.match(code.text, /最多 1 个问题/);
});

test("levels are ordered and derived from the lint, not from task type", () => {
  assert.equal(contractLevel("这个改一下", lintDraft("这个改一下", CFG)).level, 2);
  assert.equal(contractLevel("帮我写个周报", lintDraft("帮我写个周报", CFG)).level, 1);
  assert.equal(contractLevel("明天几号", lintDraft("明天几号", CFG)).level, 0);
});

test("the host appends exactly one contract and never duplicates it", () => {
  const draft = "这个改一下";
  const lint = lintDraft(draft, CFG);
  const body = buildSkeleton(draft, lint);
  const once = composeExecutionContract(body, { draft, lint, cfg: CFG });
  const twice = composeExecutionContract(once.prompt, { draft, lint, cfg: CFG });
  assert.equal(twice.prompt, once.prompt);
  assert.equal((twice.prompt.match(/## 执行约定/g) || []).length, 1);
});

test("the minimal one-liner is stripped before recomposing", () => {
  const draft = "帮我写个周报";
  const lint = lintDraft(draft, CFG);
  const once = composeExecutionContract("写一份本周周报。", { draft, lint, cfg: CFG });
  const twice = composeExecutionContract(once.prompt, { draft, lint, cfg: CFG });
  assert.equal(twice.prompt, once.prompt);
  assert.equal((twice.prompt.match(/缺的信息按能直接用的默认补/g) || []).length, 1);
});

test("none leaves the body untouched", () => {
  const draft = "用表格列出三款机型的价格和重量，不超过 6 行，不要推荐";
  const lint = lintDraft(draft, CFG);
  const result = composeExecutionContract("列出三款机型。", { draft, lint, cfg: CFG });
  assert.equal(result.guard, "none");
  assert.equal(result.prompt, "列出三款机型。");
});

test("clamping reserves room for whichever contract applies", () => {
  const strictDraft = "删除生产库旧表并发布新版本";
  const lint = { budget: { maxChars: 500 } };
  const result = composeExecutionContract("正文。".repeat(2000), { draft: strictDraft, lint, cfg: CFG });
  assert.ok(result.truncated);
  assert.ok(Array.from(result.prompt).length <= 500);
  assert.match(result.prompt, /## 执行约定（严格）/);
});

test("a complaint about the last delivery is graded as rework, not a new task", () => {
  const draft = "这个和卡片配方明显反着的啊，完全就是原生无改动啊，按卡片配方来啊";
  const lint = lintDraft(draft, CFG);
  assert.ok(lint.items.some((item) => item.code === "REWORK"));
  assert.ok(!lint.items.some((item) => item.code === "NO_ACTION"));
  const result = contractFor(draft, lint);
  assert.equal(result.level, "repair");
  assert.match(result.text, /## 返工约定/);
  assert.match(result.text, /只改被指出的部分/);
  assert.doesNotMatch(result.text, /缺的信息按能直接用的默认补/);
});

test("rework skeleton names the target and the basis instead of saying 帮我看看", () => {
  const draft = "这个和卡片配方明显反着的啊，完全就是原生无改动啊，按卡片配方来啊";
  const body = buildSkeleton(draft, lintDraft(draft, CFG));
  assert.doesNotMatch(body, /帮我看看/);
  assert.match(body, /这是返工，不是新任务/);
  assert.match(body, /「卡片配方」/);
  assert.match(body, /不要另起一版重写/);
});

test("a first-turn request that cites a rule is still a task", () => {
  /* Citing a rule is not a complaint; only a contrast makes it rework. */
  assert.notEqual(level("帮我写个新品文案，按品牌调性来，200 字以内"), "repair");
  assert.notEqual(level("按卡片配方做一版原生卡片"), "repair");
  assert.equal(level("这个纹样不对，按卡片配方重画一遍"), "repair");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { internals } from "../lib/index.js";

const CFG = { maxOutputChars: 800, growthRatio: 2.5, skipGreetings: true };
const { lintDraft, buildSkeleton, composeExecutionContract, executionContract, guardLevelFor } = internals;

test("ordinary tasks get the light contract; code and irreversible actions get strict", () => {
  assert.equal(guardLevelFor("帮我写个周报"), "light");
  assert.equal(guardLevelFor("把这段文字压缩到 200 字"), "light");
  assert.equal(guardLevelFor("修复登录接口报错"), "strict");
  assert.equal(guardLevelFor("删除生产数据库里的旧表"), "strict");
  assert.equal(guardLevelFor("把插件发布到 npm"), "strict");
  assert.equal(guardLevelFor("给客户付款并开票"), "strict");
});

test("the host appends exactly one contract after the prompt body", () => {
  const draft = "帮我写个周报";
  const lint = lintDraft(draft, CFG);
  const skeleton = buildSkeleton(draft, lint);
  const result = composeExecutionContract(skeleton, { draft, lint, cfg: CFG });
  assert.equal(result.guard, "light");
  assert.ok(result.prompt.endsWith(executionContract(draft)));
  assert.equal((result.prompt.match(/## 执行约定/g) || []).length, 1);
  assert.match(result.prompt, /动手前/);
  assert.match(result.prompt, /交付前/);
});

test("an existing trailing contract is replaced, not duplicated", () => {
  const draft = "修复支付回调接口";
  const lint = lintDraft(draft, CFG);
  const body = "## 目标\n修好回调\n\n## 验收标准\n回调成功";
  const once = composeExecutionContract(body, { draft, lint, cfg: CFG });
  const twice = composeExecutionContract(once.prompt, { draft, lint, cfg: CFG });
  assert.equal(twice.prompt, once.prompt);
  assert.equal((twice.prompt.match(/## 执行约定/g) || []).length, 1);
});

test("strict contract includes the irreversible-action confirmation gate", () => {
  const draft = "删除生产库旧表并发布新版本";
  const lint = lintDraft(draft, CFG);
  const result = composeExecutionContract("## 目标\n删表", { draft, lint, cfg: CFG });
  assert.equal(result.guard, "strict");
  assert.match(result.prompt, /高风险确认/);
  assert.match(result.prompt, /回复“确认”/);
  assert.match(result.prompt, /测试\/检查结果/);
});

test("clamping keeps the contract and stays within the budget", () => {
  const draft = "帮我写个周报";
  const lint = { budget: { maxChars: 500 } };
  const result = composeExecutionContract("正文。".repeat(2000), { draft, lint, cfg: CFG });
  const total = Array.from(result.prompt).length;
  assert.ok(result.truncated);
  assert.ok(total <= 500, `total=${total}`);
  assert.ok(result.prompt.endsWith(executionContract(draft)));
});

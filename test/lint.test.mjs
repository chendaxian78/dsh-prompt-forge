import { test } from "node:test";
import assert from "node:assert/strict";
import { internals } from "../lib/index.js";

const { lintDraft, buildSkeleton, parseSections, checkInvariants, clampOutput } = internals;

const CFG = {
  maxOutputChars: 800,
  growthRatio: 2.5,
  skipGreetings: true,
};

test("greetings are never rewritten", () => {
  for (const text of ["谢谢", "好的", "ok", "收到", "👍", "？"]) {
    const lint = lintDraft(text, CFG);
    assert.equal(lint.type, "SKIP", text);
    assert.equal(lint.items[0].code, "NOT_A_TASK");
  }
});

test("a one-line task is flagged for the four missing slots", () => {
  const lint = lintDraft("帮我写个周报", CFG);
  assert.equal(lint.type, "TASK");
  const codes = lint.items.map((i) => i.code);
  assert.ok(codes.includes("NO_OUTPUT"));
  assert.ok(codes.includes("NO_AUDIENCE"));
  assert.ok(codes.includes("NO_ACCEPT"));
  assert.ok(codes.includes("NO_CONSTRAINT"));
  assert.ok(lint.budget.maxChars <= 800);
});

test("dangling references are called out", () => {
  const lint = lintDraft("这个怎么改", CFG);
  assert.ok(lint.items.some((i) => i.code === "DANGLING_REF"));
});

test("material mentioned but not supplied is flagged", () => {
  const lint = lintDraft("帮我看看这个报错日志", CFG);
  assert.ok(lint.items.some((i) => i.code === "MISSING_MATERIAL"));
});

test("pasted code suppresses the missing-material flag and is protected", () => {
  const draft = "这段代码报错 TypeError: x is not a function\n```js\nconst x = 1\n```\n怎么修";
  const lint = lintDraft(draft, CFG);
  assert.ok(!lint.items.some((i) => i.code === "MISSING_MATERIAL"));
  const checks = checkInvariants({
    input: draft,
    context: "",
    output: "**目标**：修复报错\n\n```js\nconst x = 1\n```",
    lint,
    cfg: CFG,
  });
  assert.equal(checks.filter((c) => c.code === "VERBATIM_LOST").length, 0);
});

test("verbatim loss and invented numbers are detected", () => {
  const input = "按 https://example.com/a?b=1 这个链接查，跑完 3 个用例";
  const lint = lintDraft(input, CFG);
  const checks = checkInvariants({
    input,
    context: "",
    output: "**目标**：查一下\n\n请参考 2026 年 12 月的资料，覆盖 15 个用例",
    lint,
    cfg: CFG,
  });
  assert.ok(checks.some((c) => c.code === "VERBATIM_LOST"));
  assert.ok(checks.some((c) => c.code === "NEW_FACTS"));
});

test("language drift is detected", () => {
  const checks = checkInvariants({
    input: "帮我写一份产品介绍，面向客户，200 字以内",
    context: "",
    output: "Write a product introduction for customers in under 200 words.",
    lint: { budget: { maxChars: 800 } },
    cfg: CFG,
  });
  assert.ok(checks.some((c) => c.code === "LANGUAGE_DRIFT"));
});

test("sections parse out of the model contract", () => {
  const raw = [
    "STATUS: OK",
    "DIAGNOSIS: 缺输出格式 → 模型会给散文 · 缺受众 → 语气对不上",
    "PROMPT:",
    "**目标**：写周报",
    "",
    "**输出格式**：三节，每节 3 条",
    "CHANGES: 补 4 处、删 0 处、标注 1 处假设",
  ].join("\n");
  const parsed = parseSections(raw);
  assert.equal(parsed.status, "OK");
  assert.equal(parsed.diagnosis.length, 2);
  assert.match(parsed.prompt, /三节/);
  assert.match(parsed.changes, /补 4 处/);
});

test("fenced prompt is unwrapped and long output is clamped", () => {
  const long = "第一段。".repeat(200);
  const clamped = clampOutput(long, 120);
  assert.ok(clamped.truncated);
  assert.ok(Array.from(clamped.prompt).length <= 130);
});

test("skeleton speaks in the user's voice instead of a form", () => {
  const draft = "帮我写个周报";
  const lint = lintDraft(draft, CFG);
  const skeleton = buildSkeleton(draft, lint);
  assert.match(skeleton, /^帮我写个周报/);
  assert.ok(!skeleton.includes("待补"));
  assert.ok(!skeleton.includes("我的理解"));
  assert.ok(!skeleton.includes("undefined"));
});

test("code skeleton asks for the missing evidence without placeholders", () => {
  const draft = "这个报错怎么修";
  const lint = lintDraft(draft, CFG);
  const skeleton = buildSkeleton(draft, lint);
  assert.match(skeleton, /帮我看看：这个报错怎么修/);
  assert.match(skeleton, /还差哪一段/);
  assert.ok(!skeleton.includes("待补"));
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { internals } from "../lib/index.js";

const {
  planDirections,
  parseDirections,
  buildDirectionSkeleton,
  AXES,
  EMPTY_TALK_RE,
  directionKey,
  writeDirections,
  readDirections,
} = internals;

test("open visual draft picks the person axis, not the art-style axis", () => {
  const plan = planDirections("我想画一个美女");
  assert.ok(plan, "should diverge");
  assert.equal(plan.key, "look");
  assert.equal(plan.slots.length, 3);
  assert.deepEqual(
    plan.slots.map((s) => s.label),
    ["黑长直·冷调", "大波浪·暖调", "短发·高反差"],
  );
});

test("a slot the user already named stops the divergence", () => {
  assert.equal(planDirections("画一个黑长直的美女"), null);
  assert.equal(planDirections("画个大波浪卷发的女生"), null);
  assert.equal(planDirections("做个二次元头像"), null);
});

test("copywriting diverges on tone, code and reports do not", () => {
  assert.equal(planDirections("帮我写个新品上市的文案")?.key, "tone");
  assert.equal(planDirections("帮我写个周报"), null);
  assert.equal(planDirections("这个报错怎么回事"), null);
  assert.equal(planDirections("把这段翻成英文"), null);
  assert.equal(planDirections("帮我把表格按月份汇总"), null);
});

test("long drafts are left alone: they are already specific", () => {
  const long = "画一个女生".repeat(40);
  assert.equal(planDirections(long), null);
});

test("every divergent axis carries three named slots with seeds", () => {
  for (const [key, axis] of Object.entries(AXES)) {
    assert.equal(axis.slots.length, 3, key);
    for (const slot of axis.slots) {
      assert.ok(slot.label.length > 1, key);
      assert.ok(slot.seed.length > 10, key);
      assert.ok(Array.isArray(slot.keys) && slot.keys.length > 0, key);
    }
  }
});

test("parseDirections reads the three blocks and ignores the trailer", () => {
  const raw = [
    "STATUS: OK",
    "DIAGNOSIS: 造型未定 · 结果会随模型分布漂移",
    "QUESTIONS:",
    "DIRECTIONS:",
    "[1] 黑长直·冷调",
    "帮我画一张人像：黑长直、中分及腰，冷白偏青。",
    "[2] 大波浪·暖调",
    "帮我画一张人像：32mm 大波浪，暖调窗光。",
    "[3] 短发·高反差",
    "帮我画一张人像：齐耳短发，单灯硬光。",
    "PICK: 1",
    "CHANGES: 三档各锁六个参数",
  ].join("\n");
  const dirs = parseDirections(raw);
  assert.equal(dirs.length, 3);
  assert.equal(dirs[0].label, "黑长直·冷调");
  assert.ok(dirs[2].prompt.includes("单灯硬光"));
  assert.ok(!dirs[2].prompt.includes("CHANGES"));
});

test("parseDirections returns nothing when the model ignores the format", () => {
  assert.deepEqual(parseDirections("PROMPT: 帮我画个美女\nCHANGES: 没给方向"), []);
});

test("local skeleton is speakable, concrete and free of placeholders", () => {
  const plan = planDirections("我想画一个美女");
  const out = buildDirectionSkeleton("我想画一个美女", plan);
  assert.equal(out.length, 3);
  for (let i = 0; i < 3; i++) {
    assert.ok(out[i].includes(plan.slots[i].label), "label");
    assert.ok(!/待补|我的理解|用户希望/.test(out[i]), "no analysis voice");
    assert.ok(!EMPTY_TALK_RE.test(out[i]), "no empty talk");
    assert.ok(/^\S/.test(out[i]), "starts with a request");
  }
  assert.ok(out[0].includes("85mm"), "seed parameters survive");
});

test("direction cache round-trips and expires by key", () => {
  const key = directionKey("s1", "我想画一个美女");
  assert.equal(key, directionKey("s1", "我想画一个美女"));
  assert.notEqual(key, directionKey("s2", "我想画一个美女"));

  const plan = planDirections("我想画一个美女");
  writeDirections(key, plan, plan.slots.map((s) => ({ label: s.label, prompt: s.seed })));
  const hit = readDirections(key);
  assert.equal(hit.directions.length, 3);
  assert.equal(hit.plan.key, "look");
  assert.equal(readDirections("s1::nope"), null);
});

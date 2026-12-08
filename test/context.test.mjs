import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { internals } from "../lib/index.js";

const cfg = { useConversationContext: true, useProjectContext: true, contextTurns: 6, preferSessionModel: true };

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "pf-project-"));
  writeFileSync(join(root, "AGENTS.md"), "# 约定\n所有接口必须保留向后兼容。\n");
  writeFileSync(join(root, "package.json"), JSON.stringify({ name: "demo-app", description: "demo" }));
  mkdirSync(join(root, "src"));
  writeFileSync(join(root, "README.md"), "demo readme");
  return root;
}

function fakeCtx(root, messages) {
  return {
    sessions: {
      get(id) {
        if (id !== "s1") return undefined;
        return {
          header: { cwd: root },
          deriveMessages: () => messages,
        };
      },
    },
  };
}

test("collectContext reads recent messages and the project", () => {
  const root = fixture();
  const messages = [
    { role: "system", content: [{ type: "text", text: "system" }] },
    { role: "user", content: [{ type: "text", text: "这个接口报 500" }] },
    { role: "assistant", content: [{ type: "text", text: "先看日志" }] },
  ];
  const packet = internals.collectContext(fakeCtx(root, messages), "s1", cfg);
  assert.equal(packet.turns, 2);
  assert.match(packet.text, /会话上下文（最近 2 条）/);
  assert.match(packet.text, /用户：这个接口报 500/);
  assert.match(packet.text, /AI：先看日志/);
  assert.equal(packet.project.name, root.split("/").pop());
  assert.equal(packet.project.agents, true);
  assert.match(packet.text, /向后兼容/);
});

test("collectContext degrades to empty without a session", () => {
  const packet = internals.collectContext({ sessions: { get: () => undefined } }, "missing", cfg);
  assert.equal(packet.turns, 0);
  assert.equal(packet.text, "");
  assert.equal(packet.project, null);
});

test("resolveRoute follows the session model when it is available", async () => {
  const calls = [];
  const llm = {
    async listModels(provider) {
      if (provider === "p") return [{ id: "m" }];
      return [];
    },
    listProviders: () => [{ id: "q" }],
    async stream() {},
  };
  const route = await internals.resolveRoute({ llm }, { preferSessionModel: true, reasoningEffort: "" }, { provider: "p", model: "m" });
  assert.equal(route.provider, "p");
  assert.equal(route.model, "m");
  assert.equal(route.aligned, true);
  assert.equal(route.source, "session");
});

test("resolveRoute reports a fallback when the session model is unavailable", async () => {
  const llm = {
    async listModels(provider) {
      if (provider === "q") return [{ id: "f" }];
      return [];
    },
    listProviders: () => [{ id: "q" }],
    async stream() {},
  };
  const route = await internals.resolveRoute({ llm }, { preferSessionModel: true }, { provider: "p", model: "x" });
  assert.equal(route.provider, "q");
  assert.equal(route.model, "f");
  assert.equal(route.aligned, false);
  assert.deepEqual(route.requested, { provider: "p", model: "x" });
});

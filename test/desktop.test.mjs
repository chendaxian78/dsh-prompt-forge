import { test } from "node:test";
import assert from "node:assert/strict";
import { internals } from "../lib/index.js";

const { isLoopback } = internals;

test("accepts the Web loopback Host header", () => {
  assert.equal(isLoopback({ headers: { host: "127.0.0.1:3080" }, socket: {} }), true);
  assert.equal(isLoopback({ headers: { host: "localhost:3080" }, socket: {} }), true);
});

test("accepts Desktop's rewritten Host when the peer is loopback", () => {
  const req = { headers: { host: "dsh-app://app" }, socket: { remoteAddress: "127.0.0.1" } };
  assert.equal(isLoopback(req), true);
  const req6 = { headers: {}, socket: { remoteAddress: "::1" } };
  assert.equal(isLoopback(req6), true);
});

test("rejects a public peer with a non-loopback Host", () => {
  const req = { headers: { host: "evil.example" }, socket: { remoteAddress: "203.0.113.9" } };
  assert.equal(isLoopback(req), false);
  assert.equal(isLoopback({ headers: { host: "evil.example" } }), false);
});

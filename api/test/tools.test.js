import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { MyLearnQ } from "../src/index.js";
import { createTools, runTool, compact } from "../src/tools.js";

test("compact haalt lege velden, plaatjes en raw weg en kort teksten in", () => {
  const v = compact({ a: null, b: "", c: [], d: "x".repeat(2000), imageUrl: "http://x", raw: { big: 1 }, e: { f: 1, g: undefined } });
  assert.deepEqual(Object.keys(v), ["d", "e"]);
  assert.ok(v.d.endsWith("[ingekort]"));
  assert.deepEqual(v.e, { f: 1 });
});

test("check_answer stuurt de goede velden en slaat niets op", async () => {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ isCorrect: false, feedback: "Denk aan licht.", formGuidance: "" }), { status: 200 });
  };
  const tools = createTools(new MyLearnQ({ fetch, cookie: "a=b" }));
  const r = await runTool(tools, "check_answer", { question: "Waarom is de lucht blauw?", correctAnswer: "verstrooiing", studentAnswer: "de zee" });
  assert.equal(r.ok, true);
  assert.deepEqual(JSON.parse(r.text), { isCorrect: false, feedback: "Denk aan licht." });
  assert.equal(calls[0].url, "https://app.mylearnq.com/api/dutch-language/check-answer");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(JSON.parse(calls[0].init.body).studentAnswer, "de zee");
});

test("runTool geeft een fout als tekst terug", async () => {
  const tools = createTools(new MyLearnQ({ fetch: async () => new Response("x", { status: 500 }) }));
  const r = await runTool(tools, "check_answer", { subject: "latijn", question: "q", correctAnswer: "a", studentAnswer: "b" });
  assert.equal(r.ok, false);
  assert.match(r.text, /Onbekend vak/);
  assert.equal((await runTool(tools, "bestaat_niet")).ok, false);
});

test("elk gereedschap heeft een geldig schema", () => {
  const tools = createTools(new MyLearnQ({ fetch: async () => null }));
  const names = new Set();
  for (const t of tools) {
    assert.match(t.name, /^[a-z_]{3,40}$/);
    assert.ok(!names.has(t.name));
    names.add(t.name);
    assert.equal(t.inputSchema.type, "object");
    for (const r of t.inputSchema.required) assert.ok(r in t.inputSchema.properties);
  }
});

test("MCP server: initialize, tools/list en tools/call zonder cookie", async () => {
  const bin = fileURLToPath(new URL("../bin/mcp.js", import.meta.url));
  const env = { ...process.env };
  delete env.MYLEARNQ_COOKIE;
  const child = spawn(process.execPath, [bin], { env, stdio: ["pipe", "pipe", "ignore"] });
  const lines = [];
  let buf = "";
  const waitFor = id => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), 5000);
    const check = () => {
      const hit = lines.find(l => l.id === id);
      if (hit) { clearTimeout(timer); resolve(hit); } else setTimeout(check, 10);
    };
    check();
  });
  child.stdout.on("data", d => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) { lines.push(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); }
  });
  const send = m => child.stdin.write(JSON.stringify(m) + "\n");
  try {
    send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } });
    const init = await waitFor(1);
    assert.equal(init.result.protocolVersion, "2025-06-18");
    assert.equal(init.result.serverInfo.name, "mylearnq");
    send({ jsonrpc: "2.0", method: "notifications/initialized" });
    send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const list = await waitFor(2);
    assert.ok(list.result.tools.some(t => t.name === "list_challenges"));
    send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_profile", arguments: {} } });
    const call = await waitFor(3);
    assert.equal(call.result.isError, true);
    assert.match(call.result.content[0].text, /MYLEARNQ_COOKIE/);
    send({ jsonrpc: "2.0", id: 4, method: "nope" });
    assert.equal((await waitFor(4)).error.code, -32601);
  } finally {
    child.kill();
  }
});

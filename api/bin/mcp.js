#!/usr/bin/env node
// MCP server voor MyLearnQ, zonder afhankelijkheden.
// Hiermee kan een AI app (Claude Desktop, Claude Code, Cursor, VS Code en meer)
// vragen beantwoorden over je challenges, check-ins, skills, rubrics en reflecties.
//
// Gebruik: MYLEARNQ_COOKIE="..." npx mylearnq-mcp
// Het protocol is JSON-RPC 2.0 over stdin en stdout, één bericht per regel.

import { createInterface } from "node:readline";
import { MyLearnQ } from "../src/index.js";
import { createTools, runTool } from "../src/tools.js";

const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const INSTRUCTIONS = `Deze server leest de gegevens van een leerling in MyLearnQ, een leerplatform voor middelbare scholen.
Een challenge is een project van de leerling met drie fases: voorbereiding, uitvoering en evaluatie.
Bij een check-in plant de leerling per dag zijn werkblokken. Skills zijn executieve functies, zoals plannen en organiseren.
Alles is alleen lezen. Antwoord in de taal van de gebruiker, kort en concreet.`;

const cookie = process.env.MYLEARNQ_COOKIE;
const client = new MyLearnQ({ cookie, baseUrl: process.env.MYLEARNQ_URL });
const tools = createTools(client);

const send = msg => process.stdout.write(JSON.stringify(msg) + "\n");
const reply = (id, result) => send({ jsonrpc: "2.0", id, result });
const fail = (id, code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });
// Logs gaan naar stderr, want stdout is voor het protocol
const log = (...a) => console.error("[mylearnq-mcp]", ...a);

async function handle(msg) {
  const { id, method, params } = msg;
  const isRequest = id !== undefined && id !== null;
  switch (method) {
    case "initialize": {
      const asked = params?.protocolVersion;
      return reply(id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "mylearnq", title: "MyLearnQ", version: "0.3.0" },
        instructions: INSTRUCTIONS
      });
    }
    case "ping":
      return reply(id, {});
    case "tools/list":
      return reply(id, {
        tools: tools.map(t => ({ name: t.name, description: t.description, inputSchema: t.inputSchema, annotations: { readOnlyHint: true, openWorldHint: true } }))
      });
    case "tools/call": {
      if (!cookie) return reply(id, { content: [{ type: "text", text: "MYLEARNQ_COOKIE is niet ingesteld in de configuratie van deze MCP server." }], isError: true });
      const r = await runTool(tools, params?.name, params?.arguments);
      return reply(id, { content: [{ type: "text", text: r.text }], isError: !r.ok });
    }
    default:
      // Meldingen (zonder id) zoals notifications/initialized hebben geen antwoord nodig
      if (isRequest) fail(id, -32601, "Onbekende methode: " + method);
  }
}

if (!cookie) log("Let op: MYLEARNQ_COOKIE is niet ingesteld. De gereedschappen geven dan een foutmelding.");

const rl = createInterface({ input: process.stdin });
rl.on("line", line => {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch { return fail(null, -32700, "Ongeldige JSON"); }
  const list = Array.isArray(msg) ? msg : [msg];
  for (const m of list) handle(m).catch(e => { log(e); if (m.id != null) fail(m.id, -32603, e.message || "Interne fout"); });
});
rl.on("close", () => process.exit(0));

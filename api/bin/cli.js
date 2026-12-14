#!/usr/bin/env node
// Kleine commandoregeltool bovenop mylearnq-api.
// Gebruik: MYLEARNQ_COOKIE="..." npx mylearnq <commando> [--json]

import { MyLearnQ, MyLearnQAuthError } from "../src/index.js";

const HELP = `mylearnq <commando> [--json]

Commando's:
  me           Je account
  challenges   Je challenges met fase en voortgang
  checkins     Je recente check-ins
  growth       Kernwaarden en werelden
  notes        Je ideeën
  sessions     Inspiratiesessies
  rubrics      Je rubricniveaus per challenge
  skills       Je skills, van meeste naar minste werk
  reflections  Je reflecties

Zet je sessiecookie in de omgevingsvariabele MYLEARNQ_COOKIE.
Zie de README voor hoe je die vindt. Behandel hem als een wachtwoord.`;

const [cmd, ...rest] = process.argv.slice(2);
const asJson = rest.includes("--json");

if (!cmd || cmd === "help" || cmd === "--help") {
  console.log(HELP);
  process.exit(0);
}

const cookie = process.env.MYLEARNQ_COOKIE;
if (!cookie) {
  console.error("MYLEARNQ_COOKIE is niet ingesteld. Typ 'mylearnq help' voor uitleg.");
  process.exit(1);
}

const client = new MyLearnQ({ cookie, baseUrl: process.env.MYLEARNQ_URL });
const out = data => console.log(asJson ? JSON.stringify(data, null, 2) : data);

try {
  switch (cmd) {
    case "me": {
      const u = await client.me();
      out(asJson ? u : `${u.name} (${u.role}), id ${u.userId}`);
      break;
    }
    case "challenges": {
      const { challenges } = await client.challenges();
      if (asJson) out(challenges);
      else for (const c of challenges) console.log(`${c.phase.label.padEnd(14)} ${String(Math.round(c.phase.progress)).padStart(3)}%  ${c.title}`);
      break;
    }
    case "checkins": {
      const { checkIns } = await client.checkIns();
      if (asJson) out(checkIns);
      else for (const c of checkIns.slice(0, 10)) console.log(`${c.date}  ${c.status.padEnd(10)} ${c.items.length} blok(ken)`);
      break;
    }
    case "growth": {
      const g = await client.growth();
      if (asJson) out(g.coreValues);
      else for (const v of g.coreValues) console.log(`${v.title.padEnd(16)} ${(v.studentScore ?? 0).toFixed(1)}`);
      break;
    }
    case "notes": out((await client.notes()).notes); break;
    case "sessions": {
      const { sessions } = await client.sessions();
      if (asJson) out(sessions);
      else for (const s of sessions) console.log(`${s.sessionDate}  ${s.isRegistered ? "ingeschreven" : "            "}  ${s.title}`);
      break;
    }
    case "rubrics": {
      const { challenges } = await client.rubrics();
      const all = [];
      for (const c of challenges) all.push({ ...c, phases: await client.rubricScores(c.challengeId) });
      if (asJson) { out(all); break; }
      for (const c of all) {
        const rows = c.phases.flatMap(p => p.rubrics.flatMap(r => r.rows));
        const done = rows.filter(r => r.studentScore !== null);
        const avg = done.length ? (done.reduce((a, r) => a + r.studentLevel, 0) / done.length).toFixed(1) : "-";
        console.log(`${String(done.length).padStart(2)}/${String(rows.length).padEnd(3)} ingevuld, gem. niveau ${avg.padEnd(4)} ${c.title}`);
      }
      break;
    }
    case "skills": {
      const s = await client.skills();
      if (asJson) { out(s); break; }
      for (const r of s.ranking) console.log(`${String(r.rank).padStart(2)}. ${r.skill.label.padEnd(36)} ${r.visibility.toFixed(1)}/5`);
      for (const x of s.open) console.log(`\nBezig: ${x.label || x.skillKey} (${x.status})`);
      break;
    }
    case "reflections": {
      const r = await client.reflections();
      if (asJson) { out(r.entries); break; }
      if (!r.visible) console.log("Reflectie staat uit voor jouw school.");
      for (const e of r.entries) console.log(`${e.createdAt.slice(0, 10)}  ${e.answerCount} antwoorden`);
      break;
    }
    default:
      console.error(`Onbekend commando: ${cmd}\n\n${HELP}`);
      process.exit(1);
  }
} catch (e) {
  console.error(e instanceof MyLearnQAuthError ? "Niet ingelogd: je cookie is ongeldig of verlopen." : e.message);
  process.exit(1);
}

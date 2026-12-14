// Gereedschappen (tools) voor een AI agent, bovenop de MyLearnQ client.
// Elk gereedschap heeft een naam, een uitleg voor het model, een JSON schema
// voor de invoer en een functie die het uitvoert. De MCP server gebruikt ze,
// maar je kunt ze ook in je eigen agent stoppen.
//
// Alles leest alleen. Niets verandert iets in MyLearnQ.

import { CHECK_SUBJECTS, SKILLS } from "./index.js";

const MAX_TEXT = 1200;
const MAX_ITEMS = 60;

/**
 * Maakt een antwoord klein genoeg voor een model: lege velden eruit,
 * lange teksten ingekort en lange lijsten afgekapt.
 */
export function compact(value, depth = 0) {
  if (value === null || value === undefined || value === "") return undefined;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value.length > MAX_TEXT ? value.slice(0, MAX_TEXT) + " [ingekort]" : value;
  if (typeof value !== "object") return value;
  if (depth > 6) return undefined;
  if (Array.isArray(value)) {
    const out = value.slice(0, MAX_ITEMS).map(v => compact(v, depth + 1)).filter(v => v !== undefined);
    if (value.length > MAX_ITEMS) out.push(`[nog ${value.length - MAX_ITEMS} items]`);
    return out;
  }
  if (value instanceof Map) return compact(Object.fromEntries(value), depth);
  if (value instanceof Set) return compact([...value], depth);
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (k === "raw" || /image|avatar|photo|cover|url$/i.test(k)) continue;
    const c = compact(v, depth + 1);
    if (c !== undefined && !(Array.isArray(c) && !c.length)) out[k] = c;
  }
  return out;
}

const obj = (properties = {}, required = []) => ({ type: "object", properties, required, additionalProperties: false });

/**
 * De gereedschappen voor een client.
 * @param {import("./index.js").MyLearnQ} client
 */
export function createTools(client) {
  const challengeBrief = c => ({
    challengeId: c.challengeId, title: c.title, phase: c.phase?.label, progress: Math.round(c.phase?.progress || 0),
    learningQuestion: c.learningQuestion, worlds: c.worlds, startedOn: c.startPreparationDate,
    presentationDate: c.presentationDate, endDate: c.endChallengeDate
  });

  return [
    {
      name: "get_profile",
      description: "Het account van de ingelogde leerling: naam, rol en id.",
      inputSchema: obj(),
      run: async () => {
        const u = await client.me();
        return { userId: u.userId, name: u.name, role: u.role, educationLevel: u.educationLevel, educationYear: u.educationYear };
      }
    },
    {
      name: "list_challenges",
      description: "Alle challenges (projecten) van de leerling met fase, voortgang en leervraag. Gebruik status om te filteren.",
      inputSchema: obj({ status: { type: "string", enum: ["active", "completed", "all"], description: "Standaard active" } }),
      run: async ({ status = "active" } = {}) => {
        const r = await client.challenges();
        const list = status === "all" ? r.challenges : status === "completed" ? r.completed : r.active;
        return { openCount: r.openCount, maxOpen: r.maxOpen, challenges: list.map(challengeBrief) };
      }
    },
    {
      name: "get_challenge",
      description: "Alle details van één challenge: pitch, leervraag, deelvragen, perspectieven, stappen en datums.",
      inputSchema: obj({ challengeId: { type: "number" } }, ["challengeId"]),
      run: async ({ challengeId }) => {
        const r = await client.challenges();
        const c = r.challenges.find(x => Number(x.challengeId) === Number(challengeId));
        if (!c) throw new Error("Geen challenge met id " + challengeId);
        return c;
      }
    },
    {
      name: "list_checkins",
      description: "De recente check-ins: per dag de geplande blokken, taken, minuten en status. Ook de vragen van de check-in.",
      inputSchema: obj({ days: { type: "number", description: "Hoeveel van de laatste check-ins, standaard 10" } }),
      run: async ({ days = 10 } = {}) => {
        const r = await client.checkIns();
        return { questions: r.questions, workBlocksPerDay: r.workBlocksPerDay, checkIns: r.checkIns.slice(0, Math.max(1, Math.min(60, days))) };
      }
    },
    {
      name: "get_skills",
      description: "De skills (executieve functies): ranglijst van de laatste meting, trend, gekozen skills met status en wat je kunt kiezen.",
      inputSchema: obj(),
      run: async () => {
        const r = await client.skills();
        return {
          ranking: r.ranking.map(x => ({ ...x, skill: x.skill.label })),
          trend: r.trend, roundCount: r.roundCount,
          open: r.open.map(x => ({ id: x.id, skill: x.skill.label, label: x.label, status: x.status, durationWeeks: x.durationWeeks, startDate: x.startDate })),
          finished: r.finished.map(x => ({ id: x.id, skill: x.skill.label, label: x.label, status: x.status })),
          skills: SKILLS.map(s => ({ key: s.key, label: s.label, question: s.question }))
        };
      }
    },
    {
      name: "get_rubrics",
      description: "Rubrics. Zonder challengeId: de challenges met een rubric en de rubricrijen. Met challengeId: per fase per rij de score van leerling en coach (0 tot 100) en het niveau (1 tot 4, 4 is het best).",
      inputSchema: obj({ challengeId: { type: "number" } }),
      run: async ({ challengeId } = {}) => {
        if (challengeId) return client.rubricScores(challengeId);
        const r = await client.rubrics();
        return { challenges: r.challenges, phases: r.phases.map(p => ({ phaseName: p.phaseName, rubrics: p.rubrics.map(x => ({ title: x.title, rows: x.rows.map(row => ({ title: row.title, latest: row.latest, highestStudent: row.highestStudent, highestCoach: row.highestCoach })) })) })) };
      }
    },
    {
      name: "get_reflections",
      description: "Reflecties: de vragen per fase en de lijst met reflecties. Met entryId ook de antwoorden van die reflectie.",
      inputSchema: obj({ entryId: { type: "number" } }),
      run: async ({ entryId } = {}) => {
        const r = await client.reflections(undefined, entryId);
        return { visible: r.visible, intro: r.intro, phases: r.phases, entries: r.entries, selectedEntry: r.selectedEntry };
      }
    },
    {
      name: "list_notes",
      description: "De ideeën van de leerling (plakbriefjes).",
      inputSchema: obj(),
      run: async () => (await client.notes()).notes.map(n => ({ noteId: n.noteId, content: n.content, color: n.color }))
    },
    {
      name: "get_growth",
      description: "Groei in beeld: scores op de kernwaarden, verdeling over werelden, aanwezigheid bij sessies en notities van de coach.",
      inputSchema: obj(),
      run: async () => { const { raw, ...g } = await client.growth(); return g; }
    },
    {
      name: "list_sessions",
      description: "Inspiratiesessies: datum, tijd, beschrijving, plekken en of de leerling is ingeschreven.",
      inputSchema: obj(),
      run: async () => (await client.sessions()).sessions
    },
    {
      name: "check_answer",
      description: "Laat de nakijk AI van MyLearnQ een antwoord beoordelen, op elk onderwerp. Geeft goed of fout met een hint, nooit het goede antwoord zelf. Handig om de leerling te overhoren. Er wordt niets opgeslagen.",
      inputSchema: obj({
        question: { type: "string" },
        correctAnswer: { type: "string", description: "Het goede antwoord, of wat erin moet staan" },
        studentAnswer: { type: "string" },
        subject: { type: "string", enum: CHECK_SUBJECTS, description: "Standaard dutch-language" }
      }, ["question", "correctAnswer", "studentAnswer"]),
      run: args => client.checkAnswer(args)
    }
  ];
}

/** Voert een gereedschap uit en geeft altijd tekst terug, ook bij een fout. */
export async function runTool(tools, name, args) {
  const tool = tools.find(t => t.name === name);
  if (!tool) return { ok: false, text: "Onbekend gereedschap: " + name };
  try {
    const result = await tool.run(args || {});
    return { ok: true, text: JSON.stringify(compact(result) ?? null) };
  } catch (e) {
    return { ok: false, text: "Fout: " + (e?.message || String(e)) };
  }
}

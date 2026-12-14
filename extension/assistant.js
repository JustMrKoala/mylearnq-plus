// AI-assistent (experimenteel): een agent die vragen beantwoordt over je MyLearnQ.
// Het model kiest zelf welke gegevens het nodig heeft via gereedschappen (tools),
// dezelfde als in de MCP server van mylearnq-api. Alles leest alleen.
//
// Je kiest zelf een AI provider en gebruikt je eigen sleutel. De verzoeken naar de
// provider gaan via de achtergrondpagina van de extensie (background.js).
const LQAssist = (() => {
  /* ---------- Providers ---------- */

  // kind: "anthropic" gebruikt de Messages API, "openai" de Chat Completions API
  // (die ook door Gemini, Mistral, Groq, DeepSeek, xAI, OpenRouter en Ollama wordt ondersteund)
  const PROVIDERS = [
    { id: "anthropic", name: "Anthropic (Claude)", kind: "anthropic", base: "https://api.anthropic.com", model: "claude-sonnet-5-5", models: ["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"], keys: "https://console.anthropic.com/settings/keys" },
    { id: "openai", name: "OpenAI (ChatGPT)", kind: "openai", base: "https://api.openai.com/v1", model: "gpt-5-mini", keys: "https://platform.openai.com/api-keys" },
    { id: "google", name: "Google (Gemini)", kind: "openai", base: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.5-flash", keys: "https://aistudio.google.com/apikey" },
    { id: "mistral", name: "Mistral", kind: "openai", base: "https://api.mistral.ai/v1", model: "mistral-medium-latest", keys: "https://console.mistral.ai/api-keys" },
    { id: "groq", name: "Groq", kind: "openai", base: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile", keys: "https://console.groq.com/keys" },
    { id: "deepseek", name: "DeepSeek", kind: "openai", base: "https://api.deepseek.com/v1", model: "deepseek-chat", keys: "https://platform.deepseek.com/api_keys" },
    { id: "xai", name: "xAI (Grok)", kind: "openai", base: "https://api.x.ai/v1", model: "grok-4", keys: "https://console.x.ai" },
    { id: "openrouter", name: "OpenRouter (veel modellen)", kind: "openai", base: "https://openrouter.ai/api/v1", model: "openrouter/auto", keys: "https://openrouter.ai/keys" },
    { id: "together", name: "Together AI", kind: "openai", base: "https://api.together.xyz/v1", model: "meta-llama/Llama-3.3-70B-Instruct-Turbo", keys: "https://api.together.ai/settings/api-keys" },
    { id: "ollama", name: "Ollama (op je eigen computer)", kind: "openai", base: "http://localhost:11434/v1", model: "llama3.2", noKey: true },
    { id: "lmstudio", name: "LM Studio (op je eigen computer)", kind: "openai", base: "http://localhost:1234/v1", model: "", noKey: true },
    { id: "custom", name: "Eigen adres (OpenAI-compatibel)", kind: "openai", base: "", model: "", optionalKey: true }
  ];

  const provider = id => PROVIDERS.find(p => p.id === id) || PROVIDERS[0];

  /** De instellingen voor een gesprek, met standaardwaarden ingevuld. */
  function config(settings, keys) {
    const p = provider(settings.aiProvider);
    return {
      provider: p,
      model: (settings.aiModel || "").trim() || p.model,
      base: ((settings.aiBase || "").trim() || p.base).replace(/\/+$/, ""),
      key: (keys || {})[p.id] || ""
    };
  }

  /** Wat er nog ontbreekt voordat je kunt chatten, of null. */
  function missing(cfg) {
    if (!cfg.base) return "Vul het adres van je AI in.";
    if (!cfg.model) return "Vul de naam van het model in.";
    if (!cfg.key && !cfg.provider.noKey && !cfg.provider.optionalKey) return "Plak je API sleutel van " + cfg.provider.name + ".";
    return null;
  }

  /* ---------- Verzoeken via de achtergrond ---------- */

  class AssistError extends Error {
    constructor(message, extra = {}) { super(message); Object.assign(this, extra); }
  }

  async function post(url, headers, body) {
    let r;
    try {
      r = await chrome.runtime.sendMessage({ type: "lq-ai", url, headers, body: JSON.stringify(body) });
    } catch (e) {
      throw new AssistError("De extensie is bijgewerkt. Herlaad de pagina.");
    }
    if (!r) throw new AssistError("Geen antwoord van de extensie.");
    if (r.error) throw new AssistError(r.error, { origin: r.origin, network: r.code === "network" });
    let j = null;
    try { j = JSON.parse(r.text); } catch (e) {}
    if (r.status >= 400) {
      const m = j?.error?.message || j?.error?.msg || (typeof j?.error === "string" ? j.error : "") || j?.message || String(r.text || "").slice(0, 200);
      if (r.status === 401 || r.status === 403) throw new AssistError("De sleutel werkt niet (" + r.status + "). " + m);
      if (r.status === 404) throw new AssistError("Niet gevonden (404). Klopt het model en het adres? " + m);
      if (r.status === 429) throw new AssistError("Te veel verzoeken of je tegoed is op (429). " + m);
      throw new AssistError("Fout " + r.status + " van de AI. " + m);
    }
    if (!j) throw new AssistError("De AI gaf een onleesbaar antwoord.");
    return j;
  }

  /* ---------- Gereedschappen ---------- */

  const MAX_TEXT = 1200, MAX_ITEMS = 60;
  function compact(value, depth = 0) {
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
      if (/image|avatar|photo|cover|url$/i.test(k)) continue;
      const c = compact(v, depth + 1);
      if (c !== undefined && !(Array.isArray(c) && !c.length)) out[k] = c;
    }
    return out;
  }

  const has = v => v !== null && v !== undefined && v !== "";
  function phase(c) {
    if (has(c.endChallengeDate)) return ["Afgerond", 100];
    if (has(c.startEvaluationDate)) return ["Evaluatie", c.evaluationProgress || 0];
    if (has(c.startExecutionDate)) return ["Uitvoering", c.executionProgress || 0];
    return ["Voorbereiding", c.preparationProgress || 0];
  }
  const SKILL_LABELS = {
    "Planning/Prioritering": "Plannen", "Organisatie": "Organiseren", "Timemanagement": "Tijd goed besteden",
    "(Werk)geheugen": "Iets onthouden en terugvinden", "Metacognitie": "Nadenken over hoe je leert en werkt",
    "Reactie-inhibitie": "Even wachten met reageren", "Emotieregulatie": "Omgaan met emoties",
    "Volgehouden aandacht": "Aandacht erbij houden", "Doelgericht gedrag": "Werken met een doel",
    "Taakinitiatie": "Jezelf in beweging brengen", "Flexibiliteit": "Aanpassen aan veranderingen"
  };
  const SUBJECTS = ["dutch-language", "arithmetic-math", "digital-literacy", "citizenship"];
  const schema = (properties = {}, required = []) => ({ type: "object", properties, ...(required.length ? { required } : {}) });

  /**
   * @param ctx { uid, user, route(path), json(path), postJson(path, body) } van app.js
   */
  function tools(ctx) {
    const challenges = async () => (await ctx.route(`/challenges/${ctx.uid}`)).challenges || [];
    const brief = c => {
      const [label, progress] = phase(c);
      return { challengeId: c.challengeId, title: c.title, phase: label, progress: Math.round(progress), learningQuestion: c.learningQuestion, startedOn: c.startPreparationDate, presentationDate: c.presentationDate, endDate: c.endChallengeDate };
    };
    return [
      {
        name: "get_profile", description: "Het account van de ingelogde leerling: naam, rol, niveau en leerjaar.", parameters: schema(),
        run: async () => ({ userId: ctx.user?.userId, name: ctx.user?.name, role: ctx.user?.role, educationLevel: ctx.user?.educationLevel, educationYear: ctx.user?.educationYear })
      },
      {
        name: "list_challenges", description: "Alle challenges (projecten) van de leerling met fase, voortgang en leervraag.",
        parameters: schema({ status: { type: "string", enum: ["active", "completed", "all"], description: "Standaard active" } }),
        run: async ({ status = "active" }) => {
          const list = await challenges();
          const done = c => has(c.endChallengeDate);
          return (status === "all" ? list : list.filter(c => status === "completed" ? done(c) : !done(c))).map(brief);
        }
      },
      {
        name: "get_challenge", description: "Alle details van één challenge: pitch, leervraag, deelvragen, perspectieven, stappen en datums.",
        parameters: schema({ challengeId: { type: "number" } }, ["challengeId"]),
        run: async ({ challengeId }) => {
          const c = (await challenges()).find(x => Number(x.challengeId) === Number(challengeId));
          if (!c) throw new Error("Geen challenge met id " + challengeId);
          return { ...c, phase: phase(c)[0] };
        }
      },
      {
        name: "list_checkins", description: "De recente check-ins: per dag de geplande blokken, taken, minuten en status.",
        parameters: schema({ days: { type: "number", description: "Hoeveel van de laatste check-ins, standaard 10" } }),
        run: async ({ days = 10 }) => {
          const d = await ctx.route(`/checkin/${ctx.uid}`);
          return { workBlocksPerDay: d.workBlocksPerDay, checkIns: (d.checkIns || []).slice(0, Math.max(1, Math.min(60, days))) };
        }
      },
      {
        name: "get_skills", description: "De skills (executieve functies): ranglijst van de laatste meting, trend en de gekozen skills met status.", parameters: schema(),
        run: async () => {
          const d = await ctx.route(`/skill/${ctx.uid}`);
          const avail = d.availableInterventions || [];
          return {
            ranking: (d.assessmentRanking || []).map(r => ({ ...r, label: SKILL_LABELS[r.skillKey] })),
            trend: d.assessmentTrend,
            chosen: (d.studentInterventions || []).map(x => ({ id: x.id, skill: SKILL_LABELS[x.skillKey] || x.skillKey, label: x.customLabel || avail.find(a => a.id === x.interventionId)?.label, status: x.status, durationWeeks: x.durationWeeks, startDate: x.startDate }))
          };
        }
      },
      {
        name: "get_rubrics", description: "Rubrics. Zonder challengeId: de challenges met een rubric en het overzicht. Met challengeId: per fase per rij de score van leerling en coach (0 tot 100, hoger is beter) en de vier niveaus.",
        parameters: schema({ challengeId: { type: "number" } }),
        run: async ({ challengeId }) => {
          if (!challengeId) {
            const d = await ctx.route(`/rubric-progress/${ctx.uid}`);
            return { challenges: (d.challenges || []).map(c => ({ challengeId: c.challengeId, title: c.title })), phases: d.phases };
          }
          const names = ["Voorbereiding", "Uitvoering", "Evaluatie"];
          const lists = await Promise.all([1, 2, 3].map(n => ctx.json(`/api/rubrics?phase=${n}&challengeId=${challengeId}&userId=${ctx.uid}`).catch(() => [])));
          return lists.map((rubrics, i) => ({ phase: names[i], rubrics: (rubrics || []).map(r => ({ title: r.title, rows: (r.rows || []).map(x => ({ title: x.title, studentScore: x.student_score, coachScore: x.coach_score, level4: x.score_4, level3: x.score_3, level2: x.score_2, level1: x.score_1 })) })) })).filter(p => p.rubrics.length);
        }
      },
      {
        name: "get_reflections", description: "Reflecties: de vragen per fase en de lijst met reflecties. Met entryId ook de antwoorden van die reflectie.",
        parameters: schema({ entryId: { type: "number" } }),
        run: async ({ entryId }) => {
          const d = await ctx.route(`/reflection/${ctx.uid}${entryId ? "?entry=" + entryId : ""}`);
          return { intro: d.intro, phases: d.phases, entries: d.entries, selectedEntry: d.selectedEntry };
        }
      },
      {
        name: "list_notes", description: "De ideeën van de leerling (plakbriefjes).", parameters: schema(),
        run: async () => ((await ctx.route(`/notion/${ctx.uid}`)).notes || []).map(n => ({ content: n.content, color: n.color }))
      },
      {
        name: "get_growth", description: "Groei in beeld: kernwaarden, verdeling over werelden, aanwezigheid bij sessies en notities van de coach.", parameters: schema(),
        run: async () => {
          const d = await ctx.route(`/growth/${ctx.uid}`);
          return { coreValues: d.coreValueScores, worldDistribution: d.worldDistribution, challengeCount: d.challengeCount, sessionAttendance: d.sessionAttendance, coachNotes: d.coachNotes };
        }
      },
      {
        name: "list_sessions", description: "Inspiratiesessies: datum, tijd, beschrijving, plekken en of de leerling is ingeschreven.", parameters: schema(),
        run: async () => (await ctx.route(`/sessions/${ctx.uid}`)).sessions || []
      },
      {
        name: "check_answer", description: "Laat de nakijk AI van MyLearnQ een antwoord beoordelen, op elk onderwerp. Geeft goed of fout met een hint, nooit het goede antwoord. Gebruik dit als de leerling geoverhoord wil worden. Er wordt niets opgeslagen.",
        parameters: schema({
          question: { type: "string" }, correctAnswer: { type: "string", description: "Het goede antwoord, of wat erin moet staan" },
          studentAnswer: { type: "string" }, subject: { type: "string", enum: SUBJECTS, description: "Standaard dutch-language" }
        }, ["question", "correctAnswer", "studentAnswer"]),
        run: async ({ subject = "dutch-language", question, correctAnswer, studentAnswer }) => {
          if (!SUBJECTS.includes(subject)) subject = "dutch-language";
          const j = await ctx.postJson(`/api/${subject}/check-answer`, { question, correctAnswer, studentAnswer, hint: null, context: null, textFragment: null });
          return { isCorrect: !!j.isCorrect, feedback: j.feedback, formGuidance: j.formGuidance };
        }
      }
    ];
  }

  // Namen die we tijdens het werken laten zien
  const TOOL_LABELS = {
    get_profile: "je profiel", list_challenges: "je challenges", get_challenge: "een challenge", list_checkins: "je check-ins",
    get_skills: "je skills", get_rubrics: "je rubrics", get_reflections: "je reflecties", list_notes: "je ideeën",
    get_growth: "je groei", list_sessions: "de inspiratiesessies", check_answer: "de nakijk AI van MyLearnQ"
  };

  async function runTool(list, name, args) {
    const t = list.find(x => x.name === name);
    if (!t) return { ok: false, text: "Onbekend gereedschap: " + name };
    try {
      return { ok: true, text: JSON.stringify(compact(await t.run(args || {})) ?? null) };
    } catch (e) {
      return { ok: false, text: "Fout: " + (e?.message || String(e)) };
    }
  }

  /* ---------- De agent ---------- */

  function systemPrompt(ctx) {
    const u = ctx.user || {};
    const d = new Date();
    return `Je bent de AI-assistent in MyLearnQ+, een extensie voor MyLearnQ. Je praat met ${u.name ? `de leerling ${String(u.name).split(",").reverse().join(" ").trim()}` : "een leerling"}${u.educationLevel ? ` (${u.educationLevel}${u.educationYear ? ", jaar " + u.educationYear : ""})` : ""}.
Vandaag is ${d.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.

Over MyLearnQ: een challenge is een project met drie fases (voorbereiding, uitvoering, evaluatie). Bij een check-in plant de leerling zijn werkblokken van de dag. Skills zijn executieve functies, zoals plannen en organiseren. Rubrics laten per challenge zien op welk niveau de leerling werkt.

Regels:
- Haal gegevens op met de gereedschappen in plaats van te gokken. Verzin nooit gegevens.
- Je kunt alleen lezen. Wil de leerling iets veranderen, leg dan uit waar dat in de app kan.
- Help met leren en plannen, maar maak geen opdrachten of reflecties voor de leerling. Stel liever vragen die helpen nadenken.
- Antwoord in het Nederlands, kort en duidelijk, op het niveau van een middelbare scholier. Gebruik gerust korte lijstjes.`;
  }

  const MAX_STEPS = 8;

  /**
   * Beantwoordt de laatste vraag in history.
   * @param history [{ role: "user"|"assistant", text }]
   * @param onStep (label) wordt aangeroepen als de agent een gereedschap gebruikt
   * @returns {{ text: string, used: string[] }}
   */
  async function ask({ cfg, history, ctx, onStep = () => {} }) {
    const list = tools(ctx);
    const used = [];
    const system = systemPrompt(ctx);
    const turns = history.filter(m => m.text).slice(-20).map(m => ({ role: m.role, content: m.text }));
    const step = name => { used.push(name); onStep(TOOL_LABELS[name] || name); };

    if (cfg.provider.kind === "anthropic") {
      const headers = { "content-type": "application/json", "x-api-key": cfg.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" };
      const defs = list.map(t => ({ name: t.name, description: t.description, input_schema: t.parameters }));
      const messages = [...turns];
      for (let i = 0; i < MAX_STEPS; i++) {
        const res = await post(cfg.base + "/v1/messages", headers, { model: cfg.model, max_tokens: 2048, system, tools: defs, messages });
        const content = res.content || [];
        const text = content.filter(b => b.type === "text").map(b => b.text).join("\n").trim();
        const calls = content.filter(b => b.type === "tool_use");
        if (!calls.length) return { text: text || "(geen antwoord)", used };
        messages.push({ role: "assistant", content });
        const results = [];
        for (const c of calls) {
          step(c.name);
          const r = await runTool(list, c.name, c.input);
          results.push({ type: "tool_result", tool_use_id: c.id, content: r.text, ...(r.ok ? {} : { is_error: true }) });
        }
        messages.push({ role: "user", content: results });
      }
    } else {
      const headers = { "content-type": "application/json", ...(cfg.key ? { authorization: "Bearer " + cfg.key } : {}) };
      const defs = list.map(t => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } }));
      const messages = [{ role: "system", content: system }, ...turns];
      for (let i = 0; i < MAX_STEPS; i++) {
        const res = await post(cfg.base + "/chat/completions", headers, { model: cfg.model, messages, tools: defs });
        const msg = res.choices?.[0]?.message;
        if (!msg) throw new AssistError("De AI gaf een leeg antwoord.");
        const calls = msg.tool_calls || [];
        if (!calls.length) return { text: String(msg.content || "").trim() || "(geen antwoord)", used };
        messages.push({ role: "assistant", content: msg.content ?? null, tool_calls: calls });
        for (const c of calls) {
          step(c.function?.name);
          let args = {};
          try { args = JSON.parse(c.function?.arguments || "{}") || {}; } catch (e) {}
          const r = await runTool(list, c.function?.name, args);
          messages.push({ role: "tool", tool_call_id: c.id, content: r.text });
        }
      }
    }
    throw new AssistError("De AI had te veel stappen nodig. Stel je vraag wat specifieker.");
  }

  /** Vraagt de achtergrond om een pagina te openen waar je toegang tot dit adres geeft. */
  function grant(origin) {
    chrome.runtime.sendMessage({ type: "lq-ai-grant", origin }).catch(() => {});
  }

  return { PROVIDERS, provider, config, missing, ask, grant, tools, TOOL_LABELS, AssistError };
})();

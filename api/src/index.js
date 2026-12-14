// mylearnq-api: een kleine, afhankelijkheidsvrije client voor MyLearnQ.
//
// MyLearnQ is gebouwd met SvelteKit. Elke pagina heeft een "__data.json"
// endpoint met precies de gegevens die de pagina toont, gecodeerd in het
// "devalue" formaat. Deze client haalt die endpoints op met jouw sessie,
// decodeert ze en geeft nette objecten terug.
//
// Alleen lezen: deze client verandert niets in MyLearnQ.

const DEFAULT_BASE = "https://app.mylearnq.com";

// Velden uit de rootlayout die geheimen of interne configuratie bevatten
const STRIPPED = ["session", "supabaseEnv", "user"];

export class MyLearnQError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "MyLearnQError";
    this.status = status;
  }
}

/** Gegooid als je niet (meer) bent ingelogd. */
export class MyLearnQAuthError extends MyLearnQError {
  constructor(location) {
    super("Niet ingelogd of sessie verlopen" + (location ? ` (doorgestuurd naar ${location})` : ""), 401);
    this.name = "MyLearnQAuthError";
    this.location = location;
  }
}

/**
 * Decodeert een "devalue" array (het formaat van SvelteKit) naar gewone waarden.
 * Ondersteunt objecten, arrays, Date, Set, Map, BigInt, RegExp, URL en speciale getallen.
 */
export function decodeDevalue(arr) {
  if (!Array.isArray(arr)) return arr;
  const memo = new Map();
  const hydrate = i => {
    if (i === -1) return undefined;
    if (i === -2) return undefined; // gat in een sparse array
    if (i === -3) return NaN;
    if (i === -4) return Infinity;
    if (i === -5) return -Infinity;
    if (i === -6) return -0;
    if (memo.has(i)) return memo.get(i);
    const v = arr[i];
    if (v === null || typeof v !== "object") { memo.set(i, v); return v; }
    if (Array.isArray(v)) {
      if (typeof v[0] === "string") {
        const [type, a, b] = v;
        let out;
        switch (type) {
          case "Date": out = new Date(a); break;
          case "Set": out = new Set(); memo.set(i, out); v.slice(1).forEach(x => out.add(hydrate(x))); return out;
          case "Map": out = new Map(); memo.set(i, out); for (let k = 1; k < v.length; k += 2) out.set(hydrate(v[k]), hydrate(v[k + 1])); return out;
          case "BigInt": out = BigInt(a); break;
          case "RegExp": out = new RegExp(a, b); break;
          case "URL": out = new URL(a); break;
          case "null": out = Object.create(null); memo.set(i, out); for (let k = 1; k < v.length; k += 2) out[v[k]] = hydrate(v[k + 1]); return out;
          default: out = v;
        }
        memo.set(i, out);
        return out;
      }
      const out = [];
      memo.set(i, out);
      for (const x of v) out.push(hydrate(x));
      return out;
    }
    const out = {};
    memo.set(i, out);
    for (const k of Object.keys(v)) out[k] = hydrate(v[k]);
    return out;
  };
  return hydrate(0);
}

/**
 * Bepaalt in welke fase een challenge zit.
 * @returns {{ key: "preparation"|"execution"|"evaluation"|"done", label: string, startedOn: string|null, progress: number }}
 */
export function challengePhase(c) {
  const has = v => v !== null && v !== undefined && v !== "";
  if (has(c.endChallengeDate)) return { key: "done", label: "Afgerond", startedOn: c.endChallengeDate, progress: 100 };
  if (has(c.startEvaluationDate)) return { key: "evaluation", label: "Evaluatie", startedOn: c.startEvaluationDate, progress: c.evaluationProgress || 0 };
  if (has(c.startExecutionDate)) return { key: "execution", label: "Uitvoering", startedOn: c.startExecutionDate, progress: c.executionProgress || 0 };
  return { key: "preparation", label: "Voorbereiding", startedOn: c.startPreparationDate || null, progress: c.preparationProgress || 0 };
}

/** De elf skills (executieve functies) zoals de site ze toont, met kleur en eenvoudige naam. */
export const SKILLS = [
  ["Planning/Prioritering", "#4E3B8E", "Plannen", "Heb ik overzicht en kan ik prioriteren?"],
  ["Organisatie", "#6F57AB", "Organiseren", "Organiseer ik mijn (school)werk goed?"],
  ["Timemanagement", "#3C84C5", "Tijd goed besteden", "Besteed ik mijn tijd goed?"],
  ["(Werk)geheugen", "#5AAFD7", "Iets onthouden en terugvinden", "Kan ik relevante informatie onthouden en terugvinden?"],
  ["Metacognitie", "#57BD4C", "Nadenken over hoe je leert en werkt", "Denk ik na over hoe ik iets leer of maak?"],
  ["Reactie-inhibitie", "#F4CF2B", "Even wachten met reageren", "Kan ik de behoefte om te reageren uitstellen?"],
  ["Emotieregulatie", "#F4A124", "Omgaan met emoties", "Zet ik mijn emoties constructief in?"],
  ["Volgehouden aandacht", "#F48320", "Aandacht erbij houden", "Kan ik mijn aandacht er goed bijhouden?"],
  ["Doelgericht gedrag", "#ED2839", "Werken met een doel", "Ga ik door tot ik mijn doel bereikt heb?"],
  ["Taakinitiatie", "#D7115C", "Jezelf in beweging brengen", "Begin ik zodra het kan en past aan mijn werk?"],
  ["Flexibiliteit", "#7C0030", "Aanpassen aan veranderingen", "Ga ik goed om met veranderende omstandigheden?"]
].map(([key, color, label, question]) => ({ key, color, label, question }));

const OPEN_STATUSES = ["pending_coach", "active", "completing"];

/**
 * Zet een rubricscore (0 tot 100, hoger is beter) om naar een niveau van 1 tot 4,
 * zoals de vier kolommen op de site. Geeft null als er nog geen score is.
 */
export function rubricLevel(score) {
  if (score === null || score === undefined) return null;
  return Math.min(4, Math.max(1, Math.ceil((Number(score) || 1) / 25)));
}

export class MyLearnQ {
  /**
   * @param {object} [options]
   * @param {string} [options.baseUrl] Standaard https://app.mylearnq.com
   * @param {string} [options.cookie] Cookie header van een ingelogde sessie (nodig buiten de browser)
   * @param {typeof fetch} [options.fetch] Eigen fetch implementatie
   * @param {Record<string,string>} [options.headers] Extra headers
   */
  constructor(options = {}) {
    this.baseUrl = (options.baseUrl || DEFAULT_BASE).replace(/\/+$/, "");
    this.cookie = options.cookie;
    this.headers = options.headers || {};
    this._fetch = options.fetch || globalThis.fetch.bind(globalThis);
    this._me = null;
  }

  /**
   * Haalt de gegevens van een willekeurige pagina op, bijvoorbeeld "/challenges/133".
   * Alle datanodes van de pagina worden samengevoegd; geheimen worden verwijderd.
   */
  async route(path) {
    const [p, query] = String(path).split("?");
    const url = this.baseUrl + "/" + p.replace(/^\/+|\/+$/g, "") + "/__data.json" + (query ? "?" + query : "");
    const headers = { accept: "application/json", ...this.headers };
    if (this.cookie) headers.cookie = this.cookie;
    const res = await this._fetch(url, { headers, credentials: "include", redirect: "manual" });
    if (res.type === "opaqueredirect" || res.status === 301 || res.status === 302 || res.status === 303 || res.status === 307) {
      throw new MyLearnQAuthError(res.headers?.get?.("location"));
    }
    if (res.status === 401 || res.status === 403) throw new MyLearnQAuthError();
    if (!res.ok) throw new MyLearnQError(`HTTP ${res.status} voor ${path}`, res.status);
    // De response kan uit meerdere regels bestaan (gestreamde data); de eerste regel is de pagina
    const text = await res.text();
    const json = JSON.parse(text.split("\n")[0]);
    if (json.type === "redirect") throw new MyLearnQAuthError(json.location);
    if (json.type === "error") throw new MyLearnQError(json.error?.message || "Serverfout", json.status || 500);
    const out = {};
    for (const node of json.nodes || []) {
      if (node && node.type === "data") Object.assign(out, decodeDevalue(node.data));
    }
    for (const k of STRIPPED) delete out[k];
    return out;
  }

  /** Haalt JSON op van de eigen API van de site, bijvoorbeeld "/api/rubrics?phase=1". */
  async json(path) {
    const headers = { accept: "application/json", ...this.headers };
    if (this.cookie) headers.cookie = this.cookie;
    const res = await this._fetch(this.baseUrl + "/" + String(path).replace(/^\/+/, ""), { headers, credentials: "include", redirect: "manual" });
    if (res.type === "opaqueredirect" || [301, 302, 303, 307, 401, 403].includes(res.status)) throw new MyLearnQAuthError(res.headers?.get?.("location"));
    if (!res.ok) throw new MyLearnQError(`HTTP ${res.status} voor ${path}`, res.status);
    return res.json();
  }

  /** Het ingelogde account. */
  async me() {
    if (this._me) return this._me;
    const d = await this.route("/student");
    if (!d.dbUser) throw new MyLearnQAuthError();
    this._me = d.dbUser;
    return this._me;
  }

  async _uid(userId) {
    return userId ?? (await this.me()).userId;
  }

  /** Check-ins, de planning per blok en de bijbehorende instellingen. */
  async checkIns(userId) {
    const d = await this.route(`/checkin/${await this._uid(userId)}`);
    return {
      checkIns: d.checkIns || [],
      challenges: d.challenges || [],
      questions: dedupeSettings(d.checkInSettings || []),
      plannedMinutesByChallenge: d.plannedMinutesByChallenge || {},
      workBlocksPerDay: d.workBlocksPerDay,
      worlds: d.worlds || [],
      metadata: d.metadata || {},
      raw: d
    };
  }

  /** Alle challenges, met de fase al uitgerekend. */
  async challenges(userId) {
    const d = await this.route(`/challenges/${await this._uid(userId)}`);
    const challenges = (d.challenges || []).map(c => ({ ...c, phase: challengePhase(c) }));
    return {
      challenges,
      active: challenges.filter(c => c.phase.key !== "done"),
      completed: challenges.filter(c => c.phase.key === "done"),
      openCount: d.openChallengesCount,
      maxOpen: d.maxOpenChallenges,
      collaborators: d.collaboratorUsers || [],
      worlds: d.worlds || [],
      raw: d
    };
  }

  /** Kernwaarden, verdeling over werelden en notities van de coach. */
  async growth(userId) {
    const d = await this.route(`/growth/${await this._uid(userId)}`);
    return {
      coreValues: d.coreValueScores || [],
      worldDistribution: d.worldDistribution || null,
      challengeCount: d.challengeCount ?? null,
      sessionAttendance: d.sessionAttendance || null,
      latestEntry: d.latestEntry ?? null,
      coachNotes: d.coachNotes || [],
      intro: d.intro || null,
      raw: d
    };
  }

  /** Ideeën: plakbriefjes met tekst, kleur en plek op het bord. */
  async notes(userId) {
    const d = await this.route(`/notion/${await this._uid(userId)}`);
    return { notes: d.notes || [], raw: d };
  }

  /**
   * Rubrics: de challenges waarvoor je een rubric kunt invullen en de rubrics per fase.
   * De scores per challenge haal je op met rubricScores().
   */
  async rubrics(userId) {
    const d = await this.route(`/rubric-progress/${await this._uid(userId)}`);
    return {
      challenges: (d.challenges || []).map(c => ({ challengeId: c.challengeId, title: c.title })),
      phases: (d.phases || []).map(p => ({ phaseId: p.phaseId, phaseName: p.phaseName, rubrics: (p.rubrics || []).map(r => ({ ...r, rows: (r.rows || []).map(normalRow) })) })),
      initialChallengeId: d.initialChallengeId ?? null,
      raw: d
    };
  }

  /** De rubricscores van één challenge, per fase. Scores lopen van 0 tot 100. */
  async rubricScores(challengeId, userId) {
    const uid = await this._uid(userId);
    const names = { 1: "Voorbereiding", 2: "Uitvoering", 3: "Evaluatie" };
    const lists = await Promise.all([1, 2, 3].map(n => this.json(`/api/rubrics?phase=${n}&challengeId=${challengeId}&userId=${uid}`)));
    return lists
      .map((rubrics, i) => ({ phaseId: i + 1, phaseName: names[i + 1], rubrics: (rubrics || []).map(r => ({ id: r.id, title: r.title, fieldKey: r.fieldKey ?? null, rows: (r.rows || []).map(normalRow) })) }))
      .filter(p => p.rubrics.length);
  }

  /** Skills: metingen, trend, je gekozen skills en de stellingen van de volgende meting. */
  async skills(userId) {
    const d = await this.route(`/skill/${await this._uid(userId)}`);
    const meta = key => SKILLS.find(s => s.key === key) || { key, color: null, label: key, question: null };
    const available = d.availableInterventions || [];
    const interventions = (d.studentInterventions || []).map(x => ({
      ...x,
      skill: meta(x.skillKey),
      label: x.customLabel || available.find(a => a.id === x.interventionId)?.label || null
    }));
    return {
      ranking: (d.assessmentRanking || []).map(r => ({ ...r, skill: meta(r.skillKey) })),
      trend: d.assessmentTrend || {},
      nextRound: d.assessmentRound || [],
      roundCount: { total: d.assessmentRoundCount ?? 0, student: d.assessmentStudentRoundCount ?? 0, coach: d.assessmentCoachRoundCount ?? 0 },
      interventions,
      open: interventions.filter(x => OPEN_STATUSES.includes(x.status)),
      finished: interventions.filter(x => !OPEN_STATUSES.includes(x.status)),
      availableInterventions: available,
      raw: d
    };
  }

  /**
   * Reflecties ("Mijn jaar in beeld"): de vragen per fase en je eerdere reflecties.
   * Met entryId krijg je ook de antwoorden van die reflectie in selectedEntry.
   */
  async reflections(userId, entryId) {
    const uid = await this._uid(userId);
    const d = await this.route(`/reflection/${uid}${entryId ? "?entry=" + entryId : ""}`);
    return {
      visible: d.reflectionVisible !== false,
      intro: d.intro || null,
      phases: d.phases || [],
      entries: d.entries || [],
      selectedEntry: d.selectedEntry || null,
      raw: d
    };
  }

  /** Inspiratiesessies en of je ingeschreven bent. */
  async sessions(userId) {
    const d = await this.route(`/sessions/${await this._uid(userId)}`);
    return { sessions: d.sessions || [], reflectionQuestions: d.reflectionQuestions || [], raw: d };
  }

  /**
   * Laat de nakijk AI van MyLearnQ een antwoord beoordelen. Er wordt niets opgeslagen.
   * Werkt op elk onderwerp, maar geeft alleen hints en nooit het goede antwoord.
   * @param {object} a
   * @param {"dutch-language"|"arithmetic-math"|"digital-literacy"|"citizenship"} [a.subject]
   * @returns {Promise<{ isCorrect: boolean, feedback: string|null, formGuidance: string|null }>}
   */
  async checkAnswer({ subject = "dutch-language", question, correctAnswer, studentAnswer, hint = null, context = null }) {
    if (!CHECK_SUBJECTS.includes(subject)) throw new MyLearnQError("Onbekend vak: " + subject, 400);
    const headers = { accept: "application/json", "content-type": "application/json", ...this.headers };
    if (this.cookie) headers.cookie = this.cookie;
    const res = await this._fetch(`${this.baseUrl}/api/${subject}/check-answer`, {
      method: "POST", headers, credentials: "include", redirect: "manual",
      body: JSON.stringify({ question, correctAnswer, studentAnswer, hint, context, textFragment: null })
    });
    if (res.type === "opaqueredirect" || [301, 302, 303, 307, 401, 403].includes(res.status)) throw new MyLearnQAuthError(res.headers?.get?.("location"));
    if (!res.ok) throw new MyLearnQError(`HTTP ${res.status} bij nakijken`, res.status);
    const j = await res.json();
    return { isCorrect: !!j.isCorrect, feedback: j.feedback || null, formGuidance: j.formGuidance || null };
  }
}

/** De vakken waarvoor MyLearnQ een nakijk AI heeft. */
export const CHECK_SUBJECTS = ["dutch-language", "arithmetic-math", "digital-literacy", "citizenship"];

// De pagina en de API gebruiken andere veldnamen voor dezelfde rij
function normalRow(r) {
  // Alleen de API per challenge geeft scores; de overzichtspagina geeft latest en het hoogste resultaat
  const studentScore = r.student_score ?? null;
  const coachScore = r.coach_score ?? null;
  return {
    rowId: r.row_id ?? r.rowId,
    title: r.title,
    subtitle: r.subtitle || "",
    levels: { 4: r.score_4 ?? r.score4, 3: r.score_3 ?? r.score3, 2: r.score_2 ?? r.score2, 1: r.score_1 ?? r.score1 },
    studentScore,
    coachScore,
    studentLevel: rubricLevel(studentScore),
    coachLevel: rubricLevel(coachScore),
    latest: r.latest ?? null,
    highestStudent: r.highestStudent ?? null,
    highestCoach: r.highestCoach ?? null
  };
}

function dedupeSettings(list) {
  const seen = new Map();
  for (const s of list) if (!seen.has(s.fieldKey)) seen.set(s.fieldKey, { key: s.fieldKey, label: s.customLabel || s.fieldName, required: !!s.isRequired, order: s.fieldOrder });
  return [...seen.values()].sort((a, b) => a.order - b.order);
}

export default MyLearnQ;

// Verzonnen demogegevens voor de storescreenshots. Draait de echte app.js,
// maar met een nagebootste chrome API, fetch en chat. Geen echte personen.
(() => {
  // Vaste datum (een woensdag) zodat de screenshots er altijd hetzelfde uitzien
  const RealDate = Date;
  const FIXED = new RealDate(2026, 9, 28, 10, 30).getTime();
  window.Date = class extends RealDate {
    constructor(...a) { super(...(a.length ? a : [FIXED])); }
    static now() { return FIXED; }
  };

  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
  const monday = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; })();
  const wk = n => iso(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + n));
  const params = new URLSearchParams(location.search);

  // devalue encoder: elke waarde wordt een index in een platte array
  function enc(value) {
    const arr = [];
    const put = v => {
      if (v === undefined) return -1;
      const i = arr.length;
      arr.push(null);
      if (v === null || typeof v !== "object") { arr[i] = v; return i; }
      if (Array.isArray(v)) { arr[i] = v.map(put); return i; }
      const o = {};
      for (const k in v) o[k] = put(v[k]);
      arr[i] = o;
      return i;
    };
    put(value);
    return arr;
  }

  const user = { userId: 1, name: "Jansen, Noor", email: "noor@example.com", role: "student", avatarUrl: null };
  const worlds = [
    { id: 1, shortName: "Wetenschappelijk", name: "Wetenschappelijke wereld", perspectives: [{ id: 11, title: "Natuurvenster", color: "#22c55e" }, { id: 12, title: "Techniekvenster", color: "#64748b" }] },
    { id: 2, shortName: "Maatschappelijk", name: "Maatschappelijke wereld", perspectives: [{ id: 21, title: "Tijdvenster", color: "#d97706" }] },
    { id: 3, shortName: "Kunstzinnig", name: "Kunstzinnige wereld", perspectives: [{ id: 31, title: "Cultuurvenster", color: "#8b5cf6" }] },
    { id: 4, shortName: "Sociaal-ethisch", name: "Sociaal-ethische wereld", perspectives: [{ id: 41, title: "Gezondheidsvenster", color: "#14b8a6" }] },
    { id: 5, shortName: "Spiritueel", name: "Spirituele wereld", perspectives: [{ id: 51, title: "Betekenisvenster", color: "#9333ea" }] }
  ];
  const ch = (id, title, lq, start, exec, evalD, end, prog, w, collab, pres) => ({
    challengeId: id, ownerId: 1, title, learningQuestion: lq, pitch: "", collaborators: collab || [],
    creationDate: start + "T08:00:00Z", editDate: start + "T08:00:00Z",
    startPreparationDate: start, preparationProgress: exec ? 100 : prog,
    startExecutionDate: exec || "", executionProgress: evalD ? 100 : exec ? prog : 0,
    startEvaluationDate: evalD || "", evaluationProgress: evalD ? prog : 0,
    endChallengeDate: end || "", schoolYear: "2026-2027", timeBudgetHours: null,
    perspectives: [], subQuestions: [], worlds: w, scheduledPresentationDate: pres || ""
  });
  const challenges = [
    ch(1, "Een moestuin op het schoolplein", "Hoe ontwerp ik een moestuin die het hele jaar oogst geeft?", iso(day(-40)), iso(day(-25)), "", "", 62, [1, 4], [2], iso(day(12))),
    ch(2, "Podcast over lokale geschiedenis", "Wat vertellen oudere buurtbewoners over hoe de wijk veranderd is?", iso(day(-30)), iso(day(-14)), iso(day(-3)), "", 35, [2, 3], [3, 4], iso(day(5))),
    ch(3, "Leren programmeren in Python", "Kan ik in zes weken een eigen spel bouwen?", iso(day(-18)), "", "", "", 70, [1]),
    ch(4, "Spaans op A2 niveau", "Hoe leer ik genoeg Spaans voor een gesprek op vakantie?", iso(day(-9)), "", "", "", 25, [3]),
    ch(5, "Fotografietentoonstelling", "Hoe vertel ik een verhaal met tien foto's?", iso(day(-70)), iso(day(-55)), iso(day(-40)), iso(day(-32)), 100, [3])
  ];
  const item = (b, d, m, c) => ({ itemId: b, checkInId: 1, challengeId: c, description: d, estimatedDuration: m, blockNumber: b });
  const checkIns = [
    { date: wk(0), status: "published", yesterdayReflection: "Interviewvragen afgemaakt en een afspraak gemaakt met mevrouw De Vries.", learningsOrResults: "Open vragen leveren veel betere verhalen op.", helpOrObstacles: "Ik heb een goede microfoon nodig.", successCriteria: "Als het eerste interview is opgenomen.", items: [item(1, "Interview opnemen", 90, 2), item(2, "Plantschema maken", 60, 1), item(3, "Python: lussen oefenen", 45, 3)] },
    { date: wk(1), status: "published", yesterdayReflection: "Interview opgenomen.", learningsOrResults: "Montage kost meer tijd dan ik dacht.", helpOrObstacles: "Niks", successCriteria: "Ruwe montage klaar.", items: [item(1, "Podcast monteren", 90, 2), item(2, "Grond testen met de klas", 60, 1)] },
    { date: wk(2), status: "published", yesterdayReflection: "Ruwe montage klaar.", learningsOrResults: "", helpOrObstacles: "", successCriteria: "Spel heeft een werkend menu.", items: [item(1, "Spelmenu bouwen", 90, 3), item(2, "Spaanse woordjes", 30, 4)] },
    { date: wk(3), status: "draft", yesterdayReflection: "", learningsOrResults: "", helpOrObstacles: "", successCriteria: "", items: [item(1, "Presentatie voorbereiden", 60, 2)] },
    ...[-7, -10, -11, -12, -13].map(n => ({ date: wk(n), status: "published", yesterdayReflection: "Verder gewerkt aan mijn challenges.", learningsOrResults: "", helpOrObstacles: "", successCriteria: "", items: [item(1, "Werken aan challenge", 90, 1)] }))
  ].filter(c => c.date <= iso(new Date()));
  const checkInSettings = [
    ["yesterday_reflection", "Wat heb je de laatste schooldag gedaan?"],
    ["learnings_or_results", "Wat heb je geleerd of welk resultaat heb je behaald?"],
    ["today_items", "Wat ga je vandaag doen?"],
    ["help_or_obstacles", "Heb je hulp nodig of verwacht je obstakels?"],
    ["success_criteria", "Wanneer is je dag geslaagd?"]
  ].map(([fieldKey, fieldName], i) => ({ fieldKey, fieldName, fieldOrder: i + 1, isRequired: true }));
  const people = [{ userId: 1, name: user.name }, { userId: 2, name: "Bakker, Daan" }, { userId: 3, name: "Visser, Lotte" }, { userId: 4, name: "Smit, Yara" }];

  // Skills, rubrics en reflectie, in het formaat van de site
  const SK = ["Timemanagement", "Doelgericht gedrag", "Volgehouden aandacht", "Organisatie", "Emotieregulatie", "Planning/Prioritering", "Taakinitiatie", "Metacognitie", "Reactie-inhibitie", "(Werk)geheugen", "Flexibiliteit"];
  const vis = [2, 1.5, 2.5, 3, 3, 3.5, 3.5, 4, 4, 4.5, 5];
  const skillData = {
    selectedUser: user, isCoachOrAdmin: false, studentSkillSummary: [], preferredGroupId: null,
    availableInterventions: [
      { id: 1, skillKey: "Timemanagement", label: "Ik zet een timer van 25 minuten en werk tot hij afgaat" },
      { id: 2, skillKey: "Timemanagement", label: "Ik schrijf aan het eind van de dag op waar mijn tijd aan op ging" },
      { id: 3, skillKey: "Doelgericht gedrag", label: "Ik schrijf mijn doel op en hang het zichtbaar op mijn werkplek" },
      { id: 4, skillKey: "Planning/Prioritering", label: "Ik maak elke maandag een weekplanning met mijn drie belangrijkste taken" }
    ],
    studentInterventions: [{ id: 7, skillKey: "Volgehouden aandacht", interventionId: null, customLabel: "Telefoon in mijn tas tijdens het eerste blok", status: "active", durationWeeks: 3, startDate: iso(day(-8)), endDate: iso(day(13)), coachNote: "" }],
    assessmentRound: SK.map((k, i) => ({ statementId: i + 1, skillKey: k, statement: ["Ik begin op tijd aan mijn werk", "Ik werk door tot mijn doel bereikt is", "Ik raak snel afgeleid", "Mijn spullen liggen op orde", "Ik blijf rustig als iets tegenzit", "Ik weet wat het belangrijkst is", "Ik stel dingen uit", "Ik denk na over hoe ik iets aanpak", "Ik reageer voordat ik nadenk", "Ik vergeet wat ik moest doen", "Ik raak van slag als dingen anders lopen"][i], isReverse: [2, 6, 8, 9, 10].includes(i) })),
    assessmentRanking: SK.map((k, i) => ({ skillKey: k, rank: i + 1, visibility: vis[i], priority: 5 - vis[i], studentVisibility: vis[i], coachVisibility: i < 4 ? vis[i] + 0.5 : null, blindSpot: null, isAcademic: true, responseCount: 2 })),
    assessmentTrend: Object.fromEntries(SK.map((k, i) => [k, [{ date: iso(day(-60)), visibility: Math.max(1, vis[i] - 1) }, { date: iso(day(-5)), visibility: vis[i] }]])),
    assessmentPerFunction: 1, currentRespondentRole: "student", assessmentRoundCount: 2, assessmentStudentRoundCount: 2, assessmentCoachRoundCount: 1
  };
  const reflPhases = [
    ["onderzoeken", "Onderzoeken", "Welk moment vertelt het meeste over jouw jaar?", [[1, "Waar ben jij de afgelopen periode het meest in gegroeid?", "Kies bijvoorbeeld een challenge of inspiratiesessie."], [2, "Waarom kies je juist dit moment?", null]]],
    ["ontdekken", "Ontdekken", "Wat heb je over jezelf geleerd?", [[3, "Wat gebeurde er tijdens dit moment?", null], [4, "Waar ben je trots op?", null]]],
    ["dromen", "Dromen", "Hoe kijk je vooruit?", [[5, "Waar wil je volgend jaar verder in groeien?", null]]],
    ["doen", "Doen", "Jouw volgende actie", [[6, "Welke eerste stap ga je zetten?", null]]]
  ].map(([phase, label, description, qs]) => ({ phase, label, description, questions: qs.map(([questionId, questionText, questionDescription], i) => ({ questionId, questionKey: phase + "_" + i, questionText, questionDescription, sortOrder: i, isActive: true, schoolId: 1 })) }));
  const reflEntries = [{ entryId: 1, createdAt: iso(day(-20)) + "T09:00:00Z", updatedAt: iso(day(-20)) + "T09:00:00Z", answerCount: 4,
    answers: [[1, "Samenwerken in de podcast challenge."], [3, "We moesten een interview helemaal opnieuw doen."], [4, "Dat we het toch op tijd af hadden."], [5, "Beter plannen."]].map(([questionId, answerText]) => ({ questionId, answerText })) }];
  const reflData = { studentId: 1, studentName: user.name, isCoachOrAdmin: false, phases: reflPhases, intro: { title: "Mijn jaar in beeld", description: "Wat waren mijn leermomenten van het afgelopen jaar en wat zeggen die over mijn groei?", startDate: "", endDate: "" }, get entries() { return reflEntries.map(({ answers, ...e }) => e); }, selectedEntry: null, mode: "list" };
  const rubricRows = (id, titles) => titles.map((t, i) => ({ row_id: id * 10 + i, title: t, subtitle: "", score_4: "Dit gaat helemaal vanzelf en ik help anderen.", score_3: "Dit lukt me meestal goed.", score_2: "Dit lukt soms, met hulp.", score_1: "Hier moet ik nog mee beginnen.", student_score: i === 0 ? 70 : null, coach_score: i === 0 ? 55 : null }));
  const rubricsByPhase = {
    1: [{ id: 1, title: "Onderwerp", fieldKey: "subject", rows: rubricRows(1, ["Nieuwsgierigheid en motivatie", "Uitdaging en eigenaarschap"]) }, { id: 2, title: "Pitch", fieldKey: "pitch", rows: rubricRows(2, ["Helder verhaal"]) }],
    2: [{ id: 8, title: "Stappenplan", fieldKey: null, rows: rubricRows(8, ["Plannen en bijsturen"]) }],
    3: [{ id: 13, title: "Presentatie voorbereiden", fieldKey: null, rows: rubricRows(13, ["Opbouw"]) }]
  };
  const KD = {
    "dutch-language": ["Lezen, luisteren en kijken", "Schrijven", "Luisteren, spreken en gesprekken"],
    "arithmetic-math": ["Rekentheorieen", "Rekenafspraken", "Streefvaardigheden", "Vergelijkingen"],
    "digital-literacy": ["Digitale systemen en netwerken", "Informatie en media", "Data", "Artificiële intelligentie", "Ontwerpen en creëren", "Programmeren"],
    "citizenship": ["Basiswaarden en rechtsstaat", "Diversiteit en samenleven", "Dialoog, conflict en oordeelsvorming"]
  };
  function kdHtml(path) {
    const m = path.match(/core-objectives\/([a-z-]+)\/(?:(part-\d+)\/)?1$/);
    if (!m) return null;
    const [, slug, part] = m;
    if (!part) return `<main>${(KD[slug] || []).map((t, i) => `<a href="/courses/core-objectives/${slug}/part-${i + 1}/1"><img src="/leergebied/x.webp"><div><p>Deel ${i + 1}</p> <h2>${t}</h2> <p>${3 + i} kaarten · kerndoel ${i + 2}A</p></div></a>`).join("")}</main>`;
    if (part !== "part-1") return "<main><p>Dit onderdeel is nog in ontwikkeling</p></main>";
    return `<main>${["Hoofdgedachte en deelonderwerpen", "Tekststructuur en signaalwoorden", "Tekstsoorten"].map((t, i) => `<a href="/courses/core-objectives/${slug}/part-1/1-${i + 1}/1"><div>1.${i + 1}</div> <div><div><h2>${t}</h2> <span>Level 1</span></div> <p>Ik kan ${t.toLowerCase()} herkennen en in eigen woorden uitleggen.</p></div></a>`).join("")}</main>`;
  }
  let noteId = 10;
  const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "Content-Type": "application/json" } });

  const routes = {
    "/student": { dbUser: user, reflectionVisible: true },
    "/checkin/1": { checkIns, challenges, checkInSettings, challengeOwners: people, plannedMinutesByChallenge: { 1: 360, 2: 480, 3: 270, 4: 90 }, worlds, registeredSessions: [{ sessionId: 1, title: "Politieke partijen", sessionDate: wk(2), sessionTime: "11:00:00" }] },
    "/challenges/1": { challenges, openChallengesCount: 4, maxOpenChallenges: 5, collaboratorUsers: people, worlds },
    "/growth/1": {
      intro: { title: "Mijn jaar in beeld", description: "Wat waren mijn leermomenten van het afgelopen jaar en wat zeggen die over mijn groei?" },
      challengeCount: 5, latestEntry: null, coachNotes: [],
      coreValueScores: [
        { title: "Autonomie", subtitle: "Leerlingen maken eigen keuzes.", studentScore: 4.1, skillKeys: ["Planning/Prioritering", "Taakinitiatie"] },
        { title: "Verbondenheid", subtitle: "Leren samen, zorg voor elkaar.", studentScore: 3.8, skillKeys: ["Emotieregulatie"] },
        { title: "Competentie", subtitle: "Zinvol en haalbaar leren.", studentScore: 3.2, skillKeys: ["Organisatie", "Timemanagement"] },
        { title: "Bewustwording", subtitle: "Ik begrijp mezelf en mijn omgeving.", studentScore: 3.5, skillKeys: ["Metacognitie"] },
        { title: "Toekomst", subtitle: "Leren in en voor de samenleving.", studentScore: 4.4, skillKeys: ["Flexibiliteit"] }
      ],
      worldDistribution: {
        total: 9,
        worlds: [[1, 3], [2, 2], [3, 3], [4, 1], [5, 0]].map(([id, c]) => ({ worldId: id, name: worlds[id - 1].name, shortName: worlds[id - 1].shortName, count: c, fraction: c / 9 })),
        favorite: { worldId: 1, shortName: "Wetenschappelijk", name: "Wetenschappelijke wereld" }
      }
    },
    "/notion/1": { student: user, notes: [
      { noteId: 1, userId: 1, content: "Een vogelhuisje bouwen met sensoren die tellen hoe vaak er vogels komen.", color: "yellow", posX: 10, posY: 10, createdAt: iso(day(-6)) + "T09:00:00Z", updatedAt: iso(day(-6)) + "T09:00:00Z" },
      { noteId: 2, userId: 1, content: "Podcast deel 2: de oude fabriek.", color: "blue", posX: 40, posY: 20, createdAt: iso(day(-2)) + "T09:00:00Z", updatedAt: iso(day(-2)) + "T09:00:00Z" }
    ] },
    "/rubric-progress/1": { studentId: 1, studentName: user.name, isCoachOrAdmin: false, phases: [], initialChallengeId: null,
      challenges: challenges.filter(c => !c.endChallengeDate).map(c => ({ challengeId: c.challengeId, title: c.title })) },
    "/skill/1": skillData,
    "/skill/1/assessment": { assessmentRound: skillData.assessmentRound },
    "/reflection/1": reflData,
    "/sessions/1": {
      sessions: [
        { sessionId: 1, title: "Politieke partijen", description: "Nederland heeft veel politieke partijen. Waar staan ze voor en hoe kies je?", imageUrl: null, sessionDate: wk(2), sessionTime: "11:00:00", organizers: [{ name: "Mevrouw De Vries" }], maxParticipants: 15, bringItems: "Pen, schrift en laptop", registrationCount: 14, isRegistered: true, canRegister: false, canUnregister: false, isPast: false, canReflect: false, reflectionAnswers: null },
        { sessionId: 2, title: "Bijen houden", description: "Een imker vertelt over het leven in een bijenkast. Je mag zelf honing proeven.", imageUrl: null, sessionDate: wk(8), sessionTime: "13:30:00", organizers: [{ name: "Imkersvereniging" }], maxParticipants: 20, bringItems: "", registrationCount: 6, isRegistered: false, canRegister: true, canUnregister: false, isPast: false, canReflect: false, reflectionAnswers: null },
        { sessionId: 3, title: "Stop-motion film", description: "Maak in twee uur je eigen korte film met klei en een telefoon.", imageUrl: null, sessionDate: wk(-6), sessionTime: "10:00:00", organizers: [{ name: "Meneer Bakker" }], maxParticipants: 12, bringItems: "Telefoon", registrationCount: 12, isRegistered: true, canRegister: false, canUnregister: false, isPast: true, canReflect: true, reflectionAnswers: null }
      ],
      reflectionQuestions: [
        { id: 1, key: "learned", label: "Wat heb je geleerd?", isRequired: true },
        { id: 2, key: "next", label: "Wat ga je hiermee doen?", isRequired: false }
      ]
    }
  };

  // Opslaan in de demo: de formulieracties passen alleen de nagebootste gegevens aan
  const actions = {
    register: f => { const x = routes["/sessions/1"].sessions.find(s => s.sessionId === Number(f.get("sessionId"))); Object.assign(x, { isRegistered: true, canRegister: false, canUnregister: true, registrationCount: x.registrationCount + 1 }); },
    unregister: f => { const x = routes["/sessions/1"].sessions.find(s => s.sessionId === Number(f.get("sessionId"))); Object.assign(x, { isRegistered: false, canRegister: true, canUnregister: false, registrationCount: x.registrationCount - 1 }); },
    saveReflection: f => { const x = routes["/sessions/1"].sessions.find(s => s.sessionId === Number(f.get("sessionId"))); x.reflectionAnswers = JSON.parse(f.get("answers")); },
    update: f => {
      const c = challenges.find(x => x.challengeId === Number(f.get("challengeId")));
      for (const k of ["title", "pitch", "learningQuestion"]) c[k] = f.get(k);
      for (const k of ["subQuestions", "worlds", "perspectives"]) c[k] = JSON.parse(f.get(k));
    },
    create: f => {
      const id = Math.max(...challenges.map(x => x.challengeId)) + 1;
      const c = ch(id, f.get("title"), f.get("learningQuestion"), iso(day(0)), "", "", "", 0, JSON.parse(f.get("worlds")));
      Object.assign(c, { pitch: f.get("pitch"), subQuestions: JSON.parse(f.get("subQuestions")), perspectives: JSON.parse(f.get("perspectives")) });
      challenges.push(c);
    }
  };

  window.fetch = async (url, opt) => {
    const u = new URL(url, location.href);
    const act = u.search.match(/^\?\/(\w+)/);
    const body = opt?.body && typeof opt.body === "string" ? JSON.parse(opt.body) : null;
    const log = () => { window.__api = [...(window.__api || []), { path: u.pathname + u.search, method: opt?.method || "GET", body }]; };
    if (u.pathname.startsWith("/api/")) {
      log();
      if (u.pathname === "/api/rubrics") return json(rubricsByPhase[u.searchParams.get("phase")] || []);
      if (u.pathname === "/api/rubric-assessments") {
        for (const p of Object.values(rubricsByPhase)) for (const r of p) for (const row of r.rows) if (row.row_id === body.rubric_row_id) row.student_score = body.student_score;
        return json({ success: true });
      }
      const notes = routes["/notion/1"].notes;
      if (u.pathname === "/api/sticky-notes/create") { notes.push({ noteId: ++noteId, userId: 1, content: body.content, color: body.color, posX: body.posX, posY: body.posY, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); return json({ success: true }); }
      if (u.pathname === "/api/sticky-notes/update") { Object.assign(notes.find(n => n.noteId === body.noteId), body.content != null ? { content: body.content } : {}, body.color ? { color: body.color } : {}); return json({ success: true }); }
      if (u.pathname === "/api/challenges/delete") { challenges.splice(challenges.findIndex(c => c.challengeId === body.challengeId), 1); return json({ success: true }); }
      if (u.pathname === "/api/challenges/request-completion") return json({ success: true });
      if (u.pathname === "/api/challenges/request-presentation") return json({ error: "Rond eerst je evaluatie af." }, 400);
      return json({ success: true });
    }
    if (act && u.pathname.includes("/reflection/")) {
      window.__posts = [...(window.__posts || []), { path: u.pathname + u.search, action: act[1], fields: Object.fromEntries(opt.body) }];
      const id = Number(u.searchParams.get("entry"));
      if (act[1] === "create") reflEntries.push({ entryId: reflEntries.length + 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), answers: JSON.parse(opt.body.get("answers")), get answerCount() { return this.answers.filter(a => a.answerText).length; } });
      if (act[1] === "update") Object.assign(reflEntries.find(e => e.entryId === id), { answers: JSON.parse(opt.body.get("answers")), answerCount: JSON.parse(opt.body.get("answers")).filter(a => a.answerText).length });
      if (act[1] === "delete") reflEntries.splice(reflEntries.findIndex(e => e.entryId === id), 1);
      return new Response(JSON.stringify({ type: act[1] === "create" ? "redirect" : "success", status: 303, location: "/reflection/1?entry=9" }));
    }
    if (act && u.pathname.includes("/notion/")) {
      window.__posts = [...(window.__posts || []), { path: u.pathname, action: act[1], fields: Object.fromEntries(opt.body) }];
      const notes = routes["/notion/1"].notes;
      notes.splice(notes.findIndex(n => n.noteId === Number(opt.body.get("noteId"))), 1);
      return new Response(JSON.stringify({ type: "success", status: 200, data: "[{}]" }));
    }
    if (act && u.pathname.includes("/skill/")) {
      window.__posts = [...(window.__posts || []), { path: u.pathname, action: act[1], fields: Object.fromEntries(opt.body) }];
      if (act[1] === "chooseIntervention") skillData.studentInterventions.push({ id: 20 + skillData.studentInterventions.length, skillKey: opt.body.get("skillKey"), interventionId: Number(opt.body.get("interventionId")) || null, customLabel: opt.body.get("customLabel") || null, status: "pending_coach", durationWeeks: Number(opt.body.get("durationWeeks")) });
      if (act[1] === "requestCompletion") skillData.studentInterventions.find(x => x.id === Number(opt.body.get("id"))).status = "completing";
      if (act[1] === "cancelIntervention") skillData.studentInterventions.splice(skillData.studentInterventions.findIndex(x => x.id === Number(opt.body.get("id"))), 1);
      return new Response(JSON.stringify({ type: "success", status: 200, data: "[{}]" }));
    }
    if (u.pathname.includes("/core-objectives/")) {
      const h = kdHtml(u.pathname.replace(/^.*(\/courses\/)/, "$1"));
      return new Response(h || "", { status: h ? 200 : 404 });
    }
    if (u.pathname.endsWith("/reflection/1/__data.json") && u.searchParams.get("entry")) {
      const e = reflEntries.find(x => x.entryId === Number(u.searchParams.get("entry")));
      return new Response(JSON.stringify({ type: "data", nodes: [{ type: "data", data: enc({ dbUser: user }) }, { type: "data", data: enc({ ...reflData, entries: reflData.entries, selectedEntry: e, mode: "view" }) }] }));
    }
    if (act) {
      window.__posts = [...(window.__posts || []), { path: u.pathname, action: act[1], fields: Object.fromEntries(opt.body) }];
      actions[act[1]]?.(opt.body);
      return new Response(JSON.stringify({ type: "success", status: 200, data: "[{}]" }));
    }
    const edit = u.pathname.match(/\/challenges\/preparation\/edit\/(\d+)\/__data\.json$/);
    if (edit) {
      const c = challenges.find(x => x.challengeId === Number(edit[1]));
      return new Response(JSON.stringify({ type: "data", nodes: [{ type: "data", data: enc({ dbUser: user }) }, { type: "data", data: enc({ challenge: { ...c, sources: [{ id: "s1", title: "Boek over moestuinen" }], footprintSteps: [], selectedEndProduct: ["poster"] } }) }] }));
    }
    // Bij file:// staat de stationsletter in het pad (/C:/student/...), dus zoek op het einde
    const path = u.pathname;
    const key = Object.keys(routes).find(r => path.endsWith(r + "/__data.json"));
    const data = routes[key];
    if (!data) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify({ type: "data", nodes: [{ type: "data", data: enc({ dbUser: user }) }, { type: "data", data: enc(data) }] }));
  };

  // Instellingen uit de URL, bijvoorbeeld ?view=challenges&theme=light
  const settings = { theme: params.get("theme") || "dark", accent: params.get("accent") || "#3f7f6e" };
  if (params.get("layout")) settings.layout = params.get("layout");
  try { sessionStorage.setItem("lq-view", params.get("view") || "dashboard"); } catch (e) {}

  const area = obj => ({
    get: (keys, cb) => setTimeout(() => cb(typeof keys === "object" && !Array.isArray(keys) ? { ...keys, ...obj } : obj), 0),
    set: (p, cb) => { Object.assign(obj, p); cb && cb(); },
    remove: (k, cb) => cb && cb()
  });
  if (params.get("ai")) Object.assign(settings, { aiEnabled: true, aiProvider: params.get("ai") });
  // Nagebootste AI provider: vraagt eerst de challenges op en vat ze daarna samen
  const fakeAi = async msg => {
    if (msg.type !== "lq-ai") return;
    window.lqAiCalls = (window.lqAiCalls || []).concat([{ url: msg.url, headers: msg.headers, body: JSON.parse(msg.body) }]);
    await new Promise(r => setTimeout(r, 400));
    const body = JSON.parse(msg.body);
    const last = body.messages.at(-1);
    const anthropic = msg.url.endsWith("/v1/messages");
    const result = anthropic ? (Array.isArray(last.content) ? last.content[0].content : null) : (last.role === "tool" ? last.content : null);
    if (!result) {
      const call = { id: "call_1", name: "list_challenges", input: { status: "active" } };
      const out = anthropic
        ? { content: [{ type: "text", text: "Ik kijk even." }, { type: "tool_use", ...call }], stop_reason: "tool_use" }
        : { choices: [{ message: { role: "assistant", content: null, tool_calls: [{ id: call.id, type: "function", function: { name: call.name, arguments: JSON.stringify(call.input) } }] } }] };
      return { status: 200, text: JSON.stringify(out) };
    }
    const list = JSON.parse(result);
    const text = "Je hebt **" + list.length + " actieve challenges**:\n" + list.map(c => "- " + c.title + " (" + c.phase + ", " + c.progress + "%)").join("\n") + "\n\nWaar wil je vandaag aan werken?";
    return { status: 200, text: JSON.stringify(anthropic ? { content: [{ type: "text", text }], stop_reason: "end_turn" } : { choices: [{ message: { role: "assistant", content: text } }] }) };
  };
  window.chrome = { runtime: { getURL: p => "../../extension/" + p, sendMessage: fakeAi }, storage: { sync: area(settings), local: area({ lqAiKeys: { anthropic: "sk-demo-1234", openai: "sk-demo-5678" } }), onChanged: { addListener() {} } } };

  // Nagebootste chat met een paar berichten
  const now = Date.now();
  const room = { id: "demo", code: "KTRMWB", label: "Project Podcast" };
  const msgs = [
    { id: "a", ts: now - 3600e3 * 2, name: "Lotte V.", fp: "4F2A 9C1D 77B0 E3A5", text: "Zullen we morgen het tweede interview opnemen?", mine: false },
    { id: "b", ts: now - 3600e3 * 2 + 9e4, name: "Noor J.", fp: "B28F FFD7 0C31 A9E2", text: "Goed idee! Ik neem de microfoon van school mee.", mine: true },
    { id: "c", ts: now - 3600e3 * 1.5, name: "Yara S.", fp: "61DE 0A4B 92C7 5F18", text: "Ik kan om 10 uur. Zal ik de vragenlijst nog aanpassen?", mine: false },
    { id: "d", ts: now - 3600e3 * 1.4, name: "Noor J.", fp: "B28F FFD7 0C31 A9E2", text: "Graag, vooral de vragen over de oude markt.", mine: true },
    { id: "e", ts: now - 6e5, name: "Lotte V.", fp: "4F2A 9C1D 77B0 E3A5", text: "Top, dan zie ik jullie om 10 uur in het mediahok.", mine: false }
  ];
  window.LQChat = {
    init: async () => {}, joinRoom: async () => "demo", createRoom: async () => ({ id: "demo", code: room.code }),
    leaveRoom: async () => {}, renameRoom: async () => {}, send: async () => {}, markRead: async () => {},
    unread: () => 0, prettyCode: c => c, normalizeCode: c => c,
    rooms: [room, { id: "x", code: "", label: "Moestuin team" }, { id: "y", code: "", label: "Klas 2B" }],
    messages: id => id === "demo" ? msgs : id === "x" ? [{ id: "z", ts: now - 864e5, name: "Daan B.", fp: "", text: "Zaterdag zaaien?", mine: false }] : [],
    rejected: () => [], status: () => "verbonden", me: { fp: "B28F FFD7 0C31 A9E2" }, MAX_TEXT: 1500
  };
})();

import { test } from "node:test";
import assert from "node:assert/strict";
import { MyLearnQ, MyLearnQAuthError, decodeDevalue, challengePhase, rubricLevel, SKILLS } from "../src/index.js";

test("decodeDevalue: objecten, arrays en verwijzingen", () => {
  // { a: 1, list: [ "x", { b: true } ], same: <zelfde object als list[1]> }
  const arr = [{ a: 1, list: 2, same: 4 }, 1, [3, 4], "x", { b: 5 }, true];
  const v = decodeDevalue(arr);
  assert.equal(v.a, 1);
  assert.deepEqual(v.list[1], { b: true });
  assert.equal(v.same, v.list[1]);
});

test("decodeDevalue: speciale waarden en types", () => {
  const arr = [{ u: -1, n: -3, inf: -4, d: 1, s: 2, m: 3, nul: 4 }, ["Date", "2026-10-31T10:00:00.000Z"], ["Set", 5, 6], ["Map", 5, 6], null, "k", 7];
  const v = decodeDevalue(arr);
  assert.equal(v.u, undefined);
  assert.ok(Number.isNaN(v.n));
  assert.equal(v.inf, Infinity);
  assert.ok(v.d instanceof Date);
  assert.deepEqual([...v.s], ["k", 7]);
  assert.equal(v.m.get("k"), 7);
  assert.equal(v.nul, null);
});

test("challengePhase", () => {
  assert.equal(challengePhase({ startPreparationDate: "2026-09-01", preparationProgress: 40 }).key, "preparation");
  assert.equal(challengePhase({ startExecutionDate: "2026-09-10", executionProgress: 20 }).progress, 20);
  assert.equal(challengePhase({ startExecutionDate: "x", startEvaluationDate: "y" }).key, "evaluation");
  assert.equal(challengePhase({ endChallengeDate: "2026-10-08" }).key, "done");
  assert.equal(challengePhase({ startExecutionDate: "" }).key, "preparation");
});

function fakeFetch(routes) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    const u = new URL(url);
    const body = routes[u.pathname + u.search] ?? routes[u.pathname];
    if (!body) return new Response("nope", { status: 404 });
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 200 });
  };
  fn.calls = calls;
  return fn;
}

const rootNode = { type: "data", data: [{ session: 1, dbUser: 2, supabaseEnv: 1 }, "geheim", { userId: 3, name: 4 }, 7, "Test, Leerling"] };

test("route voegt nodes samen en verwijdert geheimen", async () => {
  const fetch = fakeFetch({
    "/student/__data.json": { type: "data", nodes: [rootNode, null, { type: "data", data: [{ hello: 1 }, "wereld"] }] }
  });
  const c = new MyLearnQ({ fetch, cookie: "a=b" });
  const d = await c.route("/student");
  assert.equal(d.session, undefined);
  assert.equal(d.supabaseEnv, undefined);
  assert.equal(d.hello, "wereld");
  assert.equal(d.dbUser.userId, 7);
  assert.equal(fetch.calls[0].init.headers.cookie, "a=b");
});

test("challenges gebruikt het id van me() en rekent fases uit", async () => {
  const fetch = fakeFetch({
    "/student/__data.json": { type: "data", nodes: [rootNode] },
    "/challenges/7/__data.json": JSON.stringify({ type: "data", nodes: [rootNode, { type: "data", data: [{ challenges: 1, maxOpenChallenges: 6 }, [2, 3], { title: 4, endChallengeDate: 5 }, { title: 4, startExecutionDate: 5 }, "T", "2026-10-01", 6] }] }) + "\n"
  });
  const c = new MyLearnQ({ fetch });
  const r = await c.challenges();
  assert.equal(r.challenges.length, 2);
  assert.equal(r.completed.length, 1);
  assert.equal(r.active[0].phase.key, "execution");
  assert.equal(r.maxOpen, 6);
});

test("redirect naar inloggen geeft MyLearnQAuthError", async () => {
  const fetch = fakeFetch({ "/student/__data.json": { type: "redirect", location: "/login" } });
  const c = new MyLearnQ({ fetch });
  await assert.rejects(() => c.me(), MyLearnQAuthError);
});

// devalue van een gewoon object, zodat de tests leesbaar blijven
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
const page = data => ({ type: "data", nodes: [rootNode, { type: "data", data: enc(data) }] });

test("rubricLevel", () => {
  assert.equal(rubricLevel(null), null);
  assert.equal(rubricLevel(0), 1);
  assert.equal(rubricLevel(25), 1);
  assert.equal(rubricLevel(26), 2);
  assert.equal(rubricLevel(63), 3);
  assert.equal(rubricLevel(100), 4);
});

test("rubricScores leest drie fases en zet de velden om", async () => {
  const row = { row_id: 52, title: "Motivatie", subtitle: "", score_4: "a", score_3: "b", score_2: "c", score_1: "d", student_score: 70, coach_score: null };
  const fetch = fakeFetch({
    "/student/__data.json": page({ dbUser: { userId: 7 } }),
    "/api/rubrics?phase=1&challengeId=5&userId=7": [{ id: 1, title: "Onderwerp", fieldKey: "subject", rows: [row] }],
    "/api/rubrics?phase=2&challengeId=5&userId=7": [],
    "/api/rubrics?phase=3&challengeId=5&userId=7": []
  });
  const phases = await new MyLearnQ({ fetch }).rubricScores(5);
  assert.equal(phases.length, 1);
  const r = phases[0].rubrics[0].rows[0];
  assert.equal(r.rowId, 52);
  assert.equal(r.levels[4], "a");
  assert.equal(r.studentLevel, 3);
  assert.equal(r.coachLevel, null);
});

test("skills koppelt namen, kleuren en aanpakken", async () => {
  const fetch = fakeFetch({
    "/student/__data.json": page({ dbUser: { userId: 7 } }),
    "/skill/7/__data.json": page({
      assessmentRanking: [{ skillKey: "Timemanagement", rank: 1, visibility: 2 }],
      availableInterventions: [{ id: 3, skillKey: "Timemanagement", label: "Timer gebruiken" }],
      studentInterventions: [{ id: 9, skillKey: "Timemanagement", interventionId: 3, customLabel: null, status: "active" }, { id: 10, skillKey: "Organisatie", interventionId: null, customLabel: "Eigen", status: "approved" }],
      assessmentRoundCount: 2
    })
  });
  const s = await new MyLearnQ({ fetch }).skills();
  assert.equal(s.ranking[0].skill.label, "Tijd goed besteden");
  assert.equal(s.open[0].label, "Timer gebruiken");
  assert.equal(s.finished[0].label, "Eigen");
  assert.equal(s.roundCount.total, 2);
  assert.equal(SKILLS.length, 11);
});

test("reflections stuurt het entry id als zoekparameter mee", async () => {
  const fetch = fakeFetch({
    "/student/__data.json": page({ dbUser: { userId: 7 } }),
    "/reflection/7/__data.json?entry=4": page({ reflectionVisible: true, entries: [{ entryId: 4 }], selectedEntry: { entryId: 4, answers: [{ questionId: 1, answerText: "Ja" }] }, phases: [] })
  });
  const r = await new MyLearnQ({ fetch }).reflections(undefined, 4);
  assert.equal(r.visible, true);
  assert.equal(r.selectedEntry.answers[0].answerText, "Ja");
  assert.ok(fetch.calls.at(-1).url.endsWith("/reflection/7/__data.json?entry=4"));
});

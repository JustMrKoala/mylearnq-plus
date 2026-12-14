# mylearnq-api

Een kleine, onofficiële JavaScript client om je eigen gegevens uit [MyLearnQ](https://app.mylearnq.com) op te halen: check-ins, challenges, groei, ideeën, inspiratiesessies, rubrics, skills en reflecties. Geen afhankelijkheden, werkt in de browser en in Node.js 18 of nieuwer.

> Niet gemaakt of gesteund door MyLearnQ. De client is **alleen lezend** en gebruikt dezelfde gegevens die de website zelf laadt. Gebruik hem alleen voor je eigen account.

## Hoe het werkt

MyLearnQ is gebouwd met SvelteKit. Elke pagina heeft een verborgen endpoint `<pagina>/__data.json` met precies de gegevens die op die pagina staan, gecodeerd in het [devalue](https://github.com/Rich-Harris/devalue) formaat. Deze client:

1. haalt die endpoints op met jouw sessie;
2. decodeert devalue naar gewone objecten;
3. voegt de datanodes van de pagina samen;
4. verwijdert geheimen zoals sessietokens (`session`, `supabaseEnv`, `user`);
5. geeft nette resultaten terug, zoals challenges met hun huidige fase.

## Installeren

De client is één bestand zonder afhankelijkheden: kopieer [`src/index.js`](src/index.js) (en eventueel [`src/index.d.ts`](src/index.d.ts)) naar je project. Met pnpm kan het ook direct uit deze repository:

```bash
pnpm add "github:JustMrKoala/mylearnq-plus#path:api"
```

## Gebruik

### In de browser (op app.mylearnq.com)

Op de site zelf, bijvoorbeeld in een extensie of userscript, gaat je sessie automatisch mee:

```js
import { MyLearnQ } from "mylearnq-api";

const lq = new MyLearnQ();
const me = await lq.me();
const { active } = await lq.challenges();

for (const c of active) {
  console.log(c.title, c.phase.label, Math.round(c.phase.progress) + "%");
}
```

### In Node.js

Buiten de browser heb je je sessiecookie nodig:

```js
import { MyLearnQ } from "mylearnq-api";

const lq = new MyLearnQ({ cookie: process.env.MYLEARNQ_COOKIE });
const { checkIns, questions } = await lq.checkIns();
console.log(checkIns[0].date, checkIns[0].items);
```

**Je cookie vinden:** log in op app.mylearnq.com, open de ontwikkelaarstools (F12), ga naar **Application** (Chrome/Edge) of **Opslag** (Firefox), dan **Cookies** › `https://app.mylearnq.com`. Kopieer de cookies die met `sb-` beginnen als `naam=waarde; naam2=waarde2`.

> **Behandel deze cookie als je wachtwoord.** Wie hem heeft, kan als jou inloggen. Zet hem nooit in code die je deelt of op GitHub zet, en gebruik een omgevingsvariabele. Cookies verlopen na een tijd; dan moet je een nieuwe kopiëren.

### Commandoregel

Vanuit de map `api`:

```bash
export MYLEARNQ_COOKIE="sb-...=...; sb-...=..."
node bin/cli.js challenges
node bin/cli.js checkins --json
```

Commando's: `me`, `challenges`, `checkins`, `growth`, `notes`, `sessions`, `rubrics`, `skills`, `reflections`. Voeg `--json` toe voor ruwe JSON.

Zie [MCP server](#mcp-server-voor-ai-apps) als je een AI app met je gegevens wilt laten werken.

## API

### `new MyLearnQ(options?)`

| Optie | Standaard | Uitleg |
| --- | --- | --- |
| `baseUrl` | `https://app.mylearnq.com` | Andere omgeving van MyLearnQ |
| `cookie` | | Cookie header, nodig buiten de browser |
| `fetch` | `globalThis.fetch` | Eigen fetch, bijvoorbeeld voor tests |
| `headers` | `{}` | Extra headers |

### Methodes

Alle methodes zijn `async`. Laat je `userId` weg, dan wordt je eigen account gebruikt.

| Methode | Geeft terug |
| --- | --- |
| `me()` | Je account: `userId`, `name`, `email`, `role`, ... |
| `checkIns(userId?)` | `checkIns`, `questions` (de vragen van je school), `plannedMinutesByChallenge`, `challenges`, `worlds` |
| `challenges(userId?)` | `challenges` (met `phase`), `active`, `completed`, `openCount`, `maxOpen`, `collaborators`, `worlds` |
| `growth(userId?)` | `coreValues`, `worldDistribution`, `challengeCount`, `sessionAttendance`, `coachNotes` |
| `notes(userId?)` | `notes`: plakbriefjes met `content`, `color`, `posX` en `posY` |
| `sessions(userId?)` | `sessions`, `reflectionQuestions` |
| `rubrics(userId?)` | `challenges` waarvoor je een rubric kunt invullen, `phases` met de rubrics, `initialChallengeId` |
| `rubricScores(challengeId, userId?)` | Per fase de rubrics met per rij de `levels` (1 tot 4), `studentScore` en `coachScore` (0 tot 100) en het niveau daarvan |
| `skills(userId?)` | `ranking` (van meeste naar minste werk), `trend`, `nextRound` (de stellingen van een nieuwe meting), `open` en `finished` skills, `availableInterventions` |
| `reflections(userId?, entryId?)` | `intro`, `phases` met de vragen, `entries`, en met `entryId` ook `selectedEntry` met de antwoorden. `visible` is false als je school reflectie uitzet |
| `route(path)` | Ruwe, gedecodeerde gegevens van elke pagina, bijvoorbeeld `route("/challenges/123")` of `route("/reflection/123?entry=4")` |
| `json(path)` | JSON van de eigen API van de site, bijvoorbeeld `json("/api/rubrics?phase=1&challengeId=5&userId=123")` |
| `checkAnswer({ question, correctAnswer, studentAnswer, subject? })` | Laat de nakijk AI van MyLearnQ een antwoord beoordelen: `isCorrect`, `feedback` en `formGuidance`. Er wordt niets opgeslagen |

Elk resultaat heeft ook `raw` met alle gegevens van de pagina, voor velden die hier nog niet netjes zijn uitgewerkt.

### Hulpfuncties

- `decodeDevalue(array)`: decodeert het devalue formaat.
- `challengePhase(challenge)`: geeft `{ key, label, startedOn, progress }`.
- `rubricLevel(score)`: zet een rubricscore van 0 tot 100 om naar niveau 1 tot 4, zoals de kolommen op de site.
- `SKILLS`: de elf skills met `key`, `color`, eenvoudige `label` en `question`.
- `CHECK_SUBJECTS`: de vakken van de nakijk AI (`dutch-language`, `arithmetic-math`, `digital-literacy`, `citizenship`).

De kerndoelen zitten er niet in. Dat is vaste lesstof die de site als gewone pagina's toont, zonder `__data.json`.

### Fouten

- `MyLearnQAuthError`: niet ingelogd of sessie verlopen.
- `MyLearnQError`: andere fout, met `status`.

TypeScript types staan in [`src/index.d.ts`](src/index.d.ts).

## MCP server (voor AI apps)

Met de MCP server kan een AI app vragen beantwoorden over je MyLearnQ, zoals "welke challenges lopen nog?" of "aan welke skill kan ik het best werken?". De AI kiest zelf welke gegevens hij ophaalt. Alles is alleen lezen.

Voorbeeld voor Claude Desktop (`claude_desktop_config.json`), Cursor of een andere app die MCP over stdio ondersteunt:

```json
{
  "mcpServers": {
    "mylearnq": {
      "command": "node",
      "args": ["C:/pad/naar/mylearnq-plus/api/bin/mcp.js"],
      "env": { "MYLEARNQ_COOKIE": "sb-...=...; sb-...=..." }
    }
  }
}
```

In Claude Code: `claude mcp add mylearnq -e MYLEARNQ_COOKIE="..." -- node api/bin/mcp.js`.

Gereedschappen: `get_profile`, `list_challenges`, `get_challenge`, `list_checkins`, `get_skills`, `get_rubrics`, `get_reflections`, `list_notes`, `get_growth`, `list_sessions` en `check_answer`.

Wil je ze in je eigen agent gebruiken, dan haal je ze uit `mylearnq-api/tools`:

```js
import { MyLearnQ } from "mylearnq-api";
import { createTools, runTool } from "mylearnq-api/tools";

const tools = createTools(new MyLearnQ({ cookie }));
// tools[i].name, .description en .inputSchema geef je aan je model
const { text } = await runTool(tools, "list_challenges", { status: "active" });
```

### Over de nakijk AI van MyLearnQ

Leerlingen mogen van de AI van MyLearnQ alleen het nakijken (`check-answer`) en de uitleg bij kerndoelkaarten gebruiken. Alles voor coaches (feedback schrijven, leervragen verbeteren, bronnen voorstellen) geeft 403.

Het nakijken werkt ook buiten de kerndoelen, op elk onderwerp. Maar het geeft alleen goed of fout met een hint, nooit het antwoord zelf, en je moet het goede antwoord meesturen. Het is dus geen chatbot. In een agent is het vooral handig om een leerling te overhoren met de feedback van MyLearnQ zelf.

## Stabiliteit

Dit is geen officiële API. Als MyLearnQ de website aanpast, kunnen velden veranderen of verdwijnen. Gebruik `raw` en controleer of een veld bestaat.

## Testen

```bash
npm test
```

## Licentie

MIT

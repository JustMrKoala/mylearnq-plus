// Rustige lijniconen in plaats van de gegenereerde plaatjes van MyLearnQ.
// Elk icoon is een vlak met een zachte kleur en een lijntekening erop.
// Gedeeld door de klassieke weergave (classic.js) en de nieuwe UI (app.js).
const LQ_PICTOS = (() => {
  const G = {
    calcheck: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M9 14.5l2 2 4-4"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6"/>',
    cap: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4.2c0 1.3 2.5 2.8 5.5 2.8s5.5-1.5 5.5-2.8v-4.2M21.5 9.5v5"/>',
    bulb: '<path d="M9.5 17.5h5M10.5 20.5h3M12 3.5a5.8 5.8 0 0 0-3.4 10.5c.6.5.9 1.1.9 1.8v.2h5v-.2c0-.7.3-1.3.9-1.8A5.8 5.8 0 0 0 12 3.5z"/>',
    grid: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9.5 9.5v10M15 9.5v10"/>',
    note: '<path d="M5 4.5h14v9.5l-5.5 5.5H5z"/><path d="M13.5 19.5V14H19M8.5 9h7M8.5 12h4"/>',
    gauge: '<path d="M4 16.5a8 8 0 1 1 16 0"/><path d="M12 16.5l3.5-4.5M7 16.5h.01M17 16.5h.01"/>',
    talk: '<path d="M4 5h16v11H9.5L5 19.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    trend: '<path d="M3.5 17.5l5.5-5.5 4 4 7.5-7.5"/><path d="M15 8.5h5.5V14"/>',
    book: '<path d="M3 6c2.5-1.3 6-1.3 9 .8 3-2.1 6.5-2.1 9-.8v13c-2.5-1.3-6-1.3-9 .8-3-2.1-6.5-2.1-9-.8z"/><path d="M12 6.8v13"/>',
    calc: '<path d="M7 4.5v5M4.5 7h5M14.5 7h5M5 14.5l4 4M9 14.5l-4 4M14.5 15h5M14.5 18h5"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19"/>',
    people: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.8a3 3 0 0 1 0 5.6M17.5 14a5 5 0 0 1 3 5"/>',
    langs: '<path d="M3.5 5h10v7H8l-4.5 3.5z"/><path d="M13.5 9h7v7h-1v3l-3.5-3h-5v-3"/>',
    leaf: '<path d="M5 19c0-8.5 5.5-14 15-14 0 9.5-5.5 15-14 15"/><path d="M5 19 13.5 10.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.5 3.5 5.3 3.5 8.5s-1.2 6-3.5 8.5c-2.3-2.5-3.5-5.3-3.5-8.5s1.2-6 3.5-8.5z"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.1 0 1.6-.8 1.6-1.6 0-1.3-1-1.5-1-2.7 0-.9.7-1.5 1.6-1.5h2.1a4.8 4.8 0 0 0 4.8-4.8c0-3.6-4-6.4-9.1-6.4z"/><circle cx="7.8" cy="11" r="1"/><circle cx="10.5" cy="7.3" r="1"/><circle cx="15" cy="7.8" r="1"/>',
    run: '<circle cx="14.5" cy="4.8" r="1.8"/><path d="M6 20.5l3.2-5.2 3 2.2v3M9.2 15.3l1.8-6 4 3.2 3.5.8M11 9.3l-4.2 1.9"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    pen: '<path d="M4.5 19.5h4l10.5-10.5-4-4L4.5 15.5z"/><path d="M13.5 6.5l4 4"/>',
    lens: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8M8 12.5l2.5-5 2.5 5M8.8 11h3.4"/>',
    letters: '<path d="M3 19 8 5l5 14M4.8 14.5h6.4"/><circle cx="17.5" cy="16" r="2.8"/><path d="M20.3 12.5V19"/>',
    bookmark: '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>',
    brackets: '<path d="M8 4c-2 2.2-3 4.9-3 8s1 5.8 3 8M16 4c2 2.2 3 4.9 3 8s-1 5.8-3 8M10 12h4"/>',
    equation: '<path d="M4 7l6 10M10 7l-6 10M14 10h6M14 14h6"/>',
    pattern: '<path d="M4.5 18l5-6 4 3 6-8"/><circle cx="4.5" cy="18" r="1.5"/><circle cx="9.5" cy="12" r="1.5"/><circle cx="13.5" cy="15" r="1.5"/><circle cx="19.5" cy="7" r="1.5"/>',
    shapes: '<path d="M4 20h10L4 6z"/><circle cx="17" cy="8" r="3.5"/>',
    pie: '<path d="M12 3.5V12h8.5"/><path d="M20.5 12A8.5 8.5 0 1 1 12 3.5"/>',
    network: '<circle cx="12" cy="5.5" r="2.2"/><circle cx="5.5" cy="18" r="2.2"/><circle cx="18.5" cy="18" r="2.2"/><path d="M11 7.5l-4.4 8.5M13 7.5l4.4 8.5M7.7 18h8.6"/>',
    media: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>',
    data: '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
    chip: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/><path d="M10 10h4v4h-4zM9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3"/>',
    ruler: '<path d="M4.5 15.5 15.5 4.5l4 4-11 11z"/><path d="M8 12l1.5 1.5M10.5 9.5 12 11M13 7l1.5 1.5"/>',
    code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    shield: '<path d="M12 3.5l7.5 2.8v5.5c0 4.3-3.2 7.9-7.5 8.7-4.3-.8-7.5-4.4-7.5-8.7V6.3z"/><path d="M9 12l2 2 4-4"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 17.5h2"/>',
    city: '<path d="M3 20.5h18M5 20.5V9.5l5-3v14M10 20.5V4l9 4v12.5M13 11h3M13 14.5h3"/>',
    scales: '<path d="M12 4v16M8 20h8M5 7.5h14M5 7.5l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7.5l-2.5 6a2.5 2.5 0 0 0 5 0z"/>',
    ballot: '<path d="M4 13h16v7H4zM8 13V5h8v8"/><path d="M10 9l1.5 1.5L14 8"/>',
    heart: '<path d="M12 19.5s-7-4.4-7-10a4 4 0 0 1 7-2.6 4 4 0 0 1 7 2.6c0 5.6-7 10-7 10z"/>'
  };

  // Sleutel: glyph en kleur. De sleutels volgen de bestandsnamen van de site.
  const MAP = {
    // Tegels op de startpagina
    "student/checkin": ["calcheck", "#0d9488"],
    "student/challenge": ["target", "#e11d48"],
    "student/kerndoel": ["cap", "#7c3aed"],
    "student/inspiratiesessies": ["bulb", "#d97706"],
    "student/rubrics": ["grid", "#2563eb"],
    "student/ideeen": ["note", "#ca8a04"],
    "student/skills": ["gauge", "#0891b2"],
    "student/reflectie": ["talk", "#db2777"],
    "student/groeiinbeeld": ["trend", "#16a34a"],
    // Leergebieden
    "leergebied/nl": ["book", "#e11d48"],
    "leergebied/re": ["calc", "#2563eb"],
    "leergebied/dg": ["laptop", "#7c3aed"],
    "leergebied/bg": ["people", "#059669"],
    "leergebied/mt": ["langs", "#0891b2"],
    "leergebied/mn": ["leaf", "#16a34a"],
    "leergebied/mm": ["globe", "#d97706"],
    "leergebied/kv": ["palette", "#db2777"],
    "leergebied/bw": ["run", "#ea580c"],
    // Nederlands
    "leergebied/nl-1": ["eye", "#e11d48"],
    "leergebied/nl-2": ["pen", "#e11d48"],
    "leergebied/nl-3": ["talk", "#e11d48"],
    "leergebied/nl-4": ["lens", "#e11d48"],
    "leergebied/nl-5": ["letters", "#e11d48"],
    "leergebied/nl-6": ["bookmark", "#e11d48"],
    "leergebied/nl-7": ["globe", "#e11d48"],
    // Rekenen en wiskunde
    "leergebied/re-1": ["calc", "#2563eb"],
    "leergebied/re-2": ["brackets", "#2563eb"],
    "leergebied/re-3": ["target", "#2563eb"],
    "leergebied/re-4": ["equation", "#2563eb"],
    "leergebied/re-5": ["pattern", "#2563eb"],
    "leergebied/re-6": ["shapes", "#2563eb"],
    "leergebied/re-7": ["pie", "#2563eb"],
    "leergebied/re-8": ["bulb", "#2563eb"],
    // Digitale geletterdheid
    "leergebied/dg-1": ["network", "#7c3aed"],
    "leergebied/dg-2": ["media", "#7c3aed"],
    "leergebied/dg-3": ["data", "#7c3aed"],
    "leergebied/dg-4": ["chip", "#7c3aed"],
    "leergebied/dg-5": ["ruler", "#7c3aed"],
    "leergebied/dg-6": ["code", "#7c3aed"],
    "leergebied/dg-7": ["shield", "#7c3aed"],
    "leergebied/dg-8": ["phone", "#7c3aed"],
    "leergebied/dg-9": ["city", "#7c3aed"],
    // Burgerschap
    "leergebied/bg-1": ["scales", "#059669"],
    "leergebied/bg-2": ["people", "#059669"],
    "leergebied/bg-3": ["talk", "#059669"],
    "leergebied/bg-4": ["ballot", "#059669"],
    "leergebied/bg-5": ["heart", "#059669"]
  };

  // Een vierkant icoon als svg tekst. Zonder kleur volgt het de tekstkleur (currentColor).
  function svg(key, size = 48, color) {
    const m = MAP[key];
    if (!m) return "";
    const c = color || m[1];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48">` +
      `<rect width="48" height="48" rx="14" fill="${c}" fill-opacity="0.14"/>` +
      `<g transform="translate(10 10) scale(1.1667)" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${G[m[0]]}</g></svg>`;
  }

  const uris = {};
  function uri(key) {
    if (!MAP[key]) return "";
    return uris[key] || (uris[key] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(key, 96)));
  }

  // "/student/checkin.webp" wordt "student/checkin"
  function keyFor(src) {
    const m = /^(?:https:\/\/app\.mylearnq\.com)?\/(student|leergebied)\/([a-z0-9-]+)\.webp(?:\?.*)?$/.exec(src || "");
    return m && MAP[m[1] + "/" + m[2]] ? m[1] + "/" + m[2] : null;
  }

  return { svg, uri, keyFor, keys: Object.keys(MAP) };
})();

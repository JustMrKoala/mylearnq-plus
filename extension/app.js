// LearnQ+ : een volledig nieuwe interface voor MyLearnQ.
// De originele SvelteKit app blijft onzichtbaar draaien (voor inloggen en sessies).
// Gegevens komen uit dezelfde __data.json endpoints die de site zelf gebruikt.
// Opslaan gaat via dezelfde formulieracties die de site zelf gebruikt.
(() => {
  if (window !== window.top) return;
  if (/^\/(login|auth|logout)/.test(location.pathname)) return;

  /* ---------- Hulpjes ---------- */

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const has = v => v !== null && v !== undefined && v !== "";
  const parse = s => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return addDays(x, -((x.getDay() + 6) % 7)); };
  const toDate = x => typeof x === "string" ? parse(x) : x;
  const daysBetween = (a, b) => Math.round((parse(iso(toDate(b))) - parse(iso(toDate(a)))) / 864e5);
  const fmt = (d, o) => new Intl.DateTimeFormat("nl-NL", o).format(typeof d === "string" ? parse(d) : d);
  const isoWeek = d => {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
  };
  const today = () => iso(new Date());
  const firstName = n => { const p = String(n || "").split(","); return (p[1] || p[0]).trim().split(" ")[0]; };
  const initials = n => { const p = String(n || "").split(","); const f = (p[1] || "").trim(), l = p[0].trim(); return ((f[0] || "") + (l[0] || "")).toUpperCase() || "?"; };
  const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 70% 55%)`; };
  const mins = m => m >= 60 ? `${Math.floor(m / 60)}u${m % 60 ? " " + (m % 60) + "m" : ""}` : `${m}m`;
  const camel = k => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2"/>',
    book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2.5zM4 19.5A2 2 0 0 0 6 21h14v-4"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/>',
    swap: '<path d="M7 7h13l-3-3M17 17H4l3 3"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
    bot: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9.5 15.5h5"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    send: '<path d="M4 12 20 4l-4 16-4-7z"/><path d="m12 13 8-9"/>',
    leave: '<path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M10 16l-4-4 4-4M6 12h10"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    join: '<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M14 16l4-4-4-4M18 12H8"/>',
    cap: '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.5v4.2c0 1.3 2.5 2.8 5.5 2.8s5.5-1.5 5.5-2.8v-4.2M21.5 9.5v5"/>',
    grid: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9.5 9.5v10M15 9.5v10"/>',
    gauge: '<path d="M4 16.5a8 8 0 1 1 16 0"/><path d="M12 16.5l3.5-4.5"/>',
    talk: '<path d="M4 5h16v11H9.5L5 19.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
  };
  const icon = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ""}</svg>`;

  const LOGO = chrome.runtime.getURL("icons/logo.svg");

  const WORLD_COLORS ={ 1: "#0ea5e9", 2: "#f59e0b", 3: "#ec4899", 4: "#14b8a6", 5: "#8b5cf6" };

  const PALETTES = {
    midnight: {
      dark: ["#080a16", "#12152a", "#141829", "#1c2036", "#262b42", "#eceef5", "#9097ad", "#5d637b"],
      light: ["#f3f4f9", "#e9ebf3", "#ffffff", "#f3f4f9", "#e1e4ee", "#12152a", "#5b6178", "#9097ad"]
    },
    zinc: {
      dark: ["#09090b", "#121214", "#161618", "#1f1f22", "#2a2a2e", "#f4f4f5", "#a1a1aa", "#63636b"],
      light: ["#f5f5f6", "#ececee", "#ffffff", "#f5f5f6", "#e4e4e7", "#18181b", "#5f5f68", "#a1a1aa"]
    },
    stone: {
      dark: ["#0c0a09", "#151311", "#1b1917", "#25221f", "#2f2b27", "#f5f5f4", "#a8a29e", "#6b645f"],
      light: ["#f6f4f1", "#ede9e4", "#ffffff", "#f8f6f3", "#e7e3dd", "#1c1917", "#615a54", "#a8a29e"]
    }
  };

  /* ---------- SvelteKit data ---------- */

  // __data.json gebruikt het "devalue" formaat: een platte array met verwijzingen
  function decode(arr) {
    const memo = {};
    const h = i => {
      if (i === -1) return undefined;
      if (i < 0) return null;
      if (i in memo) return memo[i];
      const v = arr[i];
      if (v === null || typeof v !== "object") return (memo[i] = v);
      if (Array.isArray(v)) {
        if (typeof v[0] === "string") {
          if (v[0] === "Date") return (memo[i] = v[1]);
          if (v[0] === "Set") return (memo[i] = v.slice(1).map(h));
          if (v[0] === "Map") { const o = {}; for (let k = 1; k < v.length; k += 2) o[h(v[k])] = h(v[k + 1]); return (memo[i] = o); }
          return (memo[i] = v);
        }
        const a = (memo[i] = []);
        v.forEach(x => a.push(h(x)));
        return a;
      }
      const o = (memo[i] = {});
      for (const k in v) o[k] = h(v[k]);
      return o;
    };
    return h(0);
  }

  class AuthError extends Error {}

  async function fetchRoute(path) {
    const [p, q] = path.split("?");
    const r = await fetch(p + "/__data.json" + (q ? "?" + q : ""), { credentials: "same-origin" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    if (j.type === "redirect") throw new AuthError(j.location);
    const out = {};
    for (const n of j.nodes || []) if (n && n.type === "data") Object.assign(out, decode(n.data));
    delete out.session; // tokens hebben we niet nodig
    return out;
  }

  /* ---------- Staat ---------- */

  const S = {
    settings: { ...LQ_DEFAULTS },
    view: "dashboard",
    uid: null,
    user: null,
    data: {},
    loading: {},
    error: null,
    ui: { weekOffset: 0, chFilter: "active", chQuery: "", chDetail: null, drawer: null, panel: null }
  };

  const ROUTES = {
    checkin: uid => `/checkin/${uid}`,
    challenges: uid => `/challenges/${uid}`,
    notes: uid => `/notion/${uid}`,
    growth: uid => `/growth/${uid}`,
    sessions: uid => `/sessions/${uid}`,
    rubrics: uid => `/rubric-progress/${uid}`,
    skills: uid => `/skill/${uid}`,
    reflection: uid => `/reflection/${uid}`
  };

  async function ensure(key, force) {
    if (!force && (S.data[key] || S.loading[key])) return S.loading[key];
    S.loading[key] = fetchRoute(ROUTES[key](S.uid))
      .then(d => { S.data[key] = d; })
      .catch(e => { if (e instanceof AuthError) S.error = "auth"; else S.data[key] = { _error: String(e.message || e) }; })
      .finally(() => { delete S.loading[key]; render(); });
    return S.loading[key];
  }

  function needsFor(view) {
    return {
      dashboard: ["checkin", "challenges", "growth", ...(showSessions() ? ["sessions"] : [])],
      checkin: ["checkin"],
      checkout: ["checkin"],
      challenges: ["challenges", "checkin"],
      notes: ["notes"],
      growth: ["growth"],
      sessions: ["sessions"],
      rubrics: ["rubrics"],
      skills: ["skills"],
      reflection: ["reflection"]
    }[view] || [];
  }

  // Inspiratiesessies zijn niet op elke school in gebruik, dus ze staan achter een instelling
  const showSessions = () => !S.settings.hideSessions;
  // De school kan het reflectiemoment uitzetten, dat staat in de gegevens van de site
  const showReflection = () => S.root?.reflectionVisible !== false;

  /* ---------- Shadow root ---------- */

  const host = document.createElement("div");
  host.id = "lq-host";
  const shadow = host.attachShadow({ mode: "open" });
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = chrome.runtime.getURL("app.css");
  const app = document.createElement("div");
  app.className = "app";
  const shellEl = document.createElement("div");
  shellEl.className = "shell";
  const overlayEl = document.createElement("div");
  overlayEl.className = "overlay";
  const toastEl = document.createElement("div");
  toastEl.className = "toasts";
  app.append(shellEl, overlayEl, toastEl);
  shadow.append(link, app);

  // Beginscherm: logo en naam, tot de eerste gegevens binnen zijn
  let splashEl = null, splashAt = 0;
  function showSplash() {
    if (!S.settings.motion || splashEl) return;
    splashEl = document.createElement("div");
    splashEl.className = "splash";
    splashEl.innerHTML = `<img src="${LOGO}" alt=""><div class="word">MyLearnQ<b>+</b></div><i class="track"><i></i></i>`;
    app.append(splashEl);
    splashAt = Date.now();
    setTimeout(hideSplash, 4000);
  }
  function hideSplash() {
    if (!splashEl || splashEl.classList.contains("out")) return;
    const el = splashEl;
    setTimeout(() => {
      el.classList.add("out");
      // De interface opnieuw tekenen zodat de intro animaties afspelen
      app.classList.add("enter");
      lastShell = "";
      render();
      setTimeout(() => { el.remove(); splashEl = null; app.classList.remove("enter"); }, 900);
    }, Math.max(0, 900 - (Date.now() - splashAt)));
  }

  function mount() {
    const attach = () => { if (!host.isConnected) document.body.appendChild(host); };
    if (document.body) attach();
    else document.addEventListener("DOMContentLoaded", attach, { once: true });
    // Svelte kan de body opnieuw vullen; zorg dat we blijven bestaan
    new MutationObserver(() => { if (/^(rewrite|classic)$/.test(S.settings.mode) && document.body && !host.isConnected) attach(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }

  /* ---------- Thema ---------- */

  function isDark() {
    const t = S.settings.theme;
    if (t === "dark") return true;
    if (t === "light") return false;
    return document.documentElement.classList.contains("dark") || matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function onAccent(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#111318" : "#ffffff";
  }

  function applyTheme() {
    const s = S.settings;
    const mode = isDark() ? "dark" : "light";
    let p;
    if (s.surface === "tinted") {
      const base = PALETTES.midnight[mode];
      p = base.map((c, i) => i < 5 ? `color-mix(in oklab, ${s.accent} ${mode === "dark" ? 9 : 5}%, ${c})` : c);
    } else {
      p = (PALETTES[s.surface] || PALETTES.midnight)[mode];
    }
    const vars = {
      "--bg": p[0], "--bg-2": p[1], "--panel": p[2], "--panel-2": p[3], "--line": p[4],
      "--text": p[5], "--muted": p[6], "--faint": p[7],
      "--accent": s.accent, "--on-accent": onAccent(s.accent), "--accent-2": s.accent2,
      "--r": s.radius + "px",
      "--font": LQ_FONTS[s.font] || LQ_FONTS.modern,
      "--scale": s.scale / 100,
      "--icon-w": { thin: 1.25, normal: 1.75, bold: 2.3 }[s.iconWeight] || 1.75,
      "--maxw": { narrow: "900px", normal: "1180px", wide: "1500px", full: "none" }[s.width] || "1180px",
      "--bg-blur": s.bgBlur + "px",
      "--bg-dim": s.bgDim + "%"
    };
    for (const [k, v] of Object.entries(vars)) host.style.setProperty(k, v);
    // De afbeelding is groot, dus alleen zetten als hij echt verandert
    const img = local.bgImage ? `url("${local.bgImage}")` : "none";
    if (applyTheme.img !== img) { host.style.setProperty("--bg-img", img); applyTheme.img = img; }
    const bg = s.background === "image" && !local.bgImage ? "plain" : s.background;
    Object.assign(app.dataset, {
      theme: mode, bg, glass: s.glass ? "on" : "off", motion: s.motion ? "on" : "off",
      layout: s.layout, compact: s.sidebarCompact ? "on" : "off", density: s.density,
      grad: s.gradient ? "on" : "off", cards: s.cards, sideStyle: s.sideStyle, side: s.side
    });
    host.style.colorScheme = mode;
    const css = S.panelOnly ? "" : local.customCss;
    if (customStyle.textContent !== css) customStyle.textContent = css;
  }

  /* ---------- Eigen afbeelding en eigen CSS ---------- */

  // Te groot voor de sync opslag, dus deze staan in de lokale opslag van de extensie
  const local = { bgImage: "", customCss: "", classicCss: "", aiKeys: {} };
  const customStyle = document.createElement("style");
  shadow.append(customStyle);

  function saveLocal(patch) {
    Object.assign(local, patch);
    chrome.storage.local.set({ lqBgImage: local.bgImage, lqCustomCss: local.customCss, lqClassicCss: local.classicCss });
    render();
  }

  // Verkleint een gekozen foto tot hoogstens 1920 pixels breed, zodat de opslag klein blijft
  function readImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1920 / im.width);
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.82));
      };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Dit bestand is geen afbeelding.")); };
      im.src = url;
    });
  }

  // Een look delen: alle stijlinstellingen als korte tekstcode
  const STYLE_KEYS = ["accent", "accent2", "gradient", "theme", "surface", "background", "glass", "motion", "layout", "sidebarCompact",
    "density", "radius", "font", "scale", "cards", "sideStyle", "side", "width", "iconWeight", "bgBlur", "bgDim"];
  function exportStyle() {
    const o = {};
    for (const k of STYLE_KEYS) o[k] = S.settings[k];
    if (local.customCss) o.css = local.customCss;
    return "LQ+" + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  }
  function importStyle(code) {
    const raw = String(code || "").trim().replace(/^LQ\+/, "");
    let o;
    try { o = JSON.parse(decodeURIComponent(escape(atob(raw)))); } catch (e) { throw new Error("Deze code klopt niet."); }
    const patch = {};
    for (const k of STYLE_KEYS) if (k in o && typeof o[k] === typeof LQ_DEFAULTS[k]) patch[k] = o[k];
    if (!Object.keys(patch).length) throw new Error("Deze code bevat geen instellingen.");
    if (typeof o.css === "string") Object.assign(local, { customCss: o.css.slice(0, 20000) });
    chrome.storage.local.set({ lqCustomCss: local.customCss });
    save(patch);
  }

  /* ---------- Rendering ---------- */

  const NAV = [
    { id: "dashboard", label: "Overzicht", icon: "home" },
    { id: "checkin", label: "Check-in", icon: "calendar" },
    { id: "checkout", label: "Check-out", icon: "clock" },
    { id: "challenges", label: "Challenges", icon: "target" },
    { id: "notes", label: "Ideeën", icon: "book" },
    { id: "growth", label: "Groei in beeld", icon: "trend" },
    { id: "sessions", label: "Inspiratiesessies", icon: "spark" },
    { id: "kerndoelen", label: "Kerndoelen", icon: "cap", group: "Leren" },
    { id: "rubrics", label: "Rubrics", icon: "grid" },
    { id: "skills", label: "Skills", icon: "gauge" },
    { id: "reflection", label: "Reflectie", icon: "talk" },
    { id: "chat", label: "Chat", icon: "chat", group: "Samen" },
    { id: "assistant", label: "Assistent", icon: "bot" }
  ];

  const TITLES = {
    dashboard: () => [`Overzicht`, fmt(new Date(), { weekday: "long", day: "numeric", month: "long" })],
    checkin: () => ["Check-in", "Plan je dag en kijk terug op je week"],
    checkout: () => ["Check-out", "Kijk aan het eind van de dag terug op je taken"],
    challenges: () => ["Challenges", "Al je projecten op één plek"],
    notes: () => ["Ideeën", "Verzamel inspiratie voor nieuwe challenges"],
    sessions: () => ["Inspiratiesessies", "Meld je aan en kijk terug op sessies"],
    growth: () => ["Groei in beeld", "Jouw ontwikkeling in kernwaarden en werelden"],
    kerndoelen: () => ["Kerndoelen", "Werk aan de kerndoelen per leergebied"],
    rubrics: () => ["Rubrics", "Kijk per challenge waar je staat"],
    skills: () => ["Skills", "Bekijk je skills en werk eraan"],
    reflection: () => [S.data.reflection?.intro?.title || "Reflectie", "Reflecteer op je leerervaringen"],
    chat: () => ["Chat", "Praat veilig met je klasgenoten"],
    assistant: () => ["Assistent", "Experimenteel: vraag alles over je challenges, planning en skills"]
  };
  const navOn = n => (n.id !== "sessions" || showSessions()) && (n.id !== "reflection" || showReflection()) && (n.id !== "assistant" || S.settings.aiEnabled);

  let lastShell = "";
  let lastOverlay = null;

  function render() {
    applyTheme();
    if (S.panelOnly) return renderPanel();
    if (S.error === "auth") { shellEl.innerHTML = authScreen(); overlayEl.innerHTML = ""; lastOverlay = null; hideSplash(); return; }

    const [title, sub] = (TITLES[S.view] || TITLES.dashboard)();
    const activeCount = (S.data.challenges?.challenges || []).filter(c => !has(c.endChallengeDate)).length;

    if (S.view === "sessions" && !showSessions()) S.view = "dashboard";
    if (S.view === "reflection" && !showReflection()) S.view = "dashboard";
    if (S.view === "assistant" && !S.settings.aiEnabled) S.view = "dashboard";
    const shellKey = [S.view, showSessions(), showReflection(), S.settings.aiEnabled, S.settings.layout, S.settings.sidebarCompact, activeCount, S.user?.name, S.ui.room].join("|");
    const side = `
      <aside class="side">
        <div class="brand"><img class="logo-img" src="${LOGO}" alt=""><span>MyLearnQ<b>+</b></span></div>
        <nav class="nav">
          ${NAV.filter(navOn).map(n => `${n.group ? `<div class="nav-label">${n.group}</div>` : ""}<button data-nav="${n.id}" class="${S.view === n.id ? "active" : ""}" title="${n.label}">${icon(n.icon, 18)}<span>${n.label}</span>${navBadge(n.id, activeCount)}</button>`).join("")}
        </nav>
        <div class="side-foot nav">
          <button data-act="customize" title="Instellingen">${icon("sliders", 18)}<span>Instellingen</span></button>
          ${S.settings.layout === "sidebar" ? `<button data-act="toggleCompact" title="Zijbalk in- of uitklappen">${icon("panel", 18)}<span>${S.settings.sidebarCompact ? "Uitklappen" : "Inklappen"}</span></button>` : ""}        </div>
      </aside>`;

    const top = `
      <header class="top">
        <div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>
        <div class="actions">
          <button class="btn ghost icon" data-act="refresh" title="Vernieuwen">${icon("refresh")}</button>
          <button class="btn ghost icon" data-act="toggleTheme" title="Licht of donker">${icon(isDark() ? "sun" : "moon")}</button>
          <button class="btn ghost icon only-phone" data-act="customize" title="Instellingen">${icon("sliders")}</button>
          <div class="avatar" title="${esc(S.user?.name || "")}">${esc(initials(S.user?.name))}</div>
        </div>
      </header>`;

    const scrollTop = shellEl.querySelector(".scroll")?.scrollTop || 0;
    const same = shellKey === lastShell;
    const kept = keepInputs();
    const msgsEl = shellEl.querySelector(".msgs");
    const nearBottom = !msgsEl || msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 80;
    const msgsTop = msgsEl ? msgsEl.scrollTop : 0;

    shellEl.innerHTML = `${side}<div class="main">${top}<div class="scroll ${S.view === "chat" || S.view === "assistant" ? "fill" : ""}"><div class="view">${viewHtml()}</div></div></div>`;
    // Zelfde weergave: scrollpositie bewaren en de intro animaties niet opnieuw afspelen
    shellEl.classList.toggle("still", same);
    if (same) shellEl.querySelector(".scroll").scrollTop = scrollTop;
    restoreInputs(kept);
    const m = shellEl.querySelector(".msgs");
    if (m) m.scrollTop = !same || nearBottom ? m.scrollHeight : msgsTop;
    lastShell = shellKey;
    renderOverlay();
    if (splashEl && S.uid && needsFor(S.view).every(k => S.data[k])) hideSplash();
  }

  // Tekstvelden met een id behouden hun inhoud, focus en cursor bij elke render
  function keepInputs() {
    const active = shadow.activeElement;
    const vals = {};
    shellEl.querySelectorAll("input[id], textarea[id]").forEach(el => { vals[el.id] = el.value; });
    return { vals, focus: active?.id, sel: active && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null };
  }
  function restoreInputs(k) {
    for (const [id, v] of Object.entries(k.vals)) { const el = shellEl.querySelector("#" + id); if (el && el.id !== "chq") el.value = v; }
    if (k.focus) {
      const el = shellEl.querySelector("#" + k.focus);
      if (el) { el.focus(); if (k.sel) try { el.setSelectionRange(k.sel[0], k.sel[1]); } catch (e) {} }
    }
  }

  function navBadge(id, activeCount) {
    if (id === "challenges" && activeCount) return `<em class="badge">${activeCount}</em>`;
    if (id === "chat" && S.chatReady) {
      const n = LQChat.rooms.reduce((a, r) => a + LQChat.unread(r.id), 0);
      if (n) return `<em class="badge hot">${n}</em>`;
    }
    return "";
  }

  // De overlay wordt alleen vervangen als hij echt verandert, zodat een open
  // bewerkpaneel (iframe) niet herlaadt en ingevulde formulieren niet kwijtraken
  function overlayKey() {
    const dr = S.ui.drawer;
    if (!dr) return null;
    if (dr.type === "ci") return "ci:" + dr.date + ":" + !!S.data.checkin;
    if (dr.type === "ciForm") return "ciForm:" + S.ui.form?.v + ":" + !!S.data.checkin;
    if (ED_DRAWERS.includes(dr.type)) return dr.type + ":" + S.ui.ed?.v;
    if (dr.type === "settings") return ["settings", S.panelOnly, S.ui.setTab, JSON.stringify(S.settings), Object.entries(local.aiKeys).map(([k, v]) => k + v.slice(-4)).join(","), local.bgImage.length, local.customCss.length, local.classicCss.length].join(":");
    if (dr.type === "panel") return "panel:" + (dr.url || dr.route);
    if (dr.type === "chatInfo") return "chatInfo:" + dr.id + ":" + LQChat.messages(dr.id).length;
    if (dr.type === "chatJoin") return "chatJoin:" + (dr.error || "");
    return dr.type;
  }

  function renderOverlay() {
    const key = overlayKey();
    if (key === lastOverlay) return;
    const kind = k => k && k.split(":")[0];
    const still = !!key && kind(key) === kind(lastOverlay);
    const body = overlayEl.querySelector(".drawer-b");
    const st = body ? body.scrollTop : 0;
    overlayEl.innerHTML = overlayHtml();
    overlayEl.classList.toggle("still", still);
    if (still && overlayEl.querySelector(".drawer-b")) overlayEl.querySelector(".drawer-b").scrollTop = st;
    lastOverlay = key;
  }

  function viewHtml() {
    const keys = needsFor(S.view);
    const missing = keys.filter(k => !S.data[k]);
    if (missing.length && keys.every(k => !S.data[k])) {
      missing.forEach(k => ensure(k));
      return `<div class="card"><div class="loader" style="height:240px"><div class="spin"></div></div></div>`;
    }
    missing.forEach(k => ensure(k));
    try {
      switch (S.view) {
        case "checkin": return checkinView();
        case "checkout": return checkoutView();
        case "challenges": return S.ui.chDetail ? challengeDetail() : challengesView();
        case "notes": return notesView();
        case "growth": return growthView();
        case "sessions": return sessionsView();
        case "kerndoelen": return kerndoelenView();
        case "rubrics": return rubricsView();
        case "skills": return skillsView();
        case "reflection": return reflectionView();
        case "chat": return chatView();
        case "assistant": return assistantView();
        default: return dashboardView();
      }
    } catch (e) {
      console.error("[MyLearnQ+]", e);
      return errorCard(e.message || String(e));
    }
  }

  function authScreen() {
    return `<div class="main" style="grid-column:1/-1;display:grid;place-items:center">
      <div class="card" style="max-width:420px;text-align:center">
        <div class="empty"><div class="big">${icon("spark", 26)}</div>
          <h2 style="margin:0;color:var(--text)">Je sessie is verlopen</h2>
          <p style="margin:0">Log opnieuw in met je schoolaccount om verder te gaan.</p>
          <button class="btn primary" data-act="relogin">Opnieuw inloggen</button>
        </div>
      </div></div>`;
  }

  /* ---------- Afgeleide gegevens ---------- */

  function phaseOf(c) {
    if (has(c.endChallengeDate)) return { idx: 3, label: "Afgerond", start: c.endChallengeDate, progress: 100 };
    if (has(c.startEvaluationDate)) return { idx: 2, label: "Evaluatie", start: c.startEvaluationDate, progress: c.evaluationProgress || 0 };
    if (has(c.startExecutionDate)) return { idx: 1, label: "Uitvoering", start: c.startExecutionDate, progress: c.executionProgress || 0 };
    return { idx: 0, label: "Voorbereiding", start: c.startPreparationDate, progress: c.preparationProgress || 0 };
  }

  function people() {
    const map = {};
    for (const p of S.data.challenges?.collaboratorUsers || []) map[p.userId] = p.name;
    for (const p of S.data.checkin?.challengeOwners || []) map[p.userId] = p.name;
    if (S.user) map[S.uid] = S.user.name;
    return map;
  }

  function perspectiveMap() {
    const map = {};
    const worlds = S.data.challenges?.worlds || S.data.checkin?.worlds || [];
    for (const w of worlds) for (const p of w.perspectives || []) map[p.id] = { ...p, world: w };
    return map;
  }

  function worldMap() {
    const map = {};
    for (const w of S.data.challenges?.worlds || S.data.checkin?.worlds || []) map[w.id] = w;
    return map;
  }

  function stepper(c, labels) {
    const ph = phaseOf(c);
    const vals = [c.preparationProgress, c.executionProgress, c.evaluationProgress];
    const bars = [0, 1, 2].map(i => {
      const w = ph.idx > i ? 100 : ph.idx === i ? Math.max(4, Math.min(100, vals[i] || 0)) : 0;
      return `<div class="bar"><i style="width:${w}%"></i></div>`;
    }).join("");
    const lab = labels ? `<div class="steps-l">${["Voorbereiding", "Uitvoering", "Evaluatie"].map((l, i) => `<span class="${ph.idx === i ? "on" : ""}">${l}</span>`).join("")}</div>` : "";
    return `<div class="steps">${bars}</div>${lab}`;
  }

  function checkInsByDate() {
    const map = {};
    for (const c of S.data.checkin?.checkIns || []) if (c.userId == null || c.userId === S.uid) map[c.date] = c;
    return map;
  }

  function challengeTitle(id) {
    const c = (S.data.challenges?.challenges || S.data.checkin?.challenges || []).find(x => x.challengeId === id);
    return c ? c.title : null;
  }

  /* ---------- Overzicht ---------- */

  function dashboardView() {
    const name = S.settings.nickname.trim() || firstName(S.user?.name);
    const h = new Date().getHours();
    const greet = h < 6 ? "Goedenacht" : h < 12 ? "Goedemorgen" : h < 18 ? "Goedemiddag" : "Goedenavond";
    const chs = S.data.challenges?.challenges || [];
    const active = chs.filter(c => !has(c.endChallengeDate));
    const recent = lastSchoolDays(10);
    const byDate = checkInsByDate();
    const filled = recent.filter(d => byDate[d]?.status === "published").length;
    const todayCi = byDate[today()];

    const subline = isWeekend(new Date())
      ? "Fijn weekend! Hier is een overzicht van waar je staat."
      : todayCi?.status === "published"
        ? "Je check-in voor vandaag staat erin. Lekker bezig!"
        : "Je hebt je check-in voor vandaag nog niet afgerond.";

    const hero = `
      <section class="card hero">
        <div>
          <div class="eyebrow">${esc(fmt(new Date(), { weekday: "long", day: "numeric", month: "long" }))}, week ${isoWeek(new Date())}</div>
          <h2>${greet}, ${esc(name)}</h2>
          <p>${subline}</p>
        </div>
        <div class="stats">
          <div class="stat"><b>${active.length}<small class="faint" style="font-size:14px">/${S.data.challenges?.maxOpenChallenges ?? 5}</small></b><span>Open challenges</span></div>
          <div class="stat"><b>${filled}<small class="faint" style="font-size:14px">/10</small></b><span>Check-ins recent</span></div>
        </div>
      </section>`;

    const W = {
      today: () => widgetToday(todayCi),
      streak: () => widgetStreak(recent, byDate, filled),
      challenges: () => widgetChallenges(active),
      growth: () => widgetGrowth(),
      worlds: () => widgetWorlds(),
      quick: () => widgetQuick(),
      sessions: () => showSessions() ? widgetSessions() : ""
    };
    const sizes = { today: "w-7", streak: "w-5", challenges: "w-7", growth: "w-5", worlds: "w-5", quick: "w-7", sessions: "w-5" };
    const order = normalizedWidgets().filter(w => w.on);
    const cards = order.map(w => { const html = W[w.id]?.(); return html ? `<div class="${sizes[w.id]}">${html}</div>` : ""; }).join("");

    return hero + `<div class="grid dash">${cards}</div>`;
  }

  function normalizedWidgets() {
    const list = (S.settings.widgets || []).filter(w => LQ_WIDGETS.some(x => x.id === w.id));
    for (const w of LQ_WIDGETS) if (!list.some(x => x.id === w.id)) list.push({ id: w.id, on: true });
    return list;
  }

  const isWeekend = d => d.getDay() === 0 || d.getDay() === 6;

  function lastSchoolDays(n) {
    const out = [];
    let d = new Date();
    while (out.length < n) { if (!isWeekend(d)) out.unshift(iso(d)); d = addDays(d, -1); }
    return out;
  }

  function widgetToday(ci) {
    const status = ci?.status === "published" ? `<span class="pill ok"><i class="dot"></i>Ingevuld</span>`
      : ci?.status === "draft" ? `<span class="pill warn"><i class="dot"></i>Concept</span>`
      : isWeekend(new Date()) ? `<span class="pill">Weekend</span>`
      : `<span class="pill bad"><i class="dot"></i>Nog niet ingevuld</span>`;
    const items = (ci?.items || []).slice().sort((a, b) => (a.blockNumber || 0) - (b.blockNumber || 0));
    const body = items.length
      ? `<ul class="list">${items.map(itemRow).join("")}</ul>`
      : `<div class="empty" style="padding:22px"><div class="big">${icon("calendar", 24)}</div><div>Nog niets gepland voor vandaag.</div></div>`;
    const action = isWeekend(new Date())
      ? `<button class="btn sm more" data-ciform="${nextSchoolDay()}">${icon("plus", 15)}Plannen</button>`
      : `<div class="more" style="display:flex;gap:6px">${ciActions(today())}</div>`;
    return `<section class="card">
      <div class="card-h"><h2>Vandaag</h2>${status}${action}</div>
      ${body}
      ${ci?.successCriteria ? `<p class="muted" style="margin:12px 0 0;font-size:13px">${icon("flag", 14)} <b style="color:var(--text)">Geslaagd als:</b> ${esc(ci.successCriteria)}</p>` : ""}
    </section>`;
  }

  function itemRow(it) {
    const ct = it.challengeId ? challengeTitle(it.challengeId) : null;
    return `<li class="item"><div class="blk">${it.blockNumber ?? "•"}</div><div class="body">
      <div>${esc(it.description || "Zonder omschrijving")}</div>
      <div class="meta">${it.estimatedDuration ? `<span>${icon("clock", 13)} ${mins(it.estimatedDuration)}</span>` : ""}${ct ? `<span>${icon("target", 13)} ${esc(ct)}</span>` : ""}</div>
    </div></li>`;
  }

  function widgetStreak(days, byDate, filled) {
    const t = today();
    return `<section class="card">
      <div class="card-h"><h2>Check-in ritme</h2><span class="muted more" style="font-size:12.5px">${filled} van 10 schooldagen</span></div>
      <div class="strip">${days.map(d => {
        const st = byDate[d]?.status || "";
        return `<div class="d ${st} ${d === t ? "today" : ""}" title="${esc(fmt(d, { weekday: "long", day: "numeric", month: "long" }))}"><span>${fmt(d, { weekday: "narrow" })}</span><b>${parse(d).getDate()}</b><i></i></div>`;
      }).join("")}</div>
      <div class="legend-inline"><span><i style="--c:var(--accent)"></i>Ingevuld</span><span><i style="--c:color-mix(in oklab, #d39b2a 55%, var(--panel))"></i>Concept</span><span><i style="--c:var(--panel-2)"></i>Leeg</span></div>
    </section>`;
  }

  function widgetChallenges(active) {
    const planned = S.data.checkin?.plannedMinutesByChallenge || {};
    const rows = active.slice(0, 5).map(c => {
      const ph = phaseOf(c);
      return `<div class="item clickable" data-ch="${c.challengeId}" style="flex-direction:column;gap:8px">
        <div style="display:flex;gap:10px;align-items:center;width:100%"><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.title)}</b>
          <span class="pill acc">${ph.label}</span></div>
        <div style="width:100%">${stepper(c)}</div>
        <div class="meta" style="width:100%"><span>${icon("clock", 13)} ${daysBetween(ph.start || c.startPreparationDate, new Date()) + 1} dagen in fase</span>${planned[c.challengeId] ? `<span>${mins(planned[c.challengeId])} gepland</span>` : ""}${has(c.scheduledPresentationDate) ? `<span>${icon("flag", 13)} ${fmt(c.scheduledPresentationDate, { day: "numeric", month: "short" })}</span>` : ""}</div>
      </div>`;
    }).join("");
    return `<section class="card">
      <div class="card-h"><h2>Actieve challenges</h2><button class="btn sm ghost more" data-nav="challenges">Alles ${icon("right", 14)}</button></div>
      ${rows ? `<div class="list">${rows}</div>` : `<div class="empty">Geen actieve challenges.</div>`}
    </section>`;
  }

  function widgetGrowth() {
    const cv = S.data.growth?.coreValueScores;
    if (!cv?.length) return "";
    return `<section class="card">
      <div class="card-h"><h2>Kernwaarden</h2><button class="btn sm ghost more" data-nav="growth">Details ${icon("right", 14)}</button></div>
      ${cv.map(c => `<div class="cv"><b>${esc(c.title)}</b><div class="bar"><i style="width:${(c.studentScore || 0) / 5 * 100}%"></i></div><span>${(c.studentScore || 0).toFixed(1)}</span></div>`).join("")}
    </section>`;
  }

  function donut(dist) {
    return `<div class="stack">${dist.worlds.filter(w => w.fraction > 0).map(w => `<i style="--c:${WORLD_COLORS[w.worldId] || "#888"};flex:${w.fraction}" title="${esc(w.shortName)}"></i>`).join("")}</div>`;
  }

  function widgetWorlds() {
    const dist = S.data.growth?.worldDistribution;
    if (!dist?.worlds?.length) return "";
    return `<section class="card">
      <div class="card-h"><h2>Werelden</h2>${dist.favorite ? `<span class="muted more" style="font-size:12.5px">Favoriet: ${esc(dist.favorite.shortName)}</span>` : ""}</div>
      <div class="donut-row">${donut(dist)}
        <div class="legend">${dist.worlds.map(w => `<div style="--c:${WORLD_COLORS[w.worldId] || "#888"}"><i></i>${esc(w.shortName)}<span>${Math.round(w.fraction * 100)}%</span></div>`).join("")}</div>
      </div>
    </section>`;
  }

  function widgetQuick() {
    const full = (S.data.challenges?.openChallengesCount ?? 0) >= (S.data.challenges?.maxOpenChallenges ?? 99);
    return `<section class="card">
      <div class="card-h"><h2>Snel naar</h2></div>
      <div class="quick">
        <button data-ciform="${nextSchoolDay()}">${icon("calendar", 20)}<div>Check-in<small>Plan je dag</small></div></button>
        <button data-act="chNew" ${full ? 'title="Je hebt het maximum aantal open challenges"' : ""}>${icon("plus", 20)}<div>Challenge<small>${full ? "Maximum bereikt" : "Start iets nieuws"}</small></div></button>
        <button data-act="noteNew">${icon("book", 20)}<div>Idee<small>Schrijf het op</small></div></button>
        ${showReflection() ? `<button data-nav="reflection">${icon("talk", 20)}<div>Reflectie<small>Kijk terug</small></div></button>` : `<button data-nav="growth">${icon("trend", 20)}<div>Groei<small>Jouw ontwikkeling</small></div></button>`}
        <button data-nav="skills">${icon("gauge", 20)}<div>Skills<small>Werk aan jezelf</small></div></button>
        <button data-nav="kerndoelen">${icon("cap", 20)}<div>Kerndoelen<small>Per leergebied</small></div></button>
      </div>
    </section>`;
  }

  /* ---------- Check-in ---------- */

  function checkinView() {
    const d = S.data.checkin;
    if (d?._error) return errorCard(d._error);
    // In het weekend begint het overzicht, net als op de site, bij de komende week
    const base = isWeekend(new Date()) ? 1 : 0;
    const start = addDays(monday(new Date()), (base + S.ui.weekOffset) * 7);
    const days = [0, 1, 2, 3, 4].map(i => iso(addDays(start, i)));
    const byDate = checkInsByDate();
    const t = today();

    const head = `<div class="toolbar">
      <div class="seg"><button data-act="weekPrev" title="Vorige week">${icon("left", 16)}</button><button data-act="weekNow" class="${S.ui.weekOffset === 0 ? "active" : ""}">${base ? "Komende week" : "Deze week"}</button><button data-act="weekNext" title="Volgende week">${icon("right", 16)}</button></div>
      <div><b style="font-size:16px">Week ${isoWeek(start)}</b> <span class="muted">${fmt(start, { day: "numeric", month: "short" })} tot ${fmt(addDays(start, 4), { day: "numeric", month: "short" })}</span></div>
      <div class="grow"></div>
      <button class="btn primary" data-ciform="${nextSchoolDay()}">${icon("edit", 16)}${isWeekend(new Date()) ? "Taken plannen" : "Check-in invullen"}</button>
    </div>`;

    const cols = days.map(day => {
      const ci = byDate[day];
      const isToday = day === t;
      const status = ci?.status === "published" ? `<span class="pill ok">${icon("check", 12)}Klaar</span>`
        : ci?.status === "draft" ? `<span class="pill warn">Concept</span>`
        : day < t ? `<span class="pill">Leeg</span>` : "";
      const items = (ci?.items || []).slice().sort((a, b) => (a.blockNumber || 0) - (b.blockNumber || 0));
      return `<div class="card day ${isToday ? "today" : ""} ${ci ? "clickable" : ""}" ${ci ? `data-ci="${day}"` : ""}>
        <div class="day-h"><div><div class="w">${fmt(day, { weekday: "long" })}</div><div class="n">${parse(day).getDate()}</div></div>${status}</div>
        ${items.length ? `<div class="mini">${items.map(it => `<div><b>${it.blockNumber ?? ""}</b> ${esc(it.description || "")}${it.estimatedDuration ? ` <span class="faint">· ${mins(it.estimatedDuration)}</span>` : ""}</div>`).join("")}</div>` : ""}
        ${sessionsOn(day).map(x => `<div class="sess-chip" title="Inspiratiesessie">${icon("spark", 12)} ${esc(x.title)}${has(x.sessionTime) ? ` <span class="faint">${esc(String(x.sessionTime).slice(0, 5))}</span>` : ""}</div>`).join("")}
        ${ci?.yesterdayReflection ? `<div class="q">${esc(ci.yesterdayReflection)}</div>` : ""}
        ${!ci ? `<div class="empty" style="padding:18px 0;margin:auto 0;font-size:12.5px">${day > t ? "Nog niet gepland" : "Geen check-in"}</div>` : ""}
        ${ciActions(day) ? `<div class="day-f">${ciActions(day)}</div>` : ""}
      </div>`;
    }).join("");

    // Lijst met eerdere check-ins
    const recent = (d?.checkIns || []).filter(c => c.date < iso(start) || c.date > days[4]).slice(0, 6);
    const hist = recent.length ? `<section class="card">
      <div class="card-h"><h2>Eerdere check-ins</h2></div>
      <div class="list">${recent.map(c => `<div class="item clickable" data-ci="${c.date}"><div class="blk">${parse(c.date).getDate()}</div><div class="body"><div class="cap">${fmt(c.date, { weekday: "long", day: "numeric", month: "long" })}</div><div class="meta"><span>${(c.items || []).length} blokken</span><span>${c.status === "published" ? "Gepubliceerd" : "Concept"}</span></div></div>${icon("right", 16)}</div>`).join("")}</div>
    </section>` : "";

    return head + `<div class="week">${cols}</div>` + hist;
  }

  /* ---------- Check-out ---------- */

  const checkedOut = ci => has(ci.checkoutReflection) || (ci.items || []).some(it => it.actualProgress != null);

  function checkoutView() {
    const d = S.data.checkin;
    if (d?._error) return errorCard(d._error);
    const t = today();
    const list = Object.values(checkInsByDate())
      .filter(c => c.date <= t && c.status === "published")
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10);
    if (!list.length) {
      return `<div class="card"><div class="empty" style="padding:70px 16px"><div class="big">${icon("clock", 26)}</div>
        <h2 style="margin:0;color:var(--text);font-size:18px">Nog niets om af te sluiten</h2>
        <p style="margin:0;max-width:360px">Heb je een check-in ingevuld? Dan kijk je hier aan het eind van de dag terug op wat je hebt gedaan.</p></div></div>`;
    }
    const open = list.find(c => !checkedOut(c));
    const day = c => fmt(c.date, { weekday: "long", day: "numeric", month: "long" });
    const hero = open
      ? `<section class="card hero"><div><div class="eyebrow">${esc(day(open))}</div><h2>Hoe ging je dag?</h2>
          <p>Geef per taak aan hoeveel je hebt afgerond en kijk even terug op je dag.</p>
          <button class="btn primary" style="margin-top:14px" data-ciform="${open.date}" data-mode="checkout">${icon("check", 16)}Check-out invullen</button></div></section>`
      : `<section class="card hero"><div><h2>Alles is afgesloten</h2><p>Je hebt voor al je recente check-ins een check-out gedaan.</p></div></section>`;

    const cards = list.map(ci => {
      const items = byBlock(ci.items || []);
      const total = items.reduce((a, it) => a + (it.estimatedDuration || 0), 0);
      const done = items.reduce((a, it) => a + Math.round((it.estimatedDuration || 0) * (it.actualProgress || 0) / 100), 0);
      const finished = checkedOut(ci);
      return `<section class="card co-card">
        <div class="card-h"><h2 class="cap">${esc(day(ci))}</h2>
          ${finished ? `<span class="pill ok">${icon("check", 12)}Afgesloten</span>` : `<span class="pill warn"><i class="dot"></i>Nog te doen</span>`}
          <button class="btn sm ${finished ? "" : "primary"} more" data-ciform="${ci.date}" data-mode="checkout">${icon(finished ? "edit" : "check", 14)}${finished ? "Aanpassen" : "Check-out"}</button></div>
        <div class="co-rows">${items.map(it => `<div class="co-row"><span class="blk">${it.blockNumber ?? "•"}</span><span class="d" title="${esc(it.description)}">${esc(it.description)}</span>
          <div class="bar"><i style="width:${it.actualProgress || 0}%"></i></div><b>${it.actualProgress == null ? "open" : Math.round(it.actualProgress) + "%"}</b></div>`).join("")}</div>
        <div class="ci-total" style="margin:10px 0 0">${finished ? `Afgerond: ${mins(done)} van ${mins(total)}` : `${mins(total)} gepland`}</div>
        ${has(ci.checkoutReflection) ? `<p class="prose muted" style="margin:8px 0 0;font-size:13px">${esc(ci.checkoutReflection)}</p>` : ""}
      </section>`;
    }).join("");
    return hero + `<div class="grid cols-auto">${cards}</div>`;
  }

  function checkinDetail(date) {
    const ci = checkInsByDate()[date];
    if (!ci) return "";
    const labels = {};
    for (const s of S.data.checkin?.checkInSettings || []) if (!labels[s.fieldKey]) labels[s.fieldKey] = s.customLabel || s.fieldName;
    const fields = Object.keys(labels).length ? Object.keys(labels) : ["yesterday_reflection", "learnings_or_results", "today_items", "help_or_obstacles", "success_criteria"];
    const qa = fields.map(k => {
      if (k === "today_items") {
        const items = (ci.items || []).slice().sort((a, b) => (a.blockNumber || 0) - (b.blockNumber || 0));
        return `<div><dt>${esc(labels[k] || "Planning")}</dt><dd>${items.length ? `<ul class="list">${items.map(itemRow).join("")}</ul>` : `<span class="faint">Niets ingevuld</span>`}</dd></div>`;
      }
      const v = ci[camel(k)];
      return `<div><dt>${esc(labels[k] || k)}</dt><dd>${has(v) ? `<p class="prose">${esc(v)}</p>` : `<span class="faint">Niet ingevuld</span>`}</dd></div>`;
    }).join("");
    const extra = has(ci.checkoutReflection) ? `<div><dt>Check-out</dt><dd><p class="prose">${esc(ci.checkoutReflection)}</p></dd></div>` : "";
    return drawer(fmt(date, { weekday: "long", day: "numeric", month: "long" }),
      `<dl class="qa">${qa}${extra}</dl>`, ciActions(date));
  }

  /* ---------- Check-in invullen ---------- */

  // De knoppen die bij een dag horen: plannen of invullen kan vanaf vandaag,
  // een check-out alleen voor een ingevulde check-in van vandaag of eerder
  function ciActions(date) {
    const ci = checkInsByDate()[date];
    const t = today();
    const out = [];
    if (date >= t && date <= lastPlanDate()) {
      out.push(`<button class="btn sm ${date === t && !ci ? "primary" : ""}" data-ciform="${date}">${icon(ci ? "edit" : "plus", 14)}${ci ? "Bewerken" : date === t ? "Check-in" : "Plannen"}</button>`);
    }
    if (date <= t && ci?.status === "published") {
      out.push(`<button class="btn sm" data-ciform="${date}" data-mode="checkout">${icon("check", 14)}Check-out</button>`);
    }
    return out.join("");
  }

  function lastPlanDate() {
    const sunday = addDays(monday(new Date()), 6);
    return iso(addDays(sunday, S.data.checkin?.metadata?.maxCheckInDaysAhead ?? 21));
  }

  function nextSchoolDay() {
    let d = new Date();
    while (isWeekend(d)) d = addDays(d, 1);
    return iso(d);
  }

  const CI_DEFAULT_FIELDS = [
    ["yesterday_reflection", "Wat heb je de laatste schooldag gedaan?"],
    ["learnings_or_results", "Wat heb je geleerd of welk resultaat heb je behaald?"],
    ["today_items", "Wat ga je vandaag doen?"],
    ["help_or_obstacles", "Heb je hulp nodig of verwacht je obstakels?"],
    ["success_criteria", "Wanneer is je dag geslaagd?"]
  ].map(([fieldKey, fieldName], i) => ({ fieldKey, fieldName, fieldOrder: i + 1, isRequired: true, minCount: 1 }));

  // De vragen zoals de school ze heeft ingesteld (elke vraag komt soms dubbel mee)
  function ciFields() {
    const map = {};
    for (const s of S.data.checkin?.checkInSettings || []) {
      if (s.appliesTo && s.appliesTo !== "check_in") continue;
      if (!map[s.fieldKey]) map[s.fieldKey] = s;
    }
    const list = Object.values(map).filter(s => s.isVisible !== false).sort((a, b) => a.fieldOrder - b.fieldOrder);
    return list.length ? list : CI_DEFAULT_FIELDS;
  }
  const fieldLabel = s => s.customLabel || s.fieldName;

  function plannable() {
    const all = S.data.checkin?.challenges || S.data.challenges?.challenges || [];
    return all.filter(c => !has(c.endChallengeDate) && (c.ownerId === S.uid || (c.collaborators || []).includes(S.uid)));
  }

  function phaseProgress(c) {
    const ph = phaseOf(c);
    return { phaseId: ph.idx + 1, label: ph.label, now: Math.round([c.preparationProgress, c.executionProgress, c.evaluationProgress][ph.idx] || 0) };
  }

  function openCiForm(date, mode) {
    const ci = checkInsByDate()[date];
    const chs = S.data.checkin?.challenges || [];
    const nowOf = id => { const c = chs.find(x => x.challengeId === id); return c ? phaseProgress(c).now : 0; };
    S.ui.form = {
      v: 0, date, status: ci?.status || null,
      mode: mode || (date > today() ? "plan" : "checkin"),
      fields: {
        yesterdayReflection: ci?.yesterdayReflection || "",
        learningsOrResults: ci?.learningsOrResults || "",
        helpOrObstacles: ci?.helpOrObstacles || "",
        successCriteria: ci?.successCriteria || ""
      },
      // Zelfde vorm als het formulier van MyLearnQ ze verstuurt
      items: (ci?.items || []).map(b => ({
        itemId: b.itemId,
        description: b.description,
        estimatedDuration: b.estimatedDuration ?? 0,
        challengeId: b.challengeId || null,
        challengePhaseId: b.challengePhaseId ?? undefined,
        targetProgress: b.challengeId ? b.targetProgress ?? nowOf(b.challengeId) : undefined,
        actualProgress: b.actualProgress ?? null,
        subjectId: b.subjectId || null,
        blockNumber: b.blockNumber ?? null
      })),
      progress: Object.fromEntries((ci?.items || []).map(b => [b.itemId, b.actualProgress ?? 0])),
      checkout: ci?.checkoutReflection || "",
      add: null, error: "", saving: false, dirty: false
    };
    if (S.ui.form.mode !== "checkout" && !S.ui.form.items.length) S.ui.form.add = newTask();
    if (!S.data.checkin) ensure("checkin");
    S.ui.drawer = { type: "ciForm" };
    render();
  }

  function newTask(kind) {
    const chs = plannable();
    return { kind: kind || (chs.length ? "challenge" : "task"), challengeId: null, target: 0, block: null, description: "", duration: 0, editing: null };
  }

  // Aantal werkblokken per dag volgens de school, zonder het 4e blok als dat in de instellingen uit staat
  function blockCount() {
    const n = S.data.checkin?.workBlocksPerDay || 4;
    return S.settings.block4 ? n : Math.min(n, 3);
  }

  function ciFormDrawer() {
    const f = S.ui.form;
    if (!f) return "";
    if (!S.data.checkin) return drawer("Check-in", `<div class="loader" style="height:200px"><div class="spin"></div></div>`);
    const titles = { plan: "Taken plannen", checkin: "Check-in", checkout: "Check-out" };
    const save = { plan: "Taken opslaan", checkin: "Check-in opslaan", checkout: "Check-out opslaan" };
    const body = (f.mode === "checkout" ? checkoutBody(f) : checkinBody(f)) + `
      <div class="form-foot">
        ${f.error ? `<p class="err">${esc(f.error)}</p>` : ""}
        <div class="btns">
          <button class="btn ghost" data-act="closeDrawer">Annuleren</button>
          ${f.mode === "checkin" ? `<button class="btn" data-act="ciDraft" ${f.saving ? "disabled" : ""}>Concept opslaan</button>` : ""}
          <button class="btn primary" data-act="ciSave" ${f.saving ? "disabled" : ""}>${f.saving ? "Bezig met opslaan" : save[f.mode]}</button>
        </div>
      </div>`;
    return drawer(`${titles[f.mode]}, ${fmt(f.date, { weekday: "long", day: "numeric", month: "long" })}`, body);
  }

  function checkinBody(f) {
    const fields = ciFields();
    const parts = fields.map(s => {
      if (s.fieldKey === "today_items") return itemsSection(f, f.mode === "plan" ? "Wat ga je doen?" : fieldLabel(s));
      const k = camel(s.fieldKey);
      if (!(k in f.fields)) return "";
      // Bij plannen voor een latere dag mogen de vragen nog leeg blijven, net als op de site
      const req = s.isRequired && f.mode !== "plan";
      return `<div class="field"><label for="cif-${k}">${esc(fieldLabel(s))}${req ? ` <span class="req">*</span>` : ""}</label>
        <textarea id="cif-${k}" data-cif="${k}" rows="3">${esc(f.fields[k])}</textarea></div>`;
    });
    if (!fields.some(s => s.fieldKey === "today_items")) parts.push(itemsSection(f, "Wat ga je doen?"));
    const intro = f.mode === "plan" ? `<p class="note" style="margin:0 0 16px">Je plant vooruit. De taken zijn verplicht, de vragen mag je ook op de dag zelf invullen.</p>` : "";
    return intro + parts.join("");
  }

  const byBlock = items => items.slice().sort((a, b) => (a.blockNumber ?? 99) - (b.blockNumber ?? 99));

  function itemsSection(f, title) {
    const items = byBlock(f.items);
    const total = items.reduce((a, it) => a + (it.estimatedDuration || 0), 0);
    const rows = items.map(it => {
      const ct = it.challengeId ? challengeTitle(it.challengeId) : null;
      return `<li class="item"><div class="blk">${it.blockNumber ?? "•"}</div>
        <div class="body"><div>${esc(it.description)}</div>
          <div class="meta">${it.estimatedDuration ? `<span>${icon("clock", 13)} ${mins(it.estimatedDuration)}</span>` : ""}${ct ? `<span>${icon("target", 13)} ${esc(ct)}</span>` : `<span>Eigen taak</span>`}${it.challengeId && it.targetProgress != null ? `<span>Doel ${Math.round(it.targetProgress)}%</span>` : ""}</div></div>
        <button class="btn ghost icon" data-ciitem="${it.itemId}" title="Wijzigen">${icon("edit", 15)}</button>
        <button class="btn ghost icon" data-cidel="${it.itemId}" title="Verwijderen">${icon("x", 15)}</button></li>`;
    }).join("");
    return `<div class="field"><label>${esc(title)} <span class="req">*</span></label>
      ${items.length ? `<ul class="list ci-items">${rows}</ul><div class="ci-total">Totaal ${mins(total)} gepland</div>` : ""}
      ${f.add ? taskEditor(f.add) : `<button class="btn add-task" data-act="ciAdd">${icon("plus", 15)}Taak toevoegen</button>`}
    </div>`;
  }

  function taskEditor(a) {
    const chs = plannable();
    const blocks = blockCount();
    const sel = chs.find(c => c.challengeId === a.challengeId);
    const pp = sel && phaseProgress(sel);
    return `<div class="adder">
      <div class="seg full">
        <button data-cikind="challenge" class="${a.kind === "challenge" ? "active" : ""}">${icon("target", 14)} Voor een challenge</button>
        <button data-cikind="task" class="${a.kind === "task" ? "active" : ""}">${icon("check", 14)} Eigen taak</button>
      </div>
      ${a.kind === "challenge" ? (chs.length
        ? `<div class="sub-field"><label>Welke challenge?</label><div class="pick">${chs.map(c => `<button class="${c.challengeId === a.challengeId ? "on" : ""}" data-cich="${c.challengeId}"><b>${esc(c.title)}</b><span>${phaseOf(c).label}</span></button>`).join("")}</div></div>`
        : `<p class="note">Je hebt geen open challenges. Kies een eigen taak.</p>`) : ""}
      ${pp ? `<div class="sub-field"><label>Hoe ver wil je komen met de ${pp.label.toLowerCase()}?</label>
        <div class="goal"><input type="range" min="${pp.now}" max="100" step="5" value="${a.target}" data-cia="target"><b class="goal-v">${a.target}%</b></div>
        <small>Nu op ${pp.now}%</small></div>` : ""}
      <div class="sub-field"><label for="cia-desc">Wat ga je doen?</label>
        <textarea id="cia-desc" data-cia="description" rows="2" placeholder="Bijvoorbeeld: interviewvragen uitwerken">${esc(a.description)}</textarea></div>
      <div class="sub-field"><label>Hoe lang ben je ermee bezig?</label>
        <div class="chips-row">${[15, 30, 45, 60, 90, 120].map(m => `<button class="chip-b ${a.duration === m ? "on" : ""}" data-cidur="${m}">${mins(m)}</button>`).join("")}
          <label class="mini-num"><input type="number" min="5" max="480" step="5" value="${a.duration || ""}" data-cia="duration" placeholder="anders">min</label></div></div>
      <div class="sub-field"><label>In welk blok?</label>
        <div class="chips-row">${Array.from({ length: blocks }, (_, i) => i + 1).map(b => `<button class="chip-b ${a.block === b ? "on" : ""}" data-ciblock="${b}">Blok ${b}</button>`).join("")}</div></div>
      <div class="btns">
        ${S.ui.form.items.length || a.editing ? `<button class="btn ghost" data-act="ciCancelAdd">Annuleren</button>` : ""}
        <button class="btn primary" data-act="ciAddItem">${icon(a.editing ? "check" : "plus", 15)}${a.editing ? "Wijziging bewaren" : "Taak toevoegen"}</button>
      </div>
    </div>`;
  }

  function checkoutBody(f) {
    const items = byBlock(f.items);
    if (!items.length) return `<p class="note">Er staan geen taken in deze check-in.</p>`;
    const rows = items.map(it => {
      const ct = it.challengeId ? challengeTitle(it.challengeId) : null;
      const p = f.progress[it.itemId] ?? 0;
      return `<div class="co-item"><div><b>${esc(it.description)}</b>
          <div class="meta">${it.estimatedDuration ? `<span>${icon("clock", 13)} ${mins(it.estimatedDuration)}</span>` : ""}${ct ? `<span>${icon("target", 13)} ${esc(ct)}</span>` : ""}</div></div>
        <div class="goal"><input type="range" min="0" max="100" step="10" value="${p}" data-cip="${it.itemId}"><b class="goal-v">${p}%</b></div></div>`;
    }).join("");
    return `<div class="field"><label>Hoeveel heb je afgerond?</label>${rows}<div class="ci-total co-total">${checkoutTotal(f)}</div></div>
      <div class="field"><label for="cif-checkout">Hoe ging het? <span class="faint">(niet verplicht)</span></label>
        <textarea id="cif-checkout" data-cif="__checkout" rows="3">${esc(f.checkout)}</textarea></div>`;
  }

  function checkoutTotal(f) {
    const total = f.items.reduce((a, it) => a + (it.estimatedDuration || 0), 0);
    const done = f.items.reduce((a, it) => a + Math.round((it.estimatedDuration || 0) * (f.progress[it.itemId] ?? 0) / 100), 0);
    return `Afgerond: ${mins(done)} van ${mins(total)}`;
  }

  function bumpForm() { S.ui.form.v++; render(); }

  function addTask() {
    const f = S.ui.form, a = f.add;
    if (!a) return true;
    const sel = plannable().find(c => c.challengeId === a.challengeId);
    if (a.kind === "challenge" && !sel) return fail("Kies eerst een challenge.");
    if (!a.description.trim()) return fail("Schrijf op wat je gaat doen.");
    if (!(a.duration > 0)) return fail("Kies hoe lang je ermee bezig bent.");
    if (!a.block || a.block > blockCount()) return fail("Kies in welk blok je dit doet.");
    const pp = sel && phaseProgress(sel);
    const item = {
      itemId: a.editing ?? Date.now(),
      description: a.description.trim(),
      estimatedDuration: a.duration,
      challengeId: sel ? sel.challengeId : null,
      challengePhaseId: pp ? pp.phaseId : undefined,
      targetProgress: pp ? Math.max(pp.now, a.target) : undefined,
      actualProgress: null,
      subjectId: null,
      blockNumber: a.block
    };
    f.items = a.editing ? f.items.map(x => x.itemId === a.editing ? { ...x, ...item } : x) : [...f.items, item];
    f.add = null;
    f.error = "";
    f.dirty = true;
    return true;
  }

  function fail(msg) { S.ui.form.error = msg; bumpForm(); return false; }

  // Zelfde acties als het formulier van MyLearnQ zelf (SvelteKit form actions)
  async function postAction(name, fields, path = `/checkin/${S.uid}`) {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.append(k, typeof v === "string" ? v : JSON.stringify(v));
    const r = await fetch(`${path}?/${name}`, {
      method: "POST", body: fd, credentials: "same-origin",
      headers: { accept: "application/json", "x-sveltekit-action": "true" }
    });
    let j = null;
    try { j = await r.json(); } catch (e) {}
    if (j?.type === "redirect") {
      if (/^\/(login|auth)/.test(j.location || "")) throw new AuthError(j.location);
      return j;
    }
    if (!r.ok || j?.type !== "success") throw new Error(actionError(j) || "Opslaan mislukt (" + r.status + ")");
    return j;
  }

  // JSON naar de eigen API van de site, zoals de site dat zelf ook doet
  async function apiJson(url, method, body) {
    const r = await fetch(url, {
      method, credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 401) throw new AuthError("/login");
    let j = null;
    try { j = await r.json(); } catch (e) {}
    if (!r.ok || j?.success === false) throw new Error(j?.error || j?.message || "Dat lukte niet (" + r.status + ")");
    return j;
  }

  function actionError(j) {
    if (!j) return "";
    if (j.error?.message) return j.error.message;
    if (typeof j.data === "string") {
      try { const d = decode(JSON.parse(j.data)); return d?.error || d?.message || ""; } catch (e) {}
    }
    return "";
  }

  async function saveCiForm(draft) {
    const f = S.ui.form;
    if (!f || f.saving) return;
    // Een ingevulde maar nog niet toegevoegde taak telt gewoon mee
    if (f.add && (f.add.description.trim() || f.add.duration) && !addTask()) return;
    const base = { userId: S.uid, date: f.date };
    let action, fields;
    if (f.mode === "checkout") {
      action = "saveCheckout";
      fields = { ...base, checkoutReflection: f.checkout, taskProgress: f.progress };
    } else {
      if (!draft) {
        const missing = [];
        for (const s of ciFields()) {
          if (!s.isRequired) continue;
          if (s.fieldKey === "today_items") { if (f.items.length < (s.minCount || 1)) missing.push("minstens " + (s.minCount || 1) + " taak"); continue; }
          if (f.mode === "plan") continue;
          const k = camel(s.fieldKey);
          if (k in f.fields && !f.fields[k].trim()) missing.push(fieldLabel(s).replace(/\?$/, "").toLowerCase());
        }
        if (missing.length) return fail("Vul nog in: " + missing.join(", ") + ".");
      }
      action = draft ? "saveDraft" : "saveCheckIn";
      fields = { ...base, ...f.fields, todayItems: f.items };
      if (draft) fields.status = f.status === "published" && f.items.length ? "published" : "draft";
    }
    f.saving = true;
    f.error = "";
    bumpForm();
    try {
      await postAction(action, fields);
      S.ui.form = null;
      S.ui.drawer = null;
      await ensure("checkin", true);
      if (S.data.challenges) ensure("challenges", true);
      toast(f.mode === "checkout" ? "Check-out opgeslagen" : draft ? "Concept opgeslagen" : f.mode === "plan" ? "Taken opgeslagen" : "Check-in opgeslagen");
    } catch (e) {
      if (e instanceof AuthError) { S.error = "auth"; return render(); }
      f.saving = false;
      fail(e.message || "Opslaan mislukt");
    }
  }

  function ciFormClick(ds) {
    const f = S.ui.form;
    if (!f) return;
    if (ds.cikind) { f.add.kind = ds.cikind; if (ds.cikind === "task") f.add.challengeId = null; return bumpForm(); }
    if (ds.cich) {
      const c = plannable().find(x => x.challengeId === Number(ds.cich));
      f.add.challengeId = c.challengeId;
      const now = phaseProgress(c).now;
      f.add.target = Math.min(100, Math.ceil((now + 1) / 10) * 10);
      return bumpForm();
    }
    if (ds.cidur) { f.add.duration = Number(ds.cidur); return bumpForm(); }
    if (ds.ciblock) { const b = Number(ds.ciblock); f.add.block = f.add.block === b ? null : b; return bumpForm(); }
    if (ds.cidel) { f.items = f.items.filter(x => x.itemId !== Number(ds.cidel)); f.dirty = true; return bumpForm(); }
    if (ds.ciitem) {
      const it = f.items.find(x => x.itemId === Number(ds.ciitem));
      f.add = { kind: it.challengeId ? "challenge" : "task", challengeId: it.challengeId, target: Math.round(it.targetProgress ?? 0), block: it.blockNumber, description: it.description, duration: it.estimatedDuration, editing: it.itemId };
      return bumpForm();
    }
  }

  /* ---------- Challenges ---------- */

  function challengesView() {
    const d = S.data.challenges;
    if (d?._error) return errorCard(d._error);
    const all = d?.challenges || [];
    const active = all.filter(c => !has(c.endChallengeDate));
    const done = all.filter(c => has(c.endChallengeDate));
    const f = S.ui.chFilter;
    const q = S.ui.chQuery.trim().toLowerCase();
    let list = f === "active" ? active : f === "done" ? done : all;
    if (q) list = list.filter(c => [c.title, c.learningQuestion, c.pitch].some(t => String(t || "").toLowerCase().includes(q)));
    const full = (d?.openChallengesCount ?? 0) >= (d?.maxOpenChallenges ?? 99);

    const head = `<div class="toolbar">
      <div class="seg">
        <button data-chf="active" class="${f === "active" ? "active" : ""}">Actief<span class="n">${active.length}</span></button>
        <button data-chf="done" class="${f === "done" ? "active" : ""}">Afgerond<span class="n">${done.length}</span></button>
        <button data-chf="all" class="${f === "all" ? "active" : ""}">Alles<span class="n">${all.length}</span></button>
      </div>
      <label class="input">${icon("search", 16)}<input id="chq" placeholder="Zoek in challenges" value="${esc(S.ui.chQuery)}"></label>
      <div class="grow"></div>
      <span class="muted" style="font-size:12.5px">${d?.openChallengesCount ?? active.length} van ${d?.maxOpenChallenges ?? "?"} open</span>
      <button class="btn primary" data-act="chNew" ${full ? 'title="Je hebt het maximum aantal open challenges bereikt"' : ""}>${icon("plus", 16)}Nieuwe challenge</button>
    </div>`;

    if (!list.length) return head + `<div class="card"><div class="empty"><div class="big">${icon("target", 26)}</div>${q ? "Geen challenges gevonden." : "Nog geen challenges in deze lijst."}</div></div>`;
    return head + `<div class="grid cols-auto">${list.map(challengeCard).join("")}</div>`;
  }

  function challengeCard(c) {
    const ph = phaseOf(c);
    const ppl = people();
    const wm = worldMap();
    const end = has(c.endChallengeDate) ? parse(c.endChallengeDate) : new Date();
    const total = daysBetween(c.startPreparationDate, end) + 1;
    const owner = c.ownerId === S.uid ? "Jij" : (ppl[c.ownerId] || "Onbekend");
    const collabs = (c.collaborators || []).map(id => ppl[id] || "?");
    return `<article class="card ch clickable" data-ch="${c.challengeId}">
      <div style="display:flex;gap:10px;align-items:flex-start">
        <h3 style="flex:1">${esc(c.title)}</h3>
        <span class="pill ${ph.idx === 3 ? "ok" : "acc"}">${ph.label}</span>
      </div>
      ${has(c.learningQuestion) ? `<p class="lq">${esc(c.learningQuestion)}</p>` : `<p class="lq faint">Nog geen leervraag</p>`}
      ${ph.idx < 3 ? stepper(c, true) : ""}
      ${(c.worlds || []).length ? `<div class="chips">${c.worlds.map(id => `<span class="chip" style="--c:${WORLD_COLORS[id] || "#888"}">${esc(wm[id]?.shortName || "Wereld")}</span>`).join("")}</div>` : ""}
      <div class="foot">
        <div class="faces">${[owner === "Jij" ? S.user?.name : ppl[c.ownerId], ...collabs].filter(Boolean).slice(0, 4).map(n => `<i style="--h:${hue(n)}" title="${esc(n)}">${esc(initials(n))}</i>`).join("")}</div>
        <span>${owner === "Jij" ? "Van jou" : "Van " + esc(firstName(owner))}</span>
        <span style="margin-left:auto">${icon("clock", 13)} ${total} dagen</span>
        ${has(c.scheduledPresentationDate) && ph.idx < 3 ? `<span class="pill warn">${icon("flag", 12)}${fmt(c.scheduledPresentationDate, { weekday: "short", day: "numeric", month: "short" })}</span>` : ""}
      </div>
    </article>`;
  }

  // Knoppen die de site per fase toont: afronden aanvragen, presentatie aanvragen, verwijderen
  function challengeButtons(c, ph) {
    const busy = S.ui.chBusy ? "disabled" : "";
    const b = [];
    if (ph.idx === 1) b.push(`<button class="btn" data-act="chComplete" data-id="${c.challengeId}" ${busy}>${icon("check", 16)}Afronden aanvragen</button>`);
    if (ph.idx === 2 && !has(c.scheduledPresentationDate)) b.push(`<button class="btn" data-act="chPresent" data-id="${c.challengeId}" ${busy}>${icon("flag", 16)}Presentatie aanvragen</button>`);
    if (c.ownerId === S.uid && ph.idx < 3) b.push(`<button class="btn ghost icon" data-act="chDelete" data-id="${c.challengeId}" title="Challenge verwijderen" ${busy}>${icon("trash", 16)}</button>`);
    return b.join("");
  }

  function challengeDetail() {
    const c = (S.data.challenges?.challenges || []).find(x => x.challengeId === S.ui.chDetail);
    if (!c) { S.ui.chDetail = null; return challengesView(); }
    const ph = phaseOf(c);
    const ppl = people();
    const pm = perspectiveMap();
    const wm = worldMap();
    const planned = S.data.checkin?.plannedMinutesByChallenge?.[c.challengeId];
    const t = d => has(d) ? fmt(d, { day: "numeric", month: "short" }) : "Nog niet";
    const phases = [
      ["Voorbereiding", c.startPreparationDate, 0],
      ["Uitvoering", c.startExecutionDate, 1],
      ["Evaluatie", c.startEvaluationDate, 2],
      ["Afgerond", c.endChallengeDate, 3]
    ];

    return `
      <div class="toolbar"><button class="btn ghost" data-act="chBack">${icon("left", 16)}Terug naar challenges</button><div class="grow"></div>
        ${challengeButtons(c, ph)}
        <button class="btn primary" data-act="chEdit" data-id="${c.challengeId}">${icon("edit", 16)}Bewerken</button></div>
      <section class="card">
        <div class="detail-h"><div style="flex:1">
          <span class="pill ${ph.idx === 3 ? "ok" : "acc"}">${ph.label}</span>
          <h2 style="margin-top:10px">${esc(c.title)}</h2>
          <p class="muted" style="margin:6px 0 0">Gemaakt door ${c.ownerId === S.uid ? "jou" : esc(ppl[c.ownerId] || "onbekend")} op ${fmt(c.creationDate, { day: "numeric", month: "long", year: "numeric" })}</p>
        </div></div>
        <div class="timeline" style="margin-top:18px">${phases.map(([l, d, i]) => `<div class="${ph.idx === i ? "on" : ""}"><b>${l}</b><span>${t(d)}</span>${i < 3 ? `<div class="bar" style="margin-top:8px"><i style="width:${ph.idx > i ? 100 : ph.idx === i ? ph.progress : 0}%"></i></div>` : ""}</div>`).join("")}</div>
      </section>
      <div class="grid dash">
        <div class="w-8" style="display:flex;flex-direction:column;gap:var(--gap)">
          ${has(c.learningQuestion) ? `<section class="card"><div class="card-h"><h2>Leervraag</h2></div><p class="prose" style="font-size:16px">${esc(c.learningQuestion)}</p></section>` : ""}
          ${has(c.pitch) ? `<section class="card"><div class="card-h"><h2>Pitch</h2></div><p class="prose">${esc(c.pitch)}</p></section>` : ""}
          ${(c.subQuestions || []).length ? `<section class="card"><div class="card-h"><h2>Deelvragen</h2><span class="pill more">${c.subQuestions.length}</span></div>
            <ul class="list">${c.subQuestions.map((q, i) => { const p = q.sourceId ? pm[q.sourceId] : null; return `<li class="item"><div class="blk">${i + 1}</div><div class="body">${esc(q.text)}${p ? `<div class="meta"><span class="chip" style="--c:${p.color}">${esc(p.title)}</span></div>` : ""}</div></li>`; }).join("")}</ul></section>` : ""}
        </div>
        <div class="w-4" style="display:flex;flex-direction:column;gap:var(--gap)">
          <section class="card"><div class="card-h"><h2>Details</h2></div>
            <div class="kv">
              <div class="row"><span class="muted">Totaal</span><b>${daysBetween(c.startPreparationDate, has(c.endChallengeDate) ? parse(c.endChallengeDate) : new Date()) + 1} dagen</b></div>
              ${planned ? `<div class="row"><span class="muted">Gepland in check-ins</span><b>${mins(planned)}</b></div>` : ""}
              ${has(c.scheduledPresentationDate) ? `<div class="row"><span class="muted">Presentatie</span><b>${fmt(c.scheduledPresentationDate, { weekday: "short", day: "numeric", month: "short" })}</b></div>` : ""}
              ${c.timeBudgetHours ? `<div class="row"><span class="muted">Tijdsbudget</span><b>${c.timeBudgetHours} uur</b></div>` : ""}
              <div class="row"><span class="muted">Schooljaar</span><b>${esc(c.schoolYear || "")}</b></div>
            </div></section>
          ${(c.collaborators || []).length ? `<section class="card"><div class="card-h"><h2>Deelnemers</h2></div>
            <div class="list">${c.collaborators.map(id => { const n = ppl[id] || "Onbekend"; return `<div class="row" style="justify-content:flex-start"><div class="faces"><i style="--h:${hue(n)}">${esc(initials(n))}</i></div>${esc(n)}</div>`; }).join("")}</div></section>` : ""}
          ${(c.worlds || []).length || (c.perspectives || []).length ? `<section class="card"><div class="card-h"><h2>Werelden en vensters</h2></div>
            <div class="chips">${(c.worlds || []).map(id => `<span class="chip" style="--c:${WORLD_COLORS[id] || "#888"}">${esc(wm[id]?.name || "Wereld")}</span>`).join("")}</div>
            <div class="chips" style="margin-top:8px">${(c.perspectives || []).map(id => pm[id] ? `<span class="chip" style="--c:${pm[id].color}">${esc(pm[id].title)}</span>` : "").join("")}</div></section>` : ""}
        </div>
      </div>`;
  }

  /* ---------- Ideeën ---------- */

  function notesView() {
    const d = S.data.notes;
    if (d?._error) return errorCard(d._error);
    const notes = d?.notes || [];
    const head = `<div class="toolbar"><div class="grow"></div><button class="btn primary" data-act="noteNew">${icon("plus", 16)}Nieuw idee</button></div>`;
    if (!notes.length) {
      return head + `<div class="card"><div class="empty" style="padding:70px 16px"><div class="big">${icon("book", 26)}</div>
        <h2 style="margin:0;color:var(--text);font-size:18px">Nog geen ideeën</h2>
        <p style="margin:0;max-width:340px">Schrijf hier ideeën op voor toekomstige challenges, zodat je ze niet vergeet.</p>
        <button class="btn primary" data-act="noteNew">${icon("plus", 16)}Eerste idee toevoegen</button></div></div>`;
    }
    // Het precieze formaat van een notitie is onbekend, dus we kiezen de meest logische velden
    const pick = (n, ks) => { for (const k of ks) if (has(n[k])) return n[k]; return ""; };
    return head + `<div class="grid cols-auto">${notes.map(n => `
      <article class="card ch clickable note" data-note="${n.noteId}" style="--c:${NOTE_COLORS[n.color] || NOTE_COLORS.yellow}">
        ${has(pick(n, ["title", "name", "subject"])) ? `<h3>${esc(pick(n, ["title", "name", "subject"]))}</h3>` : ""}
        <p class="lq" style="-webkit-line-clamp:7">${esc(pick(n, ["content", "description", "text", "body"])) || `<span class="faint">Leeg briefje</span>`}</p>
        <div class="foot">${has(n.updatedAt || n.createdAt || n.creationDate) ? `<span>${fmt(n.updatedAt || n.createdAt || n.creationDate, { day: "numeric", month: "short", year: "numeric" })}</span>` : ""}</div>
      </article>`).join("")}</div>`;
  }

  /* ---------- Groei ---------- */

  function growthView() {
    const d = S.data.growth;
    if (d?._error) return errorCard(d._error);
    const cv = d?.coreValueScores || [];
    const dist = d?.worldDistribution;

    const intro = `<section class="card hero">
      <div><div class="eyebrow">${esc(d?.intro?.title || "Mijn jaar in beeld")}</div>
        <h2>${d?.latestEntry ? "Jouw groei" : "Nog geen reflectie"}</h2>
        <p>${esc(d?.intro?.description || "")}</p>
        ${showReflection() ? `<button class="btn primary" style="margin-top:14px" data-nav="reflection">${icon("edit", 16)}${d?.latestEntry ? "Reflectie bekijken" : "Reflectie invullen"}</button>` : ""}
      </div>
      <div class="stats">
        <div class="stat"><b>${d?.challengeCount ?? 0}</b><span>Challenges</span></div>
        ${!S.settings.hideSessions && d?.sessionAttendance ? `<div class="stat"><b>${d.sessionAttendance.attended}<small class="faint" style="font-size:14px">/${d.sessionAttendance.total}</small></b><span>Sessies</span></div>` : ""}
        ${dist?.favorite ? `<div class="stat"><b style="font-size:17px;padding:4px 0">${esc(dist.favorite.shortName)}</b><span>Favoriete wereld</span></div>` : ""}
      </div>
    </section>`;

    const cards = cv.map(c => {
      return `<section class="card" style="display:flex;gap:16px;align-items:flex-start">
        <div class="score"><b>${(c.studentScore || 0).toFixed(1)}</b><span>/5</span></div>
        <div style="flex:1;min-width:0"><h3 style="margin:2px 0 2px;font-size:16px">${esc(c.title)}</h3>
          <p class="muted" style="margin:0 0 10px;font-size:13px">${esc(c.subtitle || "")}</p>
          <div class="chips">${(c.skillKeys || []).map(s => `<span class="chip">${esc(s)}</span>`).join("")}</div>
          ${c.coachScore != null ? `<p class="muted" style="margin:10px 0 0;font-size:12.5px">Coach: <b style="color:var(--text)">${Number(c.coachScore).toFixed(1)}</b></p>` : ""}
        </div>
      </section>`;
    }).join("");

    const worlds = dist?.worlds?.length ? `<section class="card">
      <div class="card-h"><h2>Verdeling over werelden</h2></div>
      <div class="donut-row">${donut(dist)}
        <div class="legend">${dist.worlds.map(w => `<div style="--c:${WORLD_COLORS[w.worldId] || "#888"}"><i></i>${esc(w.name)}<span>${w.count}</span></div>`).join("")}</div></div>
    </section>` : "";

    const notes = (d?.coachNotes || []).length ? `<section class="card"><div class="card-h"><h2>Notities van je coach</h2></div>
      <div class="list">${d.coachNotes.map(n => `<div class="item"><div class="body">${esc(n.content || n.text || n.note || "")}</div></div>`).join("")}</div></section>` : "";

    return intro + (cards ? `<div class="grid cols-auto">${cards}</div>` : "") + `<div class="grid dash"><div class="w-7">${worlds}</div><div class="w-5">${notes}</div></div>`;
  }

  /* ---------- Inspiratiesessies ---------- */

  // Sessies waarvoor je bent aangemeld op een dag, uit de check-in of de sessiepagina
  function sessionsOn(day) {
    if (!showSessions()) return [];
    const list = S.data.checkin?.registeredSessions || (S.data.sessions?.sessions || []).filter(x => x.isRegistered);
    const byDate = S.data.checkin?.sessionsByDate || {};
    return list
      .map(x => ({ ...x, ...(x.session || {}) }))
      .filter(x => x.sessionDate === day)
      .map(x => {
        const named = byDate[day];
        const title = x.title || x.sessionTitle || (typeof named === "string" ? named : named?.title || named?.[0]?.title) || "Inspiratiesessie";
        return { ...x, title };
      });
  }

  const sessionWhen = x => `${fmt(x.sessionDate, { weekday: "long", day: "numeric", month: "long" })}${has(x.sessionTime) ? ", " + String(x.sessionTime).slice(0, 5) : ""}`;
  const sessionOrder = (a, b) => (a.sessionDate + (a.sessionTime || "")).localeCompare(b.sessionDate + (b.sessionTime || ""));

  function sessionStatus(x) {
    if (x.isRegistered && x.isPast) return x.canReflect && !x.reflectionAnswers ? `<span class="pill warn"><i class="dot"></i>Reflectie invullen</span>` : `<span class="pill ok">${icon("check", 12)}Bijgewoond</span>`;
    if (x.isRegistered) return `<span class="pill ok">${icon("check", 12)}Aangemeld</span>`;
    if (x.isPast) return `<span class="pill">Geweest</span>`;
    if (x.maxParticipants && x.registrationCount >= x.maxParticipants) return `<span class="pill bad">Vol</span>`;
    return x.canRegister ? `<span class="pill acc">Aanmelden kan</span>` : "";
  }

  function sessionsView() {
    const d = S.data.sessions;
    if (d?._error) return errorCard(d._error);
    const all = (d?.sessions || []).slice().sort(sessionOrder);
    const upcoming = all.filter(x => !x.isPast);
    const mine = all.filter(x => x.isRegistered);
    const past = all.filter(x => x.isPast).reverse();
    const f = S.ui.sessFilter || "upcoming";
    const list = f === "mine" ? mine : f === "past" ? past : upcoming;

    const head = `<div class="toolbar">
      <div class="seg">
        <button data-sessf="upcoming" class="${f === "upcoming" ? "active" : ""}">Komend<span class="n">${upcoming.length}</span></button>
        <button data-sessf="mine" class="${f === "mine" ? "active" : ""}">Aangemeld<span class="n">${mine.length}</span></button>
        <button data-sessf="past" class="${f === "past" ? "active" : ""}">Geweest<span class="n">${past.length}</span></button>
      </div>
    </div>`;
    const none = { mine: "Je bent nog niet aangemeld voor een sessie.", past: "Nog geen sessies geweest.", upcoming: "Er staan nu geen sessies gepland." };
    if (!list.length) return head + `<div class="card"><div class="empty" style="padding:60px 16px"><div class="big">${icon("spark", 26)}</div>${none[f]}</div></div>`;

    return head + `<div class="grid cols-auto">${list.map(x => {
      const spots = x.maxParticipants ? `${x.registrationCount ?? 0} van ${x.maxParticipants} plekken` : `${x.registrationCount ?? 0} aangemeld`;
      const orgs = (x.organizers || []).map(o => o.name).filter(Boolean).join(", ");
      const acts = sessionActions(x);
      return `<article class="card sess">
        ${x.imageUrl ? `<div class="sess-img" style="background-image:url('${esc(x.imageUrl)}')"></div>` : ""}
        <div style="display:flex;gap:10px;align-items:flex-start"><h3 style="flex:1">${esc(x.title)}</h3>${sessionStatus(x)}</div>
        <div class="meta"><span>${icon("calendar", 13)} <span class="cap">${esc(sessionWhen(x))}</span></span><span>${icon("users", 13)} ${spots}</span></div>
        ${has(x.description) ? `<p class="lq">${esc(x.description)}</p>` : ""}
        ${orgs || has(x.bringItems) ? `<div class="kv" style="font-size:12.5px">
          ${orgs ? `<div class="row"><span class="muted">Door</span><b>${esc(orgs)}</b></div>` : ""}
          ${has(x.bringItems) ? `<div class="row"><span class="muted">Meenemen</span><b>${esc(x.bringItems)}</b></div>` : ""}</div>` : ""}
        ${acts ? `<div class="btns sess-acts">${acts}</div>` : ""}
      </article>`;
    }).join("")}</div>`;
  }

  function widgetSessions() {
    const d = S.data.sessions;
    if (!d || d._error) return "";
    const next = (d.sessions || []).filter(x => x.isRegistered && !x.isPast).sort(sessionOrder)[0];
    const open = (d.sessions || []).filter(x => !x.isPast && x.canRegister).length;
    return `<section class="card">
      <div class="card-h"><h2>Inspiratiesessie</h2><button class="btn sm ghost more" data-nav="sessions">Alles ${icon("right", 14)}</button></div>
      ${next ? `<div class="item clickable" data-nav="sessions" style="flex-direction:column;gap:4px">
          <b>${esc(next.title)}</b>
          <div class="meta"><span>${icon("calendar", 13)} <span class="cap">${esc(sessionWhen(next))}</span></span>${has(next.bringItems) ? `<span>Meenemen: ${esc(next.bringItems)}</span>` : ""}</div></div>`
        : `<div class="empty" style="padding:18px">Je bent nog niet aangemeld voor een sessie.</div>`}
      ${open ? `<p class="muted" style="margin:10px 0 0;font-size:12.5px">${open === 1 ? "Er is 1 sessie" : "Er zijn " + open + " sessies"} waarvoor je je nog kunt aanmelden.</p>` : ""}
    </section>`;
  }

  // Knoppen op een sessiekaart, met dezelfde regels als de site zelf
  function sessionActions(x) {
    const busy = S.ui.sessBusy === x.sessionId ? "disabled" : "";
    const qs = S.data.sessions?.reflectionQuestions || [];
    if (x.canReflect && qs.length) return `<button class="btn sm primary" data-act="sessReflect" data-id="${x.sessionId}">${icon("edit", 14)}${x.reflectionAnswers ? "Reflectie aanpassen" : "Reflectie invullen"}</button>`;
    if (x.isRegistered) return x.canUnregister ? `<button class="btn sm" data-act="sessUnregister" data-id="${x.sessionId}" ${busy}>${busy ? "Bezig" : "Afmelden"}</button>` : "";
    if (!x.canRegister) return "";
    if (x.maxParticipants && x.registrationCount >= x.maxParticipants) return "";
    return `<button class="btn sm primary" data-act="sessRegister" data-id="${x.sessionId}" ${busy}>${busy ? "Bezig" : icon("plus", 14) + "Aanmelden"}</button>`;
  }

  async function sessionAction(name, id) {
    const x = (S.data.sessions?.sessions || []).find(s => s.sessionId === id);
    if (!x || S.ui.sessBusy) return;
    if (name === "unregister" && !confirm(`Afmelden voor "${x.title}"?`)) return;
    S.ui.sessBusy = id;
    render();
    try {
      await postAction(name, { sessionId: String(id) }, `/sessions/${S.uid}`);
      await ensure("sessions", true);
      if (S.data.checkin) ensure("checkin", true);
      toast(name === "register" ? "Aangemeld voor " + x.title : "Afgemeld voor " + x.title);
    } catch (e) {
      if (e instanceof AuthError) { S.error = "auth"; return render(); }
      toast(e.message || "Dat lukte niet");
    } finally {
      S.ui.sessBusy = null;
      render();
    }
  }

  function openReflection(id) {
    const x = (S.data.sessions?.sessions || []).find(s => s.sessionId === id);
    if (!x) return;
    const answers = {};
    for (const a of x.reflectionAnswers?.answers || []) answers[a.questionKey] = a.answer;
    S.ui.ed = { kind: "reflect", sessionId: id, answers, v: 0, saving: false, error: "", dirty: false, missing: [] };
    S.ui.drawer = { type: "sessRefl" };
    render();
  }

  function reflectionDrawer() {
    const ed = S.ui.ed;
    const x = (S.data.sessions?.sessions || []).find(s => s.sessionId === ed?.sessionId);
    if (!ed || !x) return "";
    const qs = S.data.sessions?.reflectionQuestions || [];
    const body = `<p class="muted" style="margin:0 0 16px"><span class="cap">${esc(sessionWhen(x))}</span></p>
      ${qs.map((q, i) => {
        const req = q.isRequired || i === 0;
        return `<div class="field ${ed.missing.includes(q.key) ? "bad" : ""}"><label for="refl-${esc(q.key)}">${esc(q.label)}${req ? ` <span class="req">*</span>` : ""}</label>
          <textarea id="refl-${esc(q.key)}" data-refl="${esc(q.key)}" rows="3">${esc(ed.answers[q.key] || "")}</textarea></div>`;
      }).join("")}
      ${edFoot(ed, "sessReflSave", "Reflectie opslaan")}`;
    return drawer("Reflectie: " + x.title, body);
  }

  async function saveReflection() {
    const ed = S.ui.ed;
    if (!ed || ed.saving) return;
    const qs = S.data.sessions?.reflectionQuestions || [];
    ed.missing = qs.filter((q, i) => (q.isRequired || i === 0) && !String(ed.answers[q.key] || "").trim()).map(q => q.key);
    if (ed.missing.length) return edFail("Vul alle verplichte vragen in.");
    const answers = { answers: Object.entries(ed.answers).map(([questionKey, answer]) => ({ questionKey, answer })), completedAt: new Date().toISOString() };
    await edRun(() => postAction("saveReflection", { sessionId: String(ed.sessionId), answers }, `/sessions/${S.uid}`), async () => {
      await ensure("sessions", true);
      toast("Reflectie opgeslagen");
    });
  }

  /* ---------- Challenge bewerken ---------- */

  const newSubQ = () => ({ id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`, text: "" });

  function fillEd(ed, c) {
    ed.title = c?.title || "";
    ed.pitch = c?.pitch || "";
    ed.learningQuestion = c?.learningQuestion || "";
    ed.subQuestions = (c?.subQuestions || []).map(q => ({ ...q, text: q.text || "" }));
    ed.worlds = [...(c?.worlds || [])];
    ed.perspectives = [...(c?.perspectives || [])];
    if (!ed.subQuestions.length) ed.subQuestions.push(newSubQ());
  }

  // Bij bewerken halen we eerst de volledige challenge op, zodat onderdelen die
  // hier niet te zien zijn (bronnen, voetafdruk, eindproduct) ongewijzigd blijven
  async function openChEdit(id) {
    const c = id ? (S.data.challenges?.challenges || []).find(x => x.challengeId === id) : null;
    const ed = { kind: "challenge", id: id || null, v: 0, loading: !!id, saving: false, error: "", dirty: false, base: null };
    fillEd(ed, c);
    S.ui.ed = ed;
    S.ui.drawer = { type: "chEdit" };
    render();
    if (!id) return;
    try {
      const d = await fetchRoute(`/challenges/preparation/edit/${id}`);
      if (S.ui.ed !== ed) return;
      if (!d.challenge) throw new Error("geen challenge gevonden");
      ed.base = d.challenge;
      if (!ed.dirty) fillEd(ed, d.challenge);
    } catch (e) {
      if (e instanceof AuthError) { S.error = "auth"; return render(); }
      if (S.ui.ed !== ed) return;
      ed.error = "Kon de challenge niet ophalen, dus opslaan kan nu niet (" + (e.message || e) + ").";
    }
    ed.loading = false;
    bumpEd();
  }

  function chEditDrawer() {
    const ed = S.ui.ed;
    if (!ed) return "";
    const worlds = S.data.challenges?.worlds || S.data.checkin?.worlds || [];
    const chosen = worlds.filter(w => ed.worlds.includes(w.id));
    const persp = (chosen.length ? chosen : worlds).flatMap(w => w.perspectives || []);
    const body = `
      ${ed.loading ? `<p class="note" style="margin:0 0 16px">De nieuwste versie wordt opgehaald.</p>` : ""}
      <div class="field"><label for="ed-title">Titel <span class="req">*</span></label>
        <input id="ed-title" data-ed="title" value="${esc(ed.title)}" maxlength="200"></div>
      <div class="field"><label for="ed-lq">Leervraag</label>
        <textarea id="ed-lq" data-ed="learningQuestion" rows="2">${esc(ed.learningQuestion)}</textarea></div>
      <div class="field"><label for="ed-pitch">Pitch</label>
        <textarea id="ed-pitch" data-ed="pitch" rows="4">${esc(ed.pitch)}</textarea></div>
      <div class="field"><label>Deelvragen</label>
        <div class="subq">${ed.subQuestions.map((q, i) => `<div class="subq-row"><span class="blk">${i + 1}</span>
          <input data-edsq="${i}" value="${esc(q.text)}" placeholder="Schrijf een deelvraag">
          <button class="btn ghost icon sm" data-act="edSqDel" data-i="${i}" title="Verwijderen">${icon("x", 14)}</button></div>`).join("")}</div>
        <button class="btn sm ghost" data-act="edSqAdd" style="align-self:flex-start;margin-top:6px">${icon("plus", 14)}Deelvraag toevoegen</button></div>
      ${worlds.length ? `<div class="field"><label>Werelden</label>
        <div class="chips pickable">${worlds.map(w => `<button class="chip ${ed.worlds.includes(w.id) ? "on" : ""}" style="--c:${WORLD_COLORS[w.id] || "#888"}" data-edw="${w.id}">${esc(w.shortName || w.name)}</button>`).join("")}</div></div>` : ""}
      ${persp.length ? `<div class="field"><label>Vensters</label>
        <div class="chips pickable">${persp.map(p => `<button class="chip ${ed.perspectives.includes(p.id) ? "on" : ""}" style="--c:${p.color || "#888"}" data-edp="${p.id}">${esc(p.title)}</button>`).join("")}</div></div>` : ""}
      <p class="muted" style="font-size:12.5px;margin:4px 0 0">Bronnen, voorkennis, voetafdruk en eindproduct blijven zoals ze zijn.</p>
      ${edFoot(ed, "edSave", ed.id ? "Opslaan" : "Challenge aanmaken", ed.loading || (ed.id && !ed.base))}`;
    return drawer(ed.id ? "Challenge bewerken" : "Nieuwe challenge", body);
  }

  function edFoot(ed, act, label, off) {
    return `<div class="form-foot">
        ${ed.error ? `<p class="err">${esc(ed.error)}</p>` : ""}
        <div class="btns">
          <button class="btn ghost" data-act="closeDrawer">Annuleren</button>
          <button class="btn primary" data-act="${act}" ${ed.saving || off ? "disabled" : ""}>${ed.saving ? "Bezig met opslaan" : label}</button>
        </div>
      </div>`;
  }

  // Laden met een formulier in S.ui.ed
  const ED_DRAWERS = ["chEdit", "sessRefl", "skAdd", "skMeasure", "reflEntry", "note"];

  // Het formulier in de open lade, als die er een heeft
  function openForm() {
    const t = S.ui.drawer?.type;
    return t === "ciForm" ? S.ui.form : ED_DRAWERS.includes(t) ? S.ui.ed : null;
  }

  function bumpEd() { if (S.ui.ed) S.ui.ed.v++; render(); }
  function edFail(msg) { S.ui.ed.error = msg; bumpEd(); return false; }

  async function edRun(work, after) {
    const ed = S.ui.ed;
    ed.saving = true;
    ed.error = "";
    bumpEd();
    try {
      await work();
      S.ui.ed = null;
      S.ui.drawer = null;
      render();
      await after();
    } catch (e) {
      if (e instanceof AuthError) { S.error = "auth"; return render(); }
      ed.saving = false;
      edFail(e.message || "Opslaan mislukt");
    }
  }

  async function saveChallenge() {
    const ed = S.ui.ed;
    if (!ed || ed.saving || ed.loading) return;
    if (!ed.title.trim()) return edFail("Geef je challenge een titel.");
    const b = ed.base || {};
    const bool = v => String(!!v);
    const fields = {
      title: ed.title.trim(),
      pitch: ed.pitch,
      learningQuestion: ed.learningQuestion.trim(),
      perspectives: ed.perspectives,
      subQuestions: ed.subQuestions.map(q => ({ ...q, text: q.text.trim() })).filter(q => q.text),
      worlds: ed.worlds,
      priorKnowledgeCompleted: bool(b.priorKnowledgeCompleted),
      priorKnowledgeDocumentUrl: b.priorKnowledgeDocumentUrl || "",
      priorKnowledgeDocumentShared: bool(b.priorKnowledgeDocumentShared),
      sourcesCompleted: bool(b.sourcesCompleted),
      sources: b.sources || [],
      footprintSteps: b.footprintSteps || [],
      reflectionCompleted: bool(b.reflectionCompleted)
    };
    let path, action;
    if (ed.id) {
      if (!ed.base) return edFail("De challenge is nog niet opgehaald.");
      path = `/challenges/preparation/edit/${ed.id}`;
      action = "update";
      Object.assign(fields, {
        challengeId: String(ed.id),
        selectedEndProduct: b.selectedEndProduct || [],
        collaborators: b.collaborators || [],
        // Fases en voortgang ongewijzigd terugsturen
        startPreparationDate: b.startPreparationDate || "",
        preparationProgress: String(b.preparationProgress ?? 0),
        startExecutionDate: b.startExecutionDate || "",
        executionProgress: String(b.executionProgress ?? 0),
        startEvaluationDate: b.startEvaluationDate || "",
        evaluationProgress: String(b.evaluationProgress ?? 0),
        endChallengeDate: b.endChallengeDate || ""
      });
    } else {
      path = `/challenges/preparation/create/${S.uid}`;
      action = "create";
      Object.assign(fields, { ownerId: String(S.uid), collaborators: [] });
    }
    const isNew = !ed.id;
    await edRun(() => postAction(action, fields, path), async () => {
      await ensure("challenges", true);
      if (S.data.checkin) ensure("checkin", true);
      toast(isNew ? "Challenge aangemaakt" : "Challenge opgeslagen");
    });
  }

  /* ---------- Kerndoelen ---------- */

  // De kerndoelen zijn vaste lesstof op de site, dus we lezen de pagina's zelf
  const SUBJECTS = [
    { slug: "dutch-language", key: "nl", name: "Nederlands", sub: "Lezen, schrijven en communiceren" },
    { slug: "arithmetic-math", key: "re", name: "Rekenen en wiskunde", sub: "Getallen, patronen en problemen oplossen" },
    { slug: "digital-literacy", key: "dg", name: "Digitale geletterdheid", sub: "Slim en veilig met digitale technologie" },
    { slug: "citizenship", key: "bg", name: "Burgerschap", sub: "Samenleven, democratie en meedoen" }
  ];
  const picto = (key, size = 48) => (typeof LQ_PICTOS !== "undefined" && LQ_PICTOS.svg(key, size)) || "";
  const txt = el => (el?.textContent || "").replace(/\s+/g, " ").trim();
  S.kd = {};

  async function loadDoc(path) {
    const r = await fetch(path, { credentials: "same-origin" });
    if (r.url && /^\/(login|auth)/.test(new URL(r.url).pathname)) throw new AuthError("/login");
    if (!r.ok) throw new Error("HTTP " + r.status);
    return new DOMParser().parseFromString(await r.text(), "text/html");
  }

  function kdLoad(path, parse) {
    if (S.kd[path]) return S.kd[path];
    const e = (S.kd[path] = { loading: true, items: [] });
    loadDoc(path)
      .then(doc => { e.items = parse(doc); })
      .catch(err => { if (err instanceof AuthError) S.error = "auth"; else e.error = String(err.message || err); })
      .finally(() => { e.loading = false; render(); });
    return e;
  }

  function parseParts(doc, slug) {
    const seen = new Set();
    return [...doc.querySelectorAll("main a[href]")].map(a => {
      const m = new RegExp(`/${slug}/(part-(\\d+))/`).exec(a.getAttribute("href"));
      if (!m || seen.has(m[1])) return null;
      seen.add(m[1]);
      const ps = a.querySelectorAll("p");
      return { part: m[1], n: Number(m[2]), label: txt(ps[0]), title: txt(a.querySelector("h2")), meta: txt(ps[1]) };
    }).filter(Boolean);
  }

  function parseCards(doc, slug, part) {
    const seen = new Set();
    return [...doc.querySelectorAll("main a[href]")].map(a => {
      const href = a.getAttribute("href");
      if (!new RegExp(`/${slug}/${part}/[^/]+/`).test(href) || seen.has(href)) return null;
      seen.add(href);
      const h = a.querySelector("h2");
      const level = [...(h?.parentElement?.querySelectorAll("span") || [])].map(txt).find(t => /^Level/i.test(t)) || "";
      return { href, num: txt(a.querySelector("div")), title: txt(h), level, desc: txt(a.querySelector("p")) };
    }).filter(Boolean);
  }

  function kerndoelenView() {
    const base = "/courses/core-objectives";
    const s = SUBJECTS.find(x => x.slug === S.ui.kdSubject);
    if (!s) {
      return `<div class="grid cols-auto">${SUBJECTS.map(x => `
        <article class="card kd-tile clickable" data-kd="${x.slug}">
          <div class="picto">${picto("leergebied/" + x.key, 52)}</div>
          <div><h3>${esc(x.name)}</h3><p class="muted">${esc(x.sub)}</p></div>
        </article>`).join("")}</div>`;
    }

    const part = S.ui.kdPart;
    const crumbs = `<div class="toolbar">
      <button class="btn ghost" data-act="kdBack">${icon("left", 16)}${part ? esc(s.name) : "Alle leergebieden"}</button>
      <div class="grow"></div>
      <a class="btn sm ghost" href="${base}/${s.slug}${part ? "/" + part : ""}/${S.uid}" target="_blank" rel="noopener">${icon("external", 14)}Op de site</a>
    </div>`;
    const loading = `<div class="card"><div class="loader" style="height:200px"><div class="spin"></div></div></div>`;

    if (!part) {
      const st = kdLoad(`${base}/${s.slug}/${S.uid}`, doc => parseParts(doc, s.slug));
      if (st.loading) return crumbs + loading;
      if (st.error) return crumbs + errorCard(st.error);
      return crumbs + `<div class="grid cols-auto">${st.items.map(p => `
        <article class="card kd-tile clickable" data-kdpart="${p.part}">
          <div class="picto">${picto(`leergebied/${s.key}-${p.n}`, 48) || picto("leergebied/" + s.key, 48)}</div>
          <div><div class="eyebrow">${esc(p.label || "Deel " + p.n)}</div><h3>${esc(p.title)}</h3><p class="muted">${esc(p.meta)}</p></div>
        </article>`).join("")}</div>`;
    }

    const parts = S.kd[`${base}/${s.slug}/${S.uid}`]?.items || [];
    const p = parts.find(x => x.part === part);
    const st = kdLoad(`${base}/${s.slug}/${part}/${S.uid}`, doc => parseCards(doc, s.slug, part));
    if (st.loading) return crumbs + loading;
    if (st.error) return crumbs + errorCard(st.error);
    const head = `<section class="card hero" style="align-items:center">
      <div class="picto">${picto(`leergebied/${s.key}-${p?.n || 0}`, 56) || picto("leergebied/" + s.key, 56)}</div>
      <div><div class="eyebrow">${esc(s.name)}${p?.label ? ", " + esc(p.label.toLowerCase()) : ""}</div><h2>${esc(p?.title || "Kaarten")}</h2><p>${esc(p?.meta || "")}</p></div>
    </section>`;
    if (!st.items.length) {
      return crumbs + head + `<div class="card"><div class="empty" style="padding:56px 16px"><div class="big">${icon("cap", 26)}</div>
        <h2>Dit onderdeel is nog in ontwikkeling</h2><p style="margin:0">Er komen binnenkort kaarten bij.</p></div></div>`;
    }
    return crumbs + head + `<section class="card"><div class="list">${st.items.map(c => `
      <div class="item clickable" data-kdcard="${esc(c.href)}" data-title="${esc(c.num + " " + c.title)}">
        <div class="blk">${esc(c.num)}</div>
        <div class="body"><b>${esc(c.title)}</b>${c.level ? ` <span class="pill">${esc(c.level)}</span>` : ""}
          <div class="meta"><span>${esc(c.desc)}</span></div></div>
        ${icon("right", 16)}
      </div>`).join("")}</div></section>`;
  }

  /* ---------- Rubrics ---------- */

  S.rb = {};
  // De schuif van de site loopt van 0 tot 100, hoog is beter. Vier niveaus van elk een kwart.
  const rbLevel = v => v == null ? 0 : Math.min(4, Math.max(1, Math.ceil((Number(v) || 1) / 25)));
  const RB_CENTER = { 4: 88, 3: 63, 2: 38, 1: 13 };

  function rbLoad(id) {
    if (S.rb[id]) return S.rb[id];
    const e = (S.rb[id] = { loading: true, phases: [] });
    const names = { 1: "Voorbereiding", 2: "Uitvoering", 3: "Evaluatie" };
    Promise.all([1, 2, 3].map(n => fetch(`/api/rubrics?phase=${n}&challengeId=${id}&userId=${S.uid}`, { credentials: "same-origin" }).then(r => {
      if (r.status === 401) throw new AuthError("/login");
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })))
      .then(res => { e.phases = res.map((rubrics, i) => ({ id: i + 1, name: names[i + 1], rubrics: rubrics || [] })).filter(p => p.rubrics.length); })
      .catch(err => { if (err instanceof AuthError) S.error = "auth"; else e.error = String(err.message || err); })
      .finally(() => { e.loading = false; render(); });
    return e;
  }

  function rbRow(id) {
    for (const st of Object.values(S.rb)) for (const p of st.phases || []) for (const r of p.rubrics) for (const row of r.rows || []) if (row.row_id === id) return row;
    return null;
  }

  function rubricsView() {
    const d = S.data.rubrics;
    if (d?._error) return errorCard(d._error);
    const chs = d?.challenges || [];
    if (!chs.length) return `<div class="card"><div class="empty" style="padding:60px 16px"><div class="big">${icon("grid", 26)}</div>Je hebt nog geen challenges om een rubric bij in te vullen.</div></div>`;
    if (!chs.some(c => c.challengeId === S.ui.rbCh)) S.ui.rbCh = chs.some(c => c.challengeId === d.initialChallengeId) ? d.initialChallengeId : chs[0].challengeId;
    const st = rbLoad(S.ui.rbCh);

    const head = `<div class="toolbar">
      <label class="input">${icon("target", 16)}<select id="rb-ch">${chs.map(c => `<option value="${c.challengeId}" ${c.challengeId === S.ui.rbCh ? "selected" : ""}>${esc(c.title)}</option>`).join("")}</select></label>
      <div class="grow"></div>
      <span class="rb-legend"><i class="me"></i>Jij <i class="coach"></i>Coach</span>
    </div>`;
    if (st.loading) return head + `<div class="card"><div class="loader" style="height:220px"><div class="spin"></div></div></div>`;
    if (st.error) return head + errorCard(st.error);
    if (!st.phases.length) return head + `<div class="card"><div class="empty">Voor deze challenge zijn nog geen rubrics.</div></div>`;

    return head + st.phases.map(p => {
      const open = !(S.ui.rbClosed || []).includes(p.id);
      const rows = p.rubrics.flatMap(r => r.rows || []);
      const filled = rows.filter(r => r.student_score != null).length;
      return `<section class="card">
        <button class="card-h rb-ph" data-rbph="${p.id}"><h2>${esc(p.name)}fase</h2><span class="pill ${filled === rows.length ? "ok" : ""}">${filled} van ${rows.length}</span>${icon(open ? "up" : "down", 16)}</button>
        ${open ? p.rubrics.map(r => `<div class="rb">
          <h3>${esc(r.title)}</h3>
          ${(r.rows || []).map(row => {
            const me = rbLevel(row.student_score), co = rbLevel(row.coach_score);
            return `<div class="rb-row">
              <div class="rb-h"><b>${esc(row.title)}</b>${has(row.subtitle) ? `<span class="muted">${esc(row.subtitle)}</span>` : ""}
                <span class="grow"></span>${row.student_score == null ? `<span class="pill warn">Nog invullen</span>` : ""}</div>
              <div class="rb-lv">${[4, 3, 2, 1].map(l => `<button class="${me === l ? "me" : ""} ${co === l ? "coach" : ""}" data-rbrow="${row.row_id}" data-rblv="${l}">
                ${esc(row["score_" + l] || "")}${me === l || co === l ? `<span class="tags">${me === l ? "<i class=me>Jij</i>" : ""}${co === l ? "<i class=coach>Coach</i>" : ""}</span>` : ""}</button>`).join("")}</div>
              <input type="range" class="rb-range ${row.student_score == null ? "empty" : ""}" min="0" max="100" value="${row.student_score ?? 50}" data-rbr="${row.row_id}" aria-label="${esc(row.title)}">
            </div>`;
          }).join("")}
        </div>`).join("") : ""}
      </section>`;
    }).join("");
  }

  async function rbSave(rowId, score) {
    const row = rbRow(rowId);
    if (!row) return;
    const before = row.student_score;
    row.student_score = Math.max(0, Math.min(100, Math.round(score)));
    render();
    try {
      await apiJson("/api/rubric-assessments", "PATCH", { challenge_id: S.ui.rbCh, rubric_row_id: rowId, user_id: S.uid, student_score: row.student_score });
      toast("Opgeslagen");
    } catch (e) {
      if (e instanceof AuthError) { S.error = "auth"; return render(); }
      row.student_score = before;
      render();
      toast(e.message || "Opslaan lukte niet");
    }
  }

  /* ---------- Skills ---------- */

  const SKILLS = [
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
  ].map(([key, color, simple, question]) => ({ key, color, simple, question }));
  const skill = key => SKILLS.find(s => s.key === key) || { key, color: "#6b7280", simple: key, question: "" };
  const SK_SCALE = [[1, "Nooit", "(Bijna) nooit zichtbaar"], [2, "Zelden", "Zelden zichtbaar"], [3, "Soms", "Soms zichtbaar"], [4, "Vaak", "Vaak zichtbaar"], [5, "Altijd", "(Bijna) altijd zichtbaar"]];
  const SK_STATUS = { pending_coach: ["warn", "Wacht op je coach"], active: ["acc", "Mee bezig"], completing: ["warn", "Afronden aangevraagd"], approved: ["ok", "Afgerond"], rejected: ["bad", "Niet goedgekeurd"] };
  const SK_MAX = 3;

  function ivLabel(x) {
    const d = S.data.skills;
    return x.customLabel || (d?.availableInterventions || []).find(a => a.id === x.interventionId)?.label || "Eigen aanpak";
  }

  function sparkline(points, color) {
    if (!points || points.length < 2) return "";
    const w = 64, h = 20, n = points.length;
    const xy = points.map((p, i) => `${(i / (n - 1) * (w - 4) + 2).toFixed(1)},${(h - 2 - (p.visibility - 1) / 4 * (h - 4)).toFixed(1)}`).join(" ");
    return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline points="${xy}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function skillsView() {
    const d = S.data.skills;
    if (d?._error) return errorCard(d._error);
    const ivs = d?.studentInterventions || [];
    const open = ivs.filter(x => ["pending_coach", "active", "completing"].includes(x.status));
    const done = ivs.filter(x => ["approved", "rejected"].includes(x.status));
    const free = Math.max(0, SK_MAX - open.length);
    const canMeasure = (d?.assessmentRound || []).length > 0;

    const head = `<div class="toolbar">
      <button class="btn" data-act="skAdd" ${free ? "" : "disabled"}>${icon("plus", 16)}Skill toevoegen <span class="muted">(${free} ${free === 1 ? "plek" : "plekken"} vrij)</span></button>
      <div class="grow"></div>
      ${canMeasure ? `<button class="btn primary" data-act="skMeasure">${icon("gauge", 16)}Nieuwe skill-meting</button>` : ""}
    </div>`;

    const ivCard = x => {
      const s = skill(x.skillKey), [cls, label] = SK_STATUS[x.status] || ["", x.status];
      const when = has(x.startDate) ? `${fmt(x.startDate, { day: "numeric", month: "short" })}${has(x.endDate) ? " tot " + fmt(x.endDate, { day: "numeric", month: "short" }) : ""}` : x.durationWeeks ? `${x.durationWeeks} ${x.durationWeeks === 1 ? "week" : "weken"}` : "";
      const acts = x.status === "active" ? `<button class="btn sm" data-act="skReq" data-id="${x.id}">${icon("check", 14)}Afronden aanvragen</button>`
        : x.status === "pending_coach" ? `<button class="btn sm ghost" data-act="skCancel" data-id="${x.id}">Intrekken</button>` : "";
      return `<article class="card sk-iv" style="--c:${s.color}">
        <div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><div class="eyebrow">${esc(s.simple)}</div><h3>${esc(ivLabel(x))}</h3></div><span class="pill ${cls}">${label}</span></div>
        ${when || has(x.coachNote) ? `<div class="meta">${when ? `<span>${icon("calendar", 13)} ${esc(when)}</span>` : ""}${has(x.coachNote) ? `<span>Coach: ${esc(x.coachNote)}</span>` : ""}</div>` : ""}
        ${acts ? `<div class="btns sess-acts">${acts}</div>` : ""}
      </article>`;
    };

    const openHtml = open.length ? `<div class="grid cols-auto">${open.map(ivCard).join("")}</div>`
      : `<div class="card"><div class="empty" style="padding:36px 16px"><div class="big">${icon("gauge", 26)}</div>Werk aan skills. Kies er ${free === 1 ? "1" : "één"} om mee te beginnen.
        ${free ? `<button class="btn primary" data-act="skAdd">${icon("plus", 16)}Skill toevoegen</button>` : ""}</div></div>`;

    // Overzicht van de metingen, zoals op de site
    const f = S.ui.skFilter || "all";
    const val = r => f === "student" ? r.studentVisibility : f === "coach" ? r.coachVisibility : r.visibility;
    const rank = (d?.assessmentRanking || []).slice();
    if (f !== "all") rank.sort((a, b) => (val(a) ?? 9) - (val(b) ?? 9));
    const vals = rank.map(val).filter(v => v != null);
    const count = f === "student" ? d?.assessmentStudentRoundCount : f === "coach" ? d?.assessmentCoachRoundCount : d?.assessmentRoundCount;
    const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : null;
    const ranking = rank.length ? `<section class="card">
      <div class="card-h"><h2>Afgenomen skill-metingen</h2>
        <div class="seg">${[["all", "Alles"], ["student", "Leerling"], ["coach", "Coach"]].map(([k, l]) => `<button data-skf="${k}" class="${f === k ? "active" : ""}">${l}</button>`).join("")}</div></div>
      <p class="muted" style="margin:0 0 6px;font-size:12.5px">${count ? `Op basis van ${count} ${count === 1 ? "meting" : "metingen"}${avg ? `, gemiddeld ${avg} van 5` : ""}. ` : ""}Bovenaan staat waar je het meeste aan kunt werken.</p>
      <div class="list">${rank.map((r, i) => {
        const s = skill(r.skillKey), v = val(r);
        return `<div class="item sk-row" title="${esc(s.question)}">
          <div class="blk">${i + 1}</div><i class="dot" style="background:${s.color}"></i>
          <div class="body"><b>${esc(s.simple)}</b><div class="meta"><span>${esc(r.skillKey)}</span></div></div>
          ${v == null ? `<span class="muted" style="font-size:12px">Geen metingen</span>` : `<div class="bar" style="width:90px"><i style="width:${v / 5 * 100}%;background:${s.color}"></i></div><span class="sk-v">${v.toFixed(1)}</span>`}
          ${f === "all" ? sparkline(d.assessmentTrend?.[r.skillKey], s.color) : ""}
        </div>`;
      }).join("")}</div>
    </section>` : "";

    const doneHtml = done.length ? `<section class="card"><div class="card-h"><h2>Afgeronde skills</h2></div>
      <div class="list">${done.map(x => { const s = skill(x.skillKey), [cls, label] = SK_STATUS[x.status]; return `<div class="item"><i class="dot" style="background:${s.color};margin-top:6px"></i><div class="body"><b>${esc(ivLabel(x))}</b><div class="meta"><span>${esc(s.simple)}</span></div></div><span class="pill ${cls}">${label}</span></div>`; }).join("")}</div></section>` : "";

    return head + openHtml + ranking + doneHtml;
  }

  function openSkillAdd() {
    S.ui.ed = { kind: "skAdd", skill: null, iv: undefined, custom: "", weeks: 2, v: 0, saving: false, error: "", dirty: false };
    S.ui.drawer = { type: "skAdd" };
    render();
  }

  function skillAddDrawer() {
    const ed = S.ui.ed, d = S.data.skills;
    if (!ed || !d) return "";
    const taken = new Set((d.studentInterventions || []).filter(x => ["pending_coach", "active", "completing"].includes(x.status)).map(x => x.skillKey));
    if (!ed.skill) {
      const order = (d.assessmentRanking || []).map(r => r.skillKey);
      const list = SKILLS.slice().sort((a, b) => (order.indexOf(a.key) + 99) % 99 - (order.indexOf(b.key) + 99) % 99);
      return drawer("Skill toevoegen", `<p class="muted" style="margin:0 0 14px">Kies een skill. Bovenaan staan de skills waar je volgens je metingen het meeste aan kunt werken.</p>
        <div class="list">${list.map(s => `<button class="item clickable sk-pick" data-skpick="${esc(s.key)}" ${taken.has(s.key) ? "disabled" : ""}>
          <i class="dot" style="background:${s.color};margin-top:6px"></i>
          <div class="body"><b>${esc(s.simple)}</b><div class="meta"><span>${esc(s.question)}</span></div></div>
          ${taken.has(s.key) ? `<span class="pill">Al gekozen</span>` : icon("right", 16)}</button>`).join("")}</div>`);
    }
    const s = skill(ed.skill);
    const ivs = (d.availableInterventions || []).filter(a => a.skillKey === ed.skill);
    const ok = ed.iv === null ? ed.custom.trim() : ed.iv !== undefined;
    const body = `<button class="btn ghost sm" data-act="skBackPick" style="margin-bottom:10px">${icon("left", 14)}Andere skill</button>
      <div class="sk-head" style="--c:${s.color}"><i class="dot" style="background:${s.color}"></i><div><b>${esc(s.simple)}</b><div class="muted">${esc(s.question)}</div></div></div>
      <div class="field"><label>Kies een aanpak</label>
        <div class="list sk-ivs">${ivs.map(a => `<button class="item clickable ${ed.iv === a.id ? "on" : ""}" data-skiv="${a.id}"><span class="radio"></span><div class="body">${esc(a.label)}</div></button>`).join("")}
          <button class="item clickable ${ed.iv === null ? "on" : ""}" data-skiv="custom"><span class="radio"></span><div class="body">Zelf omschrijven (samen met coach)</div></button></div>
        ${ed.iv === null ? `<input id="sk-custom" data-skcustom placeholder="Omschrijf jouw aanpak" value="${esc(ed.custom)}" style="margin-top:8px">` : ""}
      </div>
      <div class="field"><label>Hoe lang wil je hiermee aan de slag? <span class="muted">(${ed.weeks === 1 ? "1 week" : ed.weeks + " weken"})</span></label>
        <div class="weeks">${Array.from({ length: 12 }, (_, i) => i + 1).map(n => `<button class="${ed.weeks === n ? "on" : ""}" data-skw="${n}" style="--c:${s.color}">${n}</button>`).join("")}</div>
      </div>
      <p class="muted" style="font-size:12.5px;margin:0">Je coach krijgt een aanvraag voor een gesprek. Daarna kun je ermee aan de slag.</p>
      ${edFoot(ed, "skAddSave", "Kies deze skill", !ok)}`;
    return drawer("Skill toevoegen", body);
  }

  async function saveSkillAdd() {
    const ed = S.ui.ed;
    if (!ed || ed.saving || !ed.skill) return;
    if (ed.iv === undefined) return edFail("Kies een aanpak.");
    if (ed.iv === null && !ed.custom.trim()) return edFail("Omschrijf je eigen aanpak.");
    const fields = { skillKey: ed.skill, interventionId: ed.iv === null ? "" : String(ed.iv), durationWeeks: String(ed.weeks) };
    if (ed.iv === null) fields.customLabel = ed.custom.trim();
    await edRun(() => postAction("chooseIntervention", fields, `/skill/${S.uid}`), async () => {
      await ensure("skills", true);
      toast("Skill gekozen, je coach krijgt een seintje");
    });
  }

  async function skillIvAction(name, id, msg) {
    if (name === "cancelIntervention" && !confirm("Deze aanvraag intrekken?")) return;
    if (name === "requestCompletion" && !confirm("Aan je coach vragen om deze skill af te ronden?")) return;
    try {
      await postAction(name, { id: String(id) }, `/skill/${S.uid}`);
      await ensure("skills", true);
      toast(msg);
    } catch (e) {
      if (e instanceof AuthError) { S.error = "auth"; return render(); }
      toast(e.message || "Dat lukte niet");
    }
  }

  function openSkillMeasure() {
    S.ui.ed = { kind: "skMeasure", scores: {}, v: 0, saving: false, error: "", dirty: false };
    S.ui.drawer = { type: "skMeasure" };
    render();
  }

  function skillMeasureDrawer() {
    const ed = S.ui.ed, round = S.data.skills?.assessmentRound || [];
    if (!ed) return "";
    const n = round.filter(r => ed.scores[r.statementId]).length;
    const body = `<p class="muted" style="margin:0 0 14px">Hoe vaak is dit zichtbaar bij jou? Er zijn geen goede of foute antwoorden.</p>
      ${round.map((r, i) => { const s = skill(r.skillKey); return `<div class="sk-q ${ed.missing?.includes(r.statementId) ? "bad" : ""}">
        <p><span class="blk">${i + 1}</span>${esc(r.statement)}</p>
        <div class="scale">${SK_SCALE.map(([v, short, long]) => `<button class="${ed.scores[r.statementId] === v ? "on" : ""}" data-skscore="${r.statementId}" data-v="${v}" title="${long}" style="--c:${s.color}">${short}</button>`).join("")}</div>
      </div>`; }).join("")}
      <p class="muted" style="font-size:12.5px;margin:4px 0 0">${n} van ${round.length} beantwoord</p>
      ${edFoot(ed, "skMeasureSave", "Meting opslaan", n < round.length)}`;
    return drawer("Nieuwe skill-meting", body);
  }

  async function saveSkillMeasure() {
    const ed = S.ui.ed, round = S.data.skills?.assessmentRound || [];
    if (!ed || ed.saving) return;
    ed.missing = round.filter(r => !ed.scores[r.statementId]).map(r => r.statementId);
    if (ed.missing.length) return edFail("Beantwoord alle stellingen.");
    const responses = round.map(r => ({ statementId: r.statementId, skillKey: r.skillKey, isReverse: r.isReverse, score: ed.scores[r.statementId] ?? null }));
    await edRun(() => postAction("submitAssessment", { responses }, `/skill/${S.uid}/assessment`), async () => {
      await ensure("skills", true);
      toast("Meting opgeslagen");
    });
  }

  /* ---------- Reflectie ---------- */

  function reflectionView() {
    const d = S.data.reflection;
    if (d?._error) return errorCard(d._error);
    const entries = (d?.entries || []).slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const total = (d?.phases || []).reduce((a, p) => a + (p.questions || []).length, 0);
    const range = has(d?.intro?.startDate) && has(d?.intro?.endDate) ? `${fmt(d.intro.startDate, { day: "numeric", month: "long" })} tot ${fmt(d.intro.endDate, { day: "numeric", month: "long" })}` : "";
    const hero = `<section class="card hero">
      <div><div class="eyebrow">${esc(range || "Reflectiemoment")}</div>
        <h2>${esc(d?.intro?.title || "Reflectie")}</h2>
        <p>${esc(d?.intro?.description || "")}</p>
        <button class="btn primary" style="margin-top:14px" data-act="rfNew">${icon("plus", 16)}Nieuwe reflectie</button>
      </div>
      <div class="stats"><div class="stat"><b>${entries.length}</b><span>Reflecties</span></div><div class="stat"><b>${(d?.phases || []).length}</b><span>Fases</span></div></div>
    </section>`;
    const phases = (d?.phases || []).length ? `<section class="card"><div class="card-h"><h2>Zo ziet een reflectie eruit</h2></div>
      <div class="rf-steps">${d.phases.map((p, i) => `<div><span class="blk">${i + 1}</span><b>${esc(p.label)}</b><small class="muted">${esc(p.description || "")}</small></div>`).join("")}</div></section>` : "";
    const list = entries.length ? `<section class="card"><div class="card-h"><h2>Eerdere reflecties</h2></div>
      <div class="list">${entries.map(e => `<div class="item clickable" data-rf="${e.entryId}">
        <div class="blk">${icon("talk", 15)}</div>
        <div class="body"><b class="cap">${esc(fmt(e.createdAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</b>
          <div class="meta"><span>${e.answerCount ?? 0} van ${total} vragen beantwoord</span>${e.updatedAt && e.updatedAt !== e.createdAt ? `<span>Aangepast ${esc(fmt(e.updatedAt, { day: "numeric", month: "short" }))}</span>` : ""}</div></div>
        ${icon("right", 16)}</div>`).join("")}</div></section>`
      : `<div class="card"><div class="empty" style="padding:40px 16px"><div class="big">${icon("talk", 26)}</div><h2>Nog geen reflecties</h2><p style="margin:0">Begin met je eerste reflectie, dan zie je hem hier terug.</p></div></div>`;
    return hero + `<div class="grid dash"><div class="w-7">${list}</div><div class="w-5">${phases}</div></div>`;
  }

  async function openReflEntry(id) {
    S.ui.ed = { kind: "refl", entryId: id, answers: {}, v: 0, saving: false, error: "", dirty: false, loading: !!id };
    S.ui.drawer = { type: "reflEntry" };
    render();
    if (!id) return;
    try {
      const r = await fetchRoute(`/reflection/${S.uid}?entry=${id}`);
      const ed = S.ui.ed;
      if (ed?.entryId !== id) return;
      ed.entry = r.selectedEntry;
      for (const a of r.selectedEntry?.answers || []) if (a.questionId != null) ed.answers[a.questionId] = a.answerText || "";
      ed.loading = false;
      bumpEd();
    } catch (e) {
      if (e instanceof AuthError) { S.error = "auth"; return render(); }
      if (S.ui.ed) { S.ui.ed.loading = false; edFail(e.message || "Laden mislukt"); }
    }
  }

  function reflEntryDrawer() {
    const ed = S.ui.ed, d = S.data.reflection;
    if (!ed || !d) return "";
    const title = ed.entryId ? "Reflectie van " + fmt(ed.entry?.createdAt || new Date(), { day: "numeric", month: "long" }) : "Nieuwe reflectie";
    if (ed.loading) return drawer(title, `<div class="loader" style="height:200px"><div class="spin"></div></div>`);
    const body = `${(d.phases || []).map((p, i) => `<div class="rf-phase">
        <div class="rf-ph"><span class="blk">${i + 1}</span><div><b>${esc(p.label)}</b><small class="muted">${esc(p.description || "")}</small></div></div>
        ${(p.questions || []).map(q => `<div class="field"><label for="rfq-${q.questionId}">${esc(q.questionText)}</label>
          ${has(q.questionDescription) ? `<small class="muted" style="margin-top:-2px">${esc(q.questionDescription)}</small>` : ""}
          <textarea id="rfq-${q.questionId}" data-rfq="${q.questionId}" rows="3">${esc(ed.answers[q.questionId] || "")}</textarea></div>`).join("")}
      </div>`).join("")}
      ${edFoot(ed, "rfSave", ed.entryId ? "Wijzigingen opslaan" : "Reflectie opslaan")}`;
    const del = ed.entryId ? `<button class="btn sm ghost" data-act="rfDelete" title="Verwijderen">${icon("trash", 15)}Verwijderen</button>` : "";
    return drawer(title, body, del, true);
  }

  async function saveReflEntry() {
    const ed = S.ui.ed, d = S.data.reflection;
    if (!ed || ed.saving) return;
    const qs = (d?.phases || []).flatMap(p => p.questions || []);
    if (!qs.some(q => String(ed.answers[q.questionId] || "").trim())) return edFail("Beantwoord minstens één vraag.");
    const path = `/reflection/${S.uid}`;
    // Bij aanpassen stuurt de site alleen de vragen die in de reflectie staan; nieuwe vragen sturen we mee
    const ids = ed.entryId ? [...new Set([...(ed.entry?.answers || []).map(a => a.questionId).filter(x => x != null), ...qs.map(q => q.questionId)])] : qs.map(q => q.questionId);
    const answers = ids.map(id => ({ questionId: id, answerText: ed.answers[id] ?? "" }));
    await edRun(() => postAction(ed.entryId ? `update&entry=${ed.entryId}` : "create", { answers }, path), async () => {
      await ensure("reflection", true);
      toast("Reflectie opgeslagen");
    });
  }

  async function deleteReflEntry() {
    const ed = S.ui.ed;
    if (!ed?.entryId || ed.saving) return;
    if (!confirm("Deze reflectie verwijderen? Dat kan niet ongedaan worden.")) return;
    ed.dirty = false;
    await edRun(() => postAction(`delete&entry=${ed.entryId}`, {}, `/reflection/${S.uid}`), async () => {
      await ensure("reflection", true);
      toast("Reflectie verwijderd");
    });
  }

  /* ---------- Ideeën (plakbriefjes) ---------- */

  const NOTE_COLORS = { yellow: "#eab308", pink: "#ec4899", blue: "#3b82f6", green: "#22c55e" };

  function openNote(id) {
    const n = (S.data.notes?.notes || []).find(x => x.noteId === id);
    S.ui.ed = { kind: "note", noteId: n?.noteId || null, content: n?.content || "", color: n?.color || "yellow", orig: n ? { content: n.content || "", color: n.color } : null, v: 0, saving: false, error: "", dirty: false };
    S.ui.drawer = { type: "note" };
    render();
    setTimeout(() => overlayEl.querySelector("#note-text")?.focus(), 40);
  }

  function noteDrawer() {
    const ed = S.ui.ed;
    if (!ed) return "";
    const body = `<div class="field"><label for="note-text">Je idee</label>
        <textarea id="note-text" data-notetext rows="7" placeholder="Schrijf je idee op">${esc(ed.content)}</textarea></div>
      <div class="field"><label>Kleur</label><div class="note-colors">${Object.entries(NOTE_COLORS).map(([k, c]) => `<button class="${ed.color === k ? "on" : ""}" data-ncolor="${k}" style="--c:${c}" title="${k}"></button>`).join("")}</div></div>
      ${edFoot(ed, "noteSave", ed.noteId ? "Opslaan" : "Idee toevoegen")}`;
    const del = ed.noteId ? `<button class="btn sm ghost" data-act="noteDelete" title="Verwijderen">${icon("trash", 15)}Verwijderen</button>` : "";
    return drawer(ed.noteId ? "Idee" : "Nieuw idee", body, del);
  }

  async function saveNote() {
    const ed = S.ui.ed;
    if (!ed || ed.saving) return;
    const content = ed.content.trim();
    if (!content) return edFail("Schrijf eerst iets op.");
    await edRun(async () => {
      if (!ed.noteId) {
        await apiJson("/api/sticky-notes/create", "POST", { userId: S.uid, content, color: ed.color, posX: 5 + Math.random() * 55, posY: 5 + Math.random() * 45 });
        return;
      }
      if (content !== ed.orig.content) await apiJson("/api/sticky-notes/update", "PATCH", { noteId: ed.noteId, content, userId: S.uid });
      if (ed.color !== ed.orig.color) await apiJson("/api/sticky-notes/update", "PATCH", { noteId: ed.noteId, color: ed.color, userId: S.uid });
    }, async () => {
      await ensure("notes", true);
      toast(ed.noteId ? "Idee opgeslagen" : "Idee toegevoegd");
    });
  }

  async function deleteNote() {
    const ed = S.ui.ed;
    if (!ed?.noteId || ed.saving) return;
    if (!confirm("Dit idee verwijderen?")) return;
    ed.dirty = false;
    await edRun(() => postAction("delete", { noteId: String(ed.noteId), userId: String(S.uid) }, `/notion/${S.uid}`), async () => {
      await ensure("notes", true);
      toast("Idee verwijderd");
    });
  }

  /* ---------- Challenge: verwijderen en aanvragen ---------- */

  async function challengeApi(kind, id) {
    const c = (S.data.challenges?.challenges || []).find(x => x.challengeId === id);
    if (!c || S.ui.chBusy) return;
    const ask = {
      delete: `Weet je zeker dat je de challenge "${c.title}" wilt verwijderen? Dat kan niet ongedaan worden.`,
      completion: "Aan je coach vragen of je deze challenge mag afronden?",
      presentation: "Een presentatie aanvragen voor deze challenge?"
    }[kind];
    if (!confirm(ask)) return;
    S.ui.chBusy = kind;
    render();
    try {
      if (kind === "delete") await apiJson("/api/challenges/delete", "DELETE", { challengeId: id });
      else await apiJson(`/api/challenges/request-${kind}`, "POST", { challengeId: id });
      if (kind === "delete") S.ui.chDetail = null;
      await ensure("challenges", true);
      toast({ delete: "Challenge verwijderd", completion: "Je aanvraag is naar je coach gestuurd", presentation: "Je presentatie is aangevraagd" }[kind]);
    } catch (e) {
      if (e instanceof AuthError) { S.error = "auth"; return render(); }
      toast(e.message || "Dat lukte niet");
    } finally {
      S.ui.chBusy = null;
      render();
    }
  }

  /* ---------- AI-assistent (experimenteel) ---------- */

  const AI_SUGGEST = ["Wat moet ik vandaag doen?", "Hoe staan mijn challenges ervoor?", "Aan welke skill kan ik het best werken?", "Overhoor me over mijn challenge"];

  const aiCfg = () => LQAssist.config(S.settings, local.aiKeys);
  function aiState() {
    if (!S.ai) {
      let msgs = [];
      try { msgs = JSON.parse(sessionStorage.getItem("lq-ai") || "[]"); } catch (e) {}
      S.ai = { msgs: Array.isArray(msgs) ? msgs : [], busy: false, step: "", error: null, origin: null };
    }
    return S.ai;
  }
  function aiKeep() {
    try { sessionStorage.setItem("lq-ai", JSON.stringify(S.ai.msgs.slice(-40))); } catch (e) {}
  }

  // Een beetje opmaak: vet, code, kopjes en lijstjes. Alles wordt eerst ge-escaped.
  function mdLite(text) {
    const inline = t => t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
    let out = "", list = null;
    const close = () => { if (list) { out += `</${list}>`; list = null; } };
    for (const line of esc(text).split("\n")) {
      const m = line.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.*)$/);
      if (m) {
        const kind = m[1] ? "ul" : "ol";
        if (list !== kind) { close(); out += `<${kind}>`; list = kind; }
        out += `<li>${inline(m[3])}</li>`;
        continue;
      }
      close();
      if (!line.trim()) continue;
      const h = line.match(/^#{1,4}\s+(.*)$/);
      out += h ? `<p><b>${inline(h[1])}</b></p>` : `<p>${inline(line)}</p>`;
    }
    close();
    return out;
  }

  function assistantView() {
    const ai = aiState();
    const cfg = aiCfg();
    const need = LQAssist.missing(cfg);
    if (need) {
      return `<div class="card ai-setup">
        <div class="big">${icon("bot", 28)}</div>
        <h2>AI-assistent instellen</h2>
        <p class="muted">${esc(need)} Dat doe je bij Instellingen, onder AI.</p>
        <button class="btn primary" data-act="aiSetup">${icon("sliders", 15)}Naar de instellingen</button>
      </div>`;
    }
    const items = ai.msgs.map(m => m.role === "user"
      ? `<div class="msg mine"><div class="bubble">${esc(m.text)}</div></div>`
      : `<div class="msg ai"><div class="bubble md">${mdLite(m.text)}</div>${m.used?.length ? `<div class="time">Bekeken: ${esc([...new Set(m.used)].map(n => LQAssist.TOOL_LABELS[n] || n).join(", "))}</div>` : ""}</div>`).join("");
    const empty = `<div class="ai-empty">
        <div class="big">${icon("bot", 26)}</div>
        <h2>Vraag het je assistent</h2>
        <p class="muted">De assistent kan je challenges, check-ins, skills, rubrics, reflecties en ideeën lezen. Hij verandert niets.</p>
        <div class="ai-chips">${AI_SUGGEST.map(q => `<button class="btn sm" data-aiq="${esc(q)}">${esc(q)}</button>`).join("")}</div>
      </div>`;
    const busy = ai.busy ? `<div class="msg ai"><div class="bubble typing"><span class="spin sm"></span>${esc(ai.step ? "Kijkt naar " + ai.step + "..." : "Denkt na...")}</div></div>` : "";
    const err = ai.error ? `<div class="ai-err">${icon("alert", 15)}<span>${esc(ai.error)}</span>${ai.origin ? `<button class="btn sm" data-act="aiGrant">Toegang geven</button>` : ""}</div>` : "";
    return `<div class="card chat ai-chat">
      <div class="chat-head">
        <div><h3>${icon("bot", 16)} Assistent <span class="tag">Experimenteel</span></h3>
          <div class="sub">${esc(cfg.provider.name)} · ${esc(cfg.model)}</div></div>
        <div class="actions">${ai.msgs.length ? `<button class="btn sm ghost" data-act="aiClear" ${ai.busy ? "disabled" : ""}>Nieuw gesprek</button>` : ""}</div>
      </div>
      <div class="msgs">${items || (ai.busy ? "" : empty)}${busy}${err}</div>
      <div class="composer">
        <textarea id="ai-composer" rows="1" maxlength="4000" placeholder="Stel een vraag over je MyLearnQ"></textarea>
        <button class="btn primary" data-act="aiSend" ${ai.busy ? "disabled" : ""}>${icon("send", 15)}Stuur</button>
      </div>
    </div>`;
  }

  async function aiSend(text) {
    const ai = aiState();
    const ta = shellEl.querySelector("#ai-composer");
    const q = String(text ?? ta?.value ?? "").trim();
    if (!q || ai.busy) return;
    if (ta) ta.value = "";
    ai.msgs.push({ role: "user", text: q });
    ai.busy = true; ai.step = ""; ai.error = null; ai.origin = null;
    render();
    const ctx = {
      uid: S.uid, user: S.user,
      route: p => fetchRoute(p),
      json: url => apiJson(url, "GET"),
      postJson: (url, body) => apiJson(url, "POST", body)
    };
    try {
      const r = await LQAssist.ask({ cfg: aiCfg(), history: ai.msgs, ctx, onStep: label => { ai.step = label; if (S.view === "assistant") render(); } });
      ai.msgs.push({ role: "assistant", text: r.text, used: r.used });
    } catch (e) {
      // De vraag blijft staan zodat je hem opnieuw kunt sturen
      ai.msgs.pop();
      const t = shellEl.querySelector("#ai-composer");
      if (t && !t.value) t.value = q;
      ai.error = e.message || String(e);
      ai.origin = e.network ? e.origin : null;
    } finally {
      ai.busy = false; ai.step = "";
      aiKeep();
      render();
      shellEl.querySelector("#ai-composer")?.focus();
    }
  }

  function aiAction(act) {
    const ai = aiState();
    switch (act) {
      case "aiSend": return aiSend();
      case "aiClear": ai.msgs = []; ai.error = null; aiKeep(); return render();
      case "aiSetup": S.ui.setTab = "ai"; S.ui.drawer = { type: "settings" }; return render();
      case "aiGrant": if (ai.origin) LQAssist.grant(ai.origin); return;
      case "aiKeySave": {
        const inp = overlayEl.querySelector("#ai-key");
        const key = inp?.value.trim();
        if (!key) return;
        inp.value = "";
        local.aiKeys = { ...local.aiKeys, [aiCfg().provider.id]: key };
        chrome.storage.local.set({ lqAiKeys: local.aiKeys });
        toast("Sleutel opgeslagen op deze computer");
        return render();
      }
      case "aiKeyClear": {
        const { [aiCfg().provider.id]: _, ...rest } = local.aiKeys;
        local.aiKeys = rest;
        chrome.storage.local.set({ lqAiKeys: rest });
        toast("Sleutel verwijderd");
        return render();
      }
    }
  }

  function aiSettings(s, sw, sel) {
    const cfg = aiCfg();
    const p = cfg.provider;
    const key = local.aiKeys[p.id];
    // De sleutel zelf zetten we nooit terug in de pagina, alleen de laatste vier tekens
    const keyRow = p.noKey ? `<p class="muted hint">Voor ${esc(p.name)} heb je geen sleutel nodig. Zorg dat het programma draait.</p>` : `
      <label class="row"><span>API sleutel${p.optionalKey ? " (als je adres er een vraagt)" : ""}</span></label>
      ${key ? `<div class="ai-key-ok">${icon("lock", 13)}<span>Opgeslagen, eindigt op <code>${esc(key.slice(-4))}</code></span><button class="btn sm ghost" data-act="aiKeyClear">Verwijderen</button></div>` : ""}
      <div style="display:flex;gap:8px"><div class="field" style="flex:1;margin:0"><input id="ai-key" type="password" autocomplete="off" spellcheck="false" placeholder="${key ? "Andere sleutel plakken" : "Plak je sleutel"}"></div><button class="btn" data-act="aiKeySave">Opslaan</button></div>
      ${p.keys ? `<a class="muted hint" href="${esc(p.keys)}" target="_blank" rel="noopener">Sleutel maken bij ${esc(p.name)} ${icon("external", 12)}</a>` : ""}`;
    return `
      <div class="set"><h3>AI-assistent <span class="tag">Experimenteel</span></h3>
        <p class="muted hint">Een chat die vragen beantwoordt over je challenges, check-ins, skills, rubrics en reflecties. Hij kan alleen lezen. Je gebruikt je eigen AI provider en sleutel.</p>
        ${sw("aiEnabled", "Assistent tonen in het menu")}
      </div>
      <div class="set"><h3>Provider</h3>
        ${sel("aiProvider", "AI provider", LQAssist.PROVIDERS.map(x => [x.id, x.name]))}
        <label class="row"><span>Model</span><input class="mini-in wide" data-sett="aiModel" value="${esc(s.aiModel)}" placeholder="${esc(p.model || "naam van het model")}" spellcheck="false" ${p.models ? `list="ai-models"` : ""}></label>
        ${p.models ? `<datalist id="ai-models">${p.models.map(m => `<option value="${esc(m)}">`).join("")}</datalist>` : ""}
        <label class="row"><span>Adres</span><input class="mini-in wide" data-sett="aiBase" value="${esc(s.aiBase)}" placeholder="${esc(p.base || "https://.../v1")}" spellcheck="false"></label>
        ${keyRow}
      </div>
      <div class="set"><h3>Privacy</h3>
        <p class="muted hint">Als je een vraag stelt, gaan je vraag en de gegevens die de assistent erbij ophaalt naar ${esc(p.name)}. Je sleutel blijft op deze computer en wordt niet gesynchroniseerd. Gebruik de assistent niet voor dingen die je niet met die provider wilt delen.</p>
      </div>`;
  }

  function errorCard(msg) {
    return `<div class="card"><div class="empty"><div class="big">${icon("x", 24)}</div>Kon gegevens niet laden (${esc(msg)}).<button class="btn" data-act="refresh">${icon("refresh", 16)}Opnieuw proberen</button></div></div>`;
  }

  /* ---------- Chat ---------- */

  const seenMsgs = new Set();
  let chatPrimed = false;

  function chatView() {
    if (S.chatErr) return errorCard("Chat kon niet starten: " + S.chatErr);
    if (!S.chatReady) return `<div class="card"><div class="loader" style="height:240px"><div class="spin"></div></div></div>`;
    const rooms = LQChat.rooms;
    if (S.ui.room && !rooms.some(r => r.id === S.ui.room)) S.ui.room = null;
    const active = rooms.find(r => r.id === S.ui.room);

    const roomList = rooms.length ? rooms.map(r => {
      const last = LQChat.messages(r.id).at(-1);
      const n = LQChat.unread(r.id);
      return `<button class="room ${r.id === S.ui.room ? "active" : ""}" data-room="${r.id}">
        <i class="room-av" style="--h:${hue(r.label)}">${esc(r.label.trim().slice(0, 1).toUpperCase() || "?")}</i>
        <div class="room-b"><div class="t"><span>${esc(r.label)}</span>${n ? `<em>${n}</em>` : ""}</div>
          <div class="p">${last ? esc((last.mine ? "Jij: " : firstWord(last.name) + ": ") + last.text) : "Nog geen berichten"}</div></div>
      </button>`;
    }).join("") : `<div class="empty" style="padding:28px 16px;font-size:13px">Je zit nog niet in een groep.</div>`;

    return `<div class="card chat ${active ? "has-room" : ""}">
      <div class="chat-rooms">
        <div class="head">
          <button class="btn sm primary" data-act="chatNew">${icon("plus", 14)}Nieuwe groep</button>
          <button class="btn sm" data-act="chatJoin" title="Meedoen met een uitnodiging">${icon("join", 14)}Meedoen</button>
        </div>
        <div class="list">${roomList}</div>
      </div>
      <div class="chat-main">${active ? chatRoom(active) : chatIntro()}</div>
    </div>`;
  }

  const firstWord = n => String(n || "").split(" ")[0];

  function chatIntro() {
    return `<div class="chat-intro">
      <div class="big">${icon("chat", 30)}</div>
      <h2>Chatten met je klasgenoten</h2>
      <ol class="steps-n">
        <li><b>Maak een groep</b><span>Klik op Nieuwe groep en geef hem een naam.</span></li>
        <li><b>Nodig anderen uit</b><span>Kopieer de uitnodiging en stuur hem naar je klasgenoten.</span></li>
        <li><b>Zij doen mee</b><span>Ze klikken op Meedoen en plakken de uitnodiging.</span></li>
      </ol>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn primary" data-act="chatNew">${icon("plus", 15)}Nieuwe groep</button><button class="btn" data-act="chatJoin">Ik heb een uitnodiging</button></div>
      <p class="lock">${icon("lock", 12)} Alleen mensen met de uitnodiging kunnen de berichten lezen.</p>
    </div>`;
  }

  function chatRoom(r) {
    const msgs = LQChat.messages(r.id);
    const people = new Set(msgs.map(m => m.fp));
    const rejected = LQChat.rejected(r.id).length;
    const status = LQChat.status(r.id);
    let lastDay = "", lastWho = "";
    const items = msgs.map(m => {
      const d = new Date(m.ts);
      const day = iso(d);
      let out = "";
      if (day !== lastDay) {
        out += `<div class="day-sep">${day === today() ? "Vandaag" : esc(fmt(d, { weekday: "long", day: "numeric", month: "long" }))}</div>`;
        lastDay = day;
        lastWho = "";
      }
      const isNew = chatPrimed && !seenMsgs.has(m.id);
      seenMsgs.add(m.id);
      const who = m.fp + day;
      const showWho = who !== lastWho;
      lastWho = who;
      out += `<div class="msg ${m.mine ? "mine" : ""} ${isNew ? "new" : ""}">
        ${showWho && !m.mine ? `<div class="who">${esc(m.name)}${m.keyChanged ? `<span class="warnk" title="Deze naam schreef eerder vanaf een ander apparaat. Vraag even na of dit echt dezelfde persoon is.">let op</span>` : ""}</div>` : ""}
        <div class="bubble">${esc(m.text)}</div>
        <div class="time">${d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}</div>
      </div>`;
      return out;
    }).join("");
    chatPrimed = true;

    return `<div class="chat-head">
        <button class="btn ghost icon only-mobile" data-act="chatBack" title="Terug">${icon("left", 16)}</button>
        <div><h3>${esc(r.label)}</h3>
          <div class="sub">${icon("lock", 12)} Versleuteld · ${Math.max(1, people.size)} ${people.size > 1 ? "personen" : "persoon"}${status && status !== "verbonden" ? ` · ${esc(status)}` : ""}</div></div>
        <div class="actions">
          <button class="btn sm" data-act="copyInvite" data-id="${r.id}" title="Code kopiëren">${icon("users", 14)}Code</button>
          <button class="btn ghost icon" data-act="chatInfo" title="Groepsinstellingen">${icon("sliders", 16)}</button>
        </div>
      </div>
      <div class="msgs">${items || `<div class="empty" style="margin:auto"><div class="big">${icon("chat", 24)}</div>Nog geen berichten. Zeg hallo!<button class="btn sm" data-act="copyInvite" data-id="${r.id}">${icon("copy", 14)}Code kopiëren voor klasgenoten</button></div>`}
        ${rejected ? `<div class="day-sep">${rejected} bericht${rejected === 1 ? " kon" : "en konden"} niet worden geopend</div>` : ""}
      </div>
      <div class="composer">
        <textarea id="composer" rows="1" maxlength="${LQChat.MAX_TEXT}" placeholder="Typ een bericht"></textarea>
        <button class="btn primary" data-act="chatSend">${icon("send", 15)}Stuur</button>
      </div>`;
  }

  // Je deelt alleen de code, zodat je hem ook gewoon hardop kunt zeggen.
  // Een oude uitnodiging (met tekst en een code van 20 tekens) werkt nog steeds.
  function parseInvite(text) {
    const s = String(text || "");
    const after = s.split(/code\s*:/i)[1] ?? s;
    const m = after.match(/(?:[A-Za-z2-7]{4}[\s-]*){4}[A-Za-z2-7]{4}/);
    return { code: m ? m[0] : after, label: s.match(/groep\s+"([^"]{1,40})"/i)?.[1] };
  }

  const codeBox = r => `<div class="room-code" aria-label="Groepscode">${esc(LQChat.prettyCode(r.code))}</div>`;

  function chatDrawer(dr) {
    if (dr.type === "chatNew") {
      return drawer("Nieuwe groep", `
        <div class="field"><label for="room-label">Hoe heet de groep?</label><input id="room-label" placeholder="Bijvoorbeeld: Project Podcast" maxlength="40"></div>
        <button class="btn primary" data-act="chatCreate">Groep maken</button>`);
    }
    if (dr.type === "chatCreated") {
      const r = LQChat.rooms.find(x => x.id === dr.id);
      if (!r) return "";
      return drawer("Groep gemaakt", `
        <div class="done-mark">${icon("check", 26)}</div>
        <p style="margin:0 0 12px;text-align:center">Geef deze code aan de mensen die mee mogen praten. Zij klikken in de chat op Meedoen en vullen hem in.</p>
        ${codeBox(r)}
        <div class="btns" style="margin-top:14px"><button class="btn" style="flex:1" data-act="closeDrawer">Naar de groep</button><button class="btn primary" style="flex:1" data-act="copyInvite" data-id="${r.id}">${icon("copy", 14)}Code kopiëren</button></div>
        <p class="note" style="margin-top:18px">Iedereen met deze code kan meelezen. Geef hem dus alleen aan mensen die je vertrouwt.</p>`);
    }
    if (dr.type === "chatJoin") {
      return drawer("Meedoen met een groep", `
        ${dr.error ? `<p class="err">${esc(dr.error)}</p>` : ""}
        <div class="field"><label for="join-code">Vul de code in die je hebt gekregen</label>
          <input id="join-code" class="code-input" maxlength="80" autocomplete="off" spellcheck="false" placeholder="ABCDEF">
          <small>De code bestaat uit 6 letters.</small></div>
        <button class="btn primary" data-act="chatDoJoin">Meedoen</button>`);
    }
    if (dr.type === "chatInfo") {
      const r = LQChat.rooms.find(x => x.id === dr.id);
      if (!r) return "";
      const senders = {};
      for (const m of LQChat.messages(r.id)) senders[m.fp] = m.mine ? "Jij" : m.name;
      return drawer("Groepsinstellingen", `
        <div class="set"><h3>Naam</h3>
          <div style="display:flex;gap:8px"><div class="field" style="flex:1;margin:0"><input id="rename" value="${esc(r.label)}" maxlength="40"></div><button class="btn" data-act="chatRename" data-id="${r.id}">Opslaan</button></div>
          <small class="muted" style="font-size:12px">Alleen jij ziet deze naam.</small>
        </div>
        <div class="set"><h3>Code van de groep</h3>
          ${codeBox(r)}
          <button class="btn sm" data-act="copyInvite" data-id="${r.id}" style="align-self:flex-start">${icon("copy", 13)}Code kopiëren</button>
        </div>
        <div class="set"><h3>Wie praten er mee</h3>
          <div class="kv">${Object.values(senders).map(n => `<div class="row"><span>${esc(n)}</span></div>`).join("") || `<div class="row"><span class="muted">Nog niemand heeft iets gestuurd</span></div>`}</div>
        </div>
        <div class="set">
          <details class="tech"><summary>Technische details over de beveiliging</summary>
            <div class="kv">
              <div class="row"><span>Binnenste laag</span><b>AES-256-GCM, sleutel uit de code</b></div>
              <div class="row"><span>Buitenste laag</span><b>AES-256-GCM, appsleutel</b></div>
              <div class="row"><span>Sleutelafleiding</span><b>PBKDF2-SHA256, 250.000×</b></div>
              <div class="row"><span>Afzender</span><b>ECDSA P-256 handtekening</b></div>
              <div class="row"><span>Tegen herhaling</span><b>uniek ID + tijdstempel</b></div>
            </div>
            <p class="note">Berichten gaan via ntfy.sh, dat alleen versleutelde tekst ziet en ze maximaal 12 uur bewaart. Je eigen geschiedenis staat versleuteld op deze computer.</p>
            <h3>Sleutelvingerafdrukken</h3>
            <p class="muted" style="margin:0;font-size:12.5px">Vergelijk een vingerafdruk met de persoon zelf om zeker te weten dat je met de echte persoon praat.</p>
            <div class="kv">${Object.entries(senders).map(([fp, n]) => `<div class="row"><span>${esc(n)}</span><b class="fp-me" style="font-size:12px">${esc(fp)}</b></div>`).join("")}
              <div class="row"><span>Dit apparaat</span><b class="fp-me" style="font-size:12px">${esc(LQChat.me?.fp || "")}</b></div></div>
          </details>
        </div>
        <div class="set"><button class="btn danger" data-act="chatLeave" data-id="${r.id}">${icon("leave", 14)}Groep verlaten</button></div>`);
    }
    return "";
  }

  async function chatAction(act, el) {
    try {
      if (act === "chatNew") { S.ui.drawer = { type: "chatNew" }; render(); focusIn("#room-label"); return; }
      if (act === "chatJoin") { S.ui.drawer = { type: "chatJoin" }; render(); focusIn("#join-code"); return; }
      if (act === "chatCreate") {
        const label = overlayEl.querySelector("#room-label")?.value.trim() || "Nieuwe groep";
        const { id, code } = await LQChat.createRoom(label);
        S.ui.room = id;
        S.ui.drawer = { type: "chatCreated", id, code };
        return render();
      }
      if (act === "chatDoJoin") {
        const { code, label } = parseInvite(overlayEl.querySelector("#join-code")?.value);
        try {
          S.ui.room = await LQChat.joinRoom(code, label);
          S.ui.drawer = null;
        } catch (e) {
          S.ui.drawer = { type: "chatJoin", error: e.message };
        }
        return render();
      }
      if (act === "chatSend") return sendComposer();
      if (act === "chatInfo") { S.ui.drawer = { type: "chatInfo", id: S.ui.room }; return render(); }
      if (act === "chatBack") { S.ui.room = null; return render(); }
      if (act === "chatRename") {
        const v = overlayEl.querySelector("#rename")?.value.trim();
        if (v) await LQChat.renameRoom(el.dataset.id, v);
        toast("Naam opgeslagen");
        return;
      }
      if (act === "chatLeave") {
        if (!confirm("Groep verlaten? De berichten op deze computer worden gewist.")) return;
        await LQChat.leaveRoom(el.dataset.id);
        S.ui.room = null;
        S.ui.drawer = null;
        return render();
      }
      if (act === "copyInvite") {
        const r = LQChat.rooms.find(x => x.id === el.dataset.id);
        if (!r) return;
        await navigator.clipboard.writeText(LQChat.normalizeCode(r.code));
        toast("Code gekopieerd");
      }
    } catch (e) {
      toast(e.message || "Er ging iets mis");
    }
  }

  function focusIn(sel) { setTimeout(() => overlayEl.querySelector(sel)?.focus(), 30); }

  let sending = false;
  async function sendComposer() {
    const ta = shellEl.querySelector("#composer");
    if (!ta || sending || !ta.value.trim()) return;
    const text = ta.value;
    sending = true;
    ta.value = "";
    try {
      await LQChat.send(S.ui.room, text);
    } catch (e) {
      const t = shellEl.querySelector("#composer");
      if (t && !t.value) t.value = text;
      toast(e.message || "Versturen mislukt");
    } finally {
      sending = false;
      shellEl.querySelector("#composer")?.focus();
    }
  }

  function onChatUpdate() {
    if ((S.view === "chat" || (S.panelOnly && S.ui.classicChat)) && S.ui.room && document.visibilityState === "visible") LQChat.markRead(S.ui.room);
    // Een open formulier in een lade niet verstoren
    if (S.ui.drawer && /^chat(New|Join)$/.test(S.ui.drawer.type)) return;
    render();
  }

  /* ---------- Lades en panelen ---------- */

  function drawer(title, body, actions = "", wide = false) {
    return `<div class="scrim" data-act="closeDrawer"></div>
      <aside class="drawer ${wide ? "wide" : ""}">
        <div class="drawer-h"><h2 class="cap">${esc(title)}</h2><div class="actions">${actions}<button class="btn ghost icon" data-act="closeDrawer" title="Sluiten">${icon("x")}</button></div></div>
        ${body.startsWith("<iframe") ? body : `<div class="drawer-b">${body}</div>`}
      </aside>`;
  }

  function overlayHtml() {
    const dr = S.ui.drawer;
    if (!dr) return "";
    if (dr.type === "ci") return checkinDetail(dr.date);
    if (dr.type === "ciForm") return ciFormDrawer();
    if (dr.type === "chEdit") return chEditDrawer();
    if (dr.type === "sessRefl") return reflectionDrawer();
    if (dr.type === "skAdd") return skillAddDrawer();
    if (dr.type === "skMeasure") return skillMeasureDrawer();
    if (dr.type === "reflEntry") return reflEntryDrawer();
    if (dr.type === "note") return noteDrawer();
    if (dr.type === "settings") return settingsDrawer();
    if (dr.type.startsWith("chat")) return chatDrawer(dr);
    if (dr.type === "panel") {
      const url = dr.url || ROUTES[dr.route](S.uid);
      return drawer(dr.title, `<iframe src="${url}" title="${esc(dr.title)}"></iframe>`,
        `<a class="btn sm ghost" href="${url}" target="_blank" rel="noopener">${icon("external", 14)}Nieuw tabblad</a>`, true);
    }
    return "";
  }

  const PANEL_TITLES = { checkin: "Check-in", challenges: "Challenges", notes: "Ideeën", growth: "Groei in beeld", sessions: "Inspiratiesessies" };

  const SET_TABS = [
    ["looks", "Looks"], ["colors", "Kleuren"], ["background", "Achtergrond"], ["shape", "Vorm"],
    ["layout", "Indeling"], ["dashboard", "Dashboard"], ["ai", "AI"], ["advanced", "Geavanceerd"]
  ];
  const SET_TABS_CLASSIC = [
    ["looks", "Looks"], ["colors", "Kleuren"], ["background", "Achtergrond"], ["shape", "Vorm"],
    ["page", "Pagina"], ["advanced", "Geavanceerd"]
  ];

  function settingsDrawer() {
    const s = S.settings;
    const tabList = S.panelOnly ? SET_TABS_CLASSIC : SET_TABS;
    const tab = tabList.some(([id]) => id === S.ui.setTab) ? S.ui.setTab : "looks";
    const seg = (key, opts) => `<div class="seg full">${opts.map(([v, l]) => `<button data-set="${key}" data-val="${v}" class="${s[key] === v ? "active" : ""}">${l}</button>`).join("")}</div>`;
    const sw = (key, label) => `<label class="row"><span>${label}</span><span class="switch"><input type="checkbox" data-setb="${key}" ${s[key] ? "checked" : ""}><span></span></span></label>`;
    const sel = (key, label, opts) => `<label class="row"><span>${label}</span><select data-sets="${key}">${opts.map(([v, l]) => `<option value="${v}" ${String(s[key]) === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>`;
    const range = (key, label, min, max, step, unit) => `<label class="row"><span>${label} <span class="muted">${s[key]}${unit}</span></span><input type="range" min="${min}" max="${max}" step="${step}" data-setr="${key}" value="${s[key]}"></label>`;
    const tiles = (key, opts) => `<div class="tiles">${opts.map(([v, l]) => `<button class="tile t-${key}-${v} ${s[key] === v ? "on" : ""}" data-set="${key}" data-val="${v}"><i></i><span>${l}</span></button>`).join("")}</div>`;

    const tabs = {
      looks: () => `
        <div class="set"><h3>Kies een look</h3>
          <p class="muted hint">Een look zet kleuren, achtergrond, vorm en lettertype in één keer. Daarna kun je alles nog los aanpassen.</p>
          <div class="looks">${LQ_LOOKS.map((l, i) => {
            const dark = l.set.theme === "dark";
            const b = l.set.gradient ? l.set.accent2 : l.set.accent;
            return `<button class="look" data-look="${i}" style="--a:${l.set.accent};--b:${b};--base:${dark ? "#111318" : "#f4f4f5"};--r:${Math.min(l.set.radius, 14)}px">
              <i><b></b><b></b><b></b></i><span>${l.name}</span></button>`;
          }).join("")}</div>
        </div>
        <div class="set"><h3>Deel je look</h3>
          <p class="muted hint">Kopieer de code van jouw look en stuur hem naar een vriend, of plak hier een code die je hebt gekregen.</p>
          <button class="btn sm" data-act="copyStyle" style="align-self:flex-start">${icon("copy", 13)}Mijn code kopiëren</button>
          <div style="display:flex;gap:8px"><div class="field" style="flex:1;margin:0"><input id="style-code" placeholder="Plak een code (LQ+...)" spellcheck="false"></div><button class="btn" data-act="importStyle">Toepassen</button></div>
        </div>`,
      colors: () => `
        <div class="set"><h3>Accentkleur</h3>
          <div class="swatches">${LQ_PRESETS.map(p => `<button class="swatch ${p.accent.toLowerCase() === s.accent.toLowerCase() ? "active" : ""}" style="--c:${p.accent}" title="${p.name}" data-set="accent" data-val="${p.accent}"></button>`).join("")}</div>
          <label class="row"><span>Eigen kleur</span><input type="color" data-setc="accent" value="${esc(s.accent)}"></label>
        </div>
        <div class="set"><h3>Verloop</h3>
          ${sw("gradient", "Knoppen en balken met een verloop")}
          <label class="row"><span>Tweede kleur</span><input type="color" data-setc="accent2" value="${esc(s.accent2)}"></label>
          <div class="grad-preview"></div>
        </div>
        <div class="set"><h3>Thema</h3>
          ${seg("theme", [["site", "Auto"], ["light", "Licht"], ["dark", "Donker"]])}
          ${sel("surface", "Oppervlak", [["zinc", "Neutraal"], ["midnight", "Middernacht"], ["stone", "Warm"], ["tinted", "Getint met accent"]])}
        </div>`,
      background: () => `
        <div class="set"><h3>Achtergrond</h3>
          ${tiles("background", [["plain", "Effen"], ["grid", "Raster"], ["dots", "Stippen"], ["gradient", "Verloop"], ["aurora", "Aurora"], ["image", "Eigen foto"]])}
        </div>
        <div class="set"><h3>Eigen foto</h3>
          <p class="muted hint">De foto blijft op deze computer en wordt nergens heen gestuurd.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <label class="btn sm">${icon("plus", 13)}${local.bgImage ? "Andere foto kiezen" : "Foto kiezen"}<input id="bg-file" type="file" accept="image/*" hidden></label>
            ${local.bgImage ? `<button class="btn sm ghost" data-act="removeBg">Foto verwijderen</button>` : ""}
          </div>
          ${local.bgImage ? `<div class="bg-thumb" style="background-image:url('${local.bgImage}')"></div>${range("bgBlur", "Vervagen", 0, 30, 1, "px")}${range("bgDim", "Verduisteren", 0, 90, 5, "%")}` : ""}
        </div>
        <div class="set"><h3>Effecten</h3>
          ${sw("glass", "Glaseffect op kaarten en balken")}
        </div>`,
      shape: () => `
        <div class="set"><h3>Kaarten</h3>
          ${tiles("cards", [["default", "Standaard"], ["float", "Zwevend"], ["flat", "Vlak"], ["outline", "Omlijnd"]])}
        </div>
        <div class="set"><h3>Vorm en tekst</h3>
          ${range("radius", "Afronding", 0, 30, 1, "px")}
          ${range("scale", "Tekstgrootte", 85, 125, 5, "%")}
          ${sel("font", "Lettertype", [["modern", "Modern"], ["rounded", "Rond"], ["condensed", "Smal"], ["serif", "Klassiek"], ["elegant", "Sierlijk"], ["hand", "Handschrift"], ["mono", "Code"]])}
          <label class="row"><span>Iconen</span></label>
          ${seg("iconWeight", [["thin", "Dun"], ["normal", "Normaal"], ["bold", "Dik"]])}
        </div>
        <div class="set"><h3>Beweging</h3>
          ${sw("motion", "Animaties")}
        </div>`,
      layout: () => `
        <div class="set"><h3>Navigatie</h3>
          ${seg("layout", [["sidebar", "Zijbalk"], ["topbar", "Bovenbalk"]])}
          ${s.layout === "sidebar" ? seg("side", [["left", "Links"], ["right", "Rechts"]]) + sw("sidebarCompact", "Compacte zijbalk") : ""}
          <label class="row"><span>Stijl van de balk</span></label>
          ${seg("sideStyle", [["default", "Standaard"], ["tinted", "Gekleurd"], ["blend", "Doorzichtig"]])}
        </div>
        <div class="set"><h3>Ruimte</h3>
          <label class="row"><span>Breedte van de inhoud</span></label>
          ${seg("width", [["narrow", "Smal"], ["normal", "Normaal"], ["wide", "Breed"], ["full", "Vol"]])}
          <label class="row"><span>Dichtheid</span></label>
          ${seg("density", [["cozy", "Ruim"], ["normal", "Normaal"], ["compact", "Compact"]])}
        </div>
        <div class="set"><h3>Persoonlijk</h3>
          ${sel("startView", "Startpagina", NAV.map(n => [n.id, n.label]))}
          <label class="row"><span>Naam in de begroeting</span><input class="mini-in" data-sett="nickname" value="${esc(s.nickname)}" placeholder="${esc(firstName(S.user?.name))}" maxlength="24"></label>
        </div>`,
      dashboard: () => `
        <div class="set"><h3>Blokken op het overzicht</h3>
          <div class="wl">${normalizedWidgets().map((w, i, all) => `<div>
            <span class="switch"><input type="checkbox" data-widget="${w.id}" ${w.on ? "checked" : ""}><span></span></span>
            <span>${esc(LQ_WIDGETS.find(x => x.id === w.id).name)}</span>
            <button class="btn ghost icon" data-wmove="${i}" data-dir="-1" ${i === 0 ? "disabled" : ""} title="Omhoog">${icon("up", 15)}</button>
            <button class="btn ghost icon" data-wmove="${i}" data-dir="1" ${i === all.length - 1 ? "disabled" : ""} title="Omlaag">${icon("down", 15)}</button>
          </div>`).join("")}</div>
          ${sw("hideSessions", "Inspiratiesessies verbergen")}
        </div>
        <div class="set"><h3>Check-in</h3>
          ${sw("block4", "4e blok gebruiken")}
          <small class="muted" style="font-size:12px">Zet dit uit als jouw school maar drie werkblokken per dag heeft.</small>
        </div>`,
      page: () => `
        <div class="set"><h3>Ruimte</h3>
          <label class="row"><span>Breedte van de inhoud</span></label>
          ${seg("width", [["narrow", "Smal"], ["normal", "Normaal"], ["wide", "Breed"], ["full", "Vol"]])}
        </div>
        <div class="set"><h3>Onderdelen</h3>
          ${sw("hideSessions", "Inspiratiesessies verbergen")}
          ${sw("hideFooter", "Voettekst onderaan verbergen")}
          ${sw("cleanIcons", "Nette iconen in plaats van de plaatjes van MyLearnQ")}
        </div>`,
      ai: () => aiSettings(s, sw, sel),
      advanced: () => {
        const css = S.panelOnly ? local.classicCss : local.customCss;
        const hint = S.panelOnly
          ? `Deze CSS geldt voor de originele site. Gebruik variabelen zoals <code>--lq-accent</code> en <code>--lq-radius</code>, of selectors als <code>header</code>, <code>main</code> en <code>main .bg-white</code>.`
          : `Voor wie verder wil gaan: schrijf je eigen CSS. Gebruik variabelen zoals <code>--accent</code>, <code>--panel</code> en <code>--r</code>, of klassen als <code>.card</code>, <code>.side</code> en <code>.btn</code>.`;
        const ph = S.panelOnly ? "header h1 { font-size: 26px; }&#10;main .bg-white { border-width: 2px; }" : ".card { border-width: 2px; }&#10;.hero h2 { font-size: 34px; }";
        return `
        <div class="set"><h3>Eigen CSS</h3>
          <p class="muted hint">${hint}</p>
          <textarea id="custom-css" class="code-in" rows="9" spellcheck="false" placeholder="${ph}">${esc(css)}</textarea>
          <div style="display:flex;gap:8px"><button class="btn sm primary" data-act="applyCss">Toepassen</button>${css ? `<button class="btn sm ghost" data-act="clearCss">Leegmaken</button>` : ""}</div>
        </div>
        <div class="set"><h3>Weergave</h3>
          ${seg("mode", [["rewrite", "Nieuwe UI"], ["classic", "Klassiek"], ["off", "Uit"]])}
          <button class="btn ghost" data-act="reset" style="align-self:flex-start">Alle instellingen terugzetten</button>
        </div>`;
      }
    };

    const body = `<div class="set-tabs">${tabList.map(([id, l]) => `<button data-settab="${id}" class="${tab === id ? "active" : ""}">${l}</button>`).join("")}</div>
      <div class="set-body">${tabs[tab]()}</div>`;
    return drawer("Instellingen", body);
  }

  /* ---------- Interactie ---------- */

  function save(patch) {
    S.settings = { ...S.settings, ...patch };
    chrome.storage.sync.set(patch);
    if (!applyMode()) render();
  }

  function setView(v) {
    S.view = v;
    S.ui.chDetail = null;
    try { sessionStorage.setItem("lq-view", v); } catch (e) {}
    render();
  }

  function refreshAll() {
    // Oude gegevens blijven zichtbaar tot de nieuwe binnen zijn
    Object.keys(S.data).forEach(k => ensure(k, true));
  }

  function toast(msg) {
    toastEl.innerHTML = `<div class="toast">${esc(msg)}</div>`;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { toastEl.innerHTML = ""; }, 2200);
  }

  app.addEventListener("click", e => {
    const el = e.target.closest("[data-nav],[data-act],[data-panel],[data-ch],[data-ci],[data-chf],[data-set],[data-wmove],[data-room],[data-ciform],[data-cikind],[data-cich],[data-cidur],[data-ciblock],[data-cidel],[data-ciitem],[data-look],[data-settab],[data-sessf],[data-edw],[data-edp],[data-kd],[data-kdpart],[data-kdcard],[data-rbrow],[data-rbph],[data-skf],[data-skpick],[data-skiv],[data-skw],[data-skscore],[data-rf],[data-note],[data-ncolor],[data-aiq]");
    if (!el || !app.contains(el)) return;
    const ds = el.dataset;

    if (ds.nav) return setView(ds.nav);
    if (ds.ciform) { e.stopPropagation(); return openCiForm(ds.ciform, ds.mode); }
    if (ds.cikind || ds.cich || ds.cidur || ds.ciblock || ds.cidel || ds.ciitem) return ciFormClick(ds);
    if (ds.panel) {
      e.stopPropagation();
      S.ui.drawer = { type: "panel", route: ds.panel, title: PANEL_TITLES[ds.panel] };
      return render();
    }
    if (ds.ch) { S.view = "challenges"; S.ui.chDetail = Number(ds.ch); return render(); }
    if (ds.ci) { S.ui.drawer = { type: "ci", date: ds.ci }; return render(); }
    if (ds.chf) { S.ui.chFilter = ds.chf; return render(); }
    if (ds.sessf) { S.ui.sessFilter = ds.sessf; return render(); }
    if (ds.edw || ds.edp) {
      const ed = S.ui.ed, key = ds.edw ? "worlds" : "perspectives", id = Number(ds.edw || ds.edp);
      ed[key] = ed[key].includes(id) ? ed[key].filter(x => x !== id) : [...ed[key], id];
      ed.dirty = true;
      return bumpEd();
    }
    if (ds.kd) { S.ui.kdSubject = ds.kd; S.ui.kdPart = null; return render(); }
    if (ds.kdpart) { S.ui.kdPart = ds.kdpart; return render(); }
    if (ds.kdcard) { S.ui.drawer = { type: "panel", url: ds.kdcard, title: ds.title || "Kerndoel" }; return render(); }
    if (ds.rbrow) return rbSave(Number(ds.rbrow), RB_CENTER[ds.rblv]);
    if (ds.rbph) {
      const id = Number(ds.rbph), c = S.ui.rbClosed || [];
      S.ui.rbClosed = c.includes(id) ? c.filter(x => x !== id) : [...c, id];
      return render();
    }
    if (ds.skf) { S.ui.skFilter = ds.skf; return render(); }
    if (ds.skpick) { S.ui.ed.skill = ds.skpick; S.ui.ed.iv = undefined; S.ui.ed.dirty = true; return bumpEd(); }
    if (ds.skiv) { S.ui.ed.iv = ds.skiv === "custom" ? null : Number(ds.skiv); S.ui.ed.error = ""; bumpEd(); if (ds.skiv === "custom") overlayEl.querySelector("#sk-custom")?.focus(); return; }
    if (ds.skw) { S.ui.ed.weeks = Number(ds.skw); return bumpEd(); }
    if (ds.skscore) { const ed = S.ui.ed; ed.scores[ds.skscore] = Number(ds.v); ed.dirty = true; ed.missing = (ed.missing || []).filter(x => x !== Number(ds.skscore)); return bumpEd(); }
    if (ds.rf) return openReflEntry(Number(ds.rf));
    if (ds.note) return openNote(Number(ds.note));
    if (ds.ncolor) { S.ui.ed.color = ds.ncolor; S.ui.ed.dirty = true; return bumpEd(); }
    if (ds.room) { S.ui.room = ds.room; LQChat.markRead(ds.room); return render(); }
    if (ds.act && ds.act.startsWith("chat") || ds.act === "copyInvite") return chatAction(ds.act, el);
    if (ds.aiq) return aiSend(ds.aiq);
    if (ds.act && ds.act.startsWith("ai")) return aiAction(ds.act);
    if (ds.set) return save({ [ds.set]: ds.val });
    if (ds.settab) { S.ui.setTab = ds.settab; return render(); }
    if (ds.look) { save({ ...LQ_LOOKS[Number(ds.look)].set }); return toast("Look " + LQ_LOOKS[Number(ds.look)].name + " toegepast"); }
    if (ds.wmove) {
      const list = normalizedWidgets();
      const i = Number(ds.wmove), j = i + Number(ds.dir);
      [list[i], list[j]] = [list[j], list[i]];
      return save({ widgets: list });
    }

    switch (ds.act) {
      case "customize": S.ui.drawer = { type: "settings" }; return render();
      case "openChat": S.ui.classicChat = !S.ui.classicChat; return render();
      case "closeChat": S.ui.classicChat = false; return render();
      case "closeDrawer": {
        const wasPanel = S.ui.drawer?.type === "panel";
        const f = openForm();
        if (f) {
          if (f.saving) return;
          if (f.dirty && !confirm("Je wijzigingen zijn nog niet opgeslagen. Toch sluiten?")) return;
        }
        S.ui.form = null;
        S.ui.ed = null;
        S.ui.drawer = null;
        if (wasPanel) { refreshAll(); toast("Gegevens bijgewerkt"); } else render();
        return;
      }
      case "toggleTheme": return save({ theme: isDark() ? "light" : "dark" });
      case "toggleCompact": return save({ sidebarCompact: !S.settings.sidebarCompact });
      case "refresh": refreshAll(); return toast("Vernieuwd");
      case "relogin": location.href = "/login"; return;
      case "chBack": S.ui.chDetail = null; return render();
      case "weekPrev": S.ui.weekOffset--; return render();
      case "weekNext": S.ui.weekOffset++; return render();
      case "weekNow": S.ui.weekOffset = 0; return render();
      case "reset":
        if (!confirm("Alle instellingen terugzetten? Je eigen CSS wordt ook gewist.")) return;
        local.customCss = "";
        local.classicCss = "";
        saveLocal({});
        return save({ ...LQ_DEFAULTS, mode: S.panelOnly ? "classic" : "rewrite" });
      case "copyStyle":
        navigator.clipboard.writeText(exportStyle()).then(() => toast("Code gekopieerd"), () => toast("Kopiëren lukte niet"));
        return;
      case "importStyle":
        try { importStyle(overlayEl.querySelector("#style-code")?.value); toast("Look toegepast"); } catch (err) { toast(err.message); }
        return;
      case "removeBg":
        local.bgImage = "";
        if (S.settings.background === "image") save({ background: "plain" });
        return saveLocal({});
      case "applyCss":
        saveLocal({ [S.panelOnly ? "classicCss" : "customCss"]: (overlayEl.querySelector("#custom-css")?.value || "").slice(0, 20000) });
        return toast("CSS toegepast");
      case "clearCss":
        saveLocal({ [S.panelOnly ? "classicCss" : "customCss"]: "" });
        return toast("Eigen CSS gewist");
      case "ciAdd": S.ui.form.add = newTask(); return bumpForm();
      case "ciCancelAdd": S.ui.form.add = null; S.ui.form.error = ""; return bumpForm();
      case "ciAddItem": if (addTask()) bumpForm(); return;
      case "ciSave": return saveCiForm(false);
      case "ciDraft": return saveCiForm(true);
      case "chNew": return openChEdit(null);
      case "chEdit": return openChEdit(Number(ds.id));
      case "edSave": return saveChallenge();
      case "edSqAdd":
        S.ui.ed.subQuestions.push(newSubQ());
        S.ui.ed.dirty = true;
        bumpEd();
        overlayEl.querySelector(".subq-row:last-child input")?.focus();
        return;
      case "edSqDel":
        S.ui.ed.subQuestions.splice(Number(ds.i), 1);
        S.ui.ed.dirty = true;
        return bumpEd();
      case "sessRegister": return sessionAction("register", Number(ds.id));
      case "sessUnregister": return sessionAction("unregister", Number(ds.id));
      case "sessReflect": return openReflection(Number(ds.id));
      case "sessReflSave": return saveReflection();
      case "kdBack": if (S.ui.kdPart) S.ui.kdPart = null; else S.ui.kdSubject = null; return render();
      case "skAdd": return openSkillAdd();
      case "skBackPick": S.ui.ed.skill = null; return bumpEd();
      case "skAddSave": return saveSkillAdd();
      case "skReq": return skillIvAction("requestCompletion", Number(ds.id), "Je coach krijgt een seintje");
      case "skCancel": return skillIvAction("cancelIntervention", Number(ds.id), "Aanvraag ingetrokken");
      case "skMeasure": return openSkillMeasure();
      case "skMeasureSave": return saveSkillMeasure();
      case "rfNew": return openReflEntry(null);
      case "rfSave": return saveReflEntry();
      case "rfDelete": return deleteReflEntry();
      case "noteNew": if (S.view !== "notes" && !S.data.notes) ensure("notes"); return openNote(null);
      case "noteSave": return saveNote();
      case "noteDelete": return deleteNote();
      case "chComplete": return challengeApi("completion", Number(ds.id));
      case "chPresent": return challengeApi("presentation", Number(ds.id));
      case "chDelete": return challengeApi("delete", Number(ds.id));
    }
  });

  app.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.rbr) return rbSave(Number(t.dataset.rbr), Number(t.value));
    if (t.id === "rb-ch") { S.ui.rbCh = Number(t.value); return render(); }
    if (t.dataset.setb) return save({ [t.dataset.setb]: t.checked });
    if (t.dataset.sets === "aiProvider") return save({ aiProvider: t.value, aiModel: "", aiBase: "" });
    if (t.dataset.sets) return save({ [t.dataset.sets]: t.value });
    if (t.dataset.setr) return save({ [t.dataset.setr]: Number(t.value) });
    if (t.dataset.setc) return save({ [t.dataset.setc]: t.value });
    if (t.dataset.sett) return save({ [t.dataset.sett]: t.value.trim() });
    if (t.id === "bg-file" && t.files[0]) {
      readImage(t.files[0])
        .then(img => { local.bgImage = img; save({ background: "image" }); saveLocal({}); toast("Foto ingesteld"); })
        .catch(err => toast(err.message));
      return;
    }
    if (t.dataset.widget) {
      const list = normalizedWidgets().map(w => w.id === t.dataset.widget ? { ...w, on: t.checked } : w);
      return save({ widgets: list });
    }
  });

  // Live voorbeeld tijdens het slepen, zonder elke stap op te slaan
  app.addEventListener("input", e => {
    const t = e.target;
    if (t.dataset.setr) {
      S.settings[t.dataset.setr] = Number(t.value);
      applyTheme();
      const lbl = t.closest(".row")?.querySelector(".muted");
      if (lbl) lbl.textContent = t.value + (/^(radius|bgBlur)$/.test(t.dataset.setr) ? "px" : "%");
    }
    if (t.dataset.setc) { S.settings[t.dataset.setc] = t.value; applyTheme(); }
    // Check-informulier: alleen de staat bijwerken, niet opnieuw tekenen tijdens het typen
    const f = S.ui.form;
    if (f && t.dataset.cif) {
      if (t.dataset.cif === "__checkout") f.checkout = t.value; else f.fields[t.dataset.cif] = t.value;
      f.dirty = true;
    }
    if (f?.add && t.dataset.cia) {
      const a = f.add;
      if (t.dataset.cia === "target") { a.target = Number(t.value); t.parentElement.querySelector(".goal-v").textContent = t.value + "%"; }
      else if (t.dataset.cia === "duration") a.duration = Number(t.value) || 0;
      else a.description = t.value;
      f.dirty = true;
    }
    if (f && t.dataset.cip) {
      f.progress[t.dataset.cip] = Number(t.value);
      t.parentElement.querySelector(".goal-v").textContent = t.value + "%";
      const tot = overlayEl.querySelector(".co-total");
      if (tot) tot.textContent = checkoutTotal(f);
      f.dirty = true;
    }
    const ed = S.ui.ed;
    if (ed && t.dataset.ed) { ed[t.dataset.ed] = t.value; ed.dirty = true; }
    if (ed && t.dataset.edsq) { ed.subQuestions[Number(t.dataset.edsq)].text = t.value; ed.dirty = true; }
    if (ed && t.dataset.refl) { ed.answers[t.dataset.refl] = t.value; ed.dirty = true; }
    if (ed && t.dataset.rfq) { ed.answers[t.dataset.rfq] = t.value; ed.dirty = true; }
    if (ed && "notetext" in t.dataset) { ed.content = t.value; ed.dirty = true; }
    if (ed && "skcustom" in t.dataset) {
      ed.custom = t.value; ed.dirty = true;
      const btn = overlayEl.querySelector('[data-act="skAddSave"]');
      if (btn && !ed.saving) btn.disabled = !t.value.trim();
    }
    if (t.id === "chq") {
      S.ui.chQuery = t.value;
      const pos = t.selectionStart;
      render();
      const inp = shellEl.querySelector("#chq");
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && S.ui.drawer) {
      if (openForm()?.dirty) return;
      S.ui.drawer = null;
      S.ui.form = null;
      S.ui.ed = null;
      render();
    } else if (e.key === "Escape" && S.panelOnly && S.ui.classicChat) {
      S.ui.classicChat = false;
      render();
    }
  });
  app.addEventListener("keydown", e => {
    const t = e.target;
    if (t.id === "composer" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendComposer(); }
    if (t.id === "ai-composer" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); aiSend(); }
    if (t.id === "ai-key" && e.key === "Enter") aiAction("aiKeySave");
    if (t.id === "join-code" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); chatAction("chatDoJoin"); }
    if (t.id === "room-label" && e.key === "Enter") chatAction("chatCreate");
  });
  app.addEventListener("input", e => {
    if (e.target.id === "composer" || e.target.id === "ai-composer") { e.target.style.height = "auto"; e.target.style.height = Math.min(140, e.target.scrollHeight) + "px"; }
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => S.settings.theme === "site" && render());

  /* ---------- Opstarten ---------- */

  function initialView() {
    const p = location.pathname;
    if (p.startsWith("/checkin")) return "checkin";
    if (p.startsWith("/challenges")) return "challenges";
    if (p.startsWith("/notion")) return "notes";
    if (p.startsWith("/growth")) return "growth";
    if (p.startsWith("/sessions") && showSessions()) return "sessions";
    if (p.startsWith("/courses")) return "kerndoelen";
    if (p.startsWith("/rubric-progress")) return "rubrics";
    if (p.startsWith("/skill")) return "skills";
    if (p.startsWith("/reflection")) return "reflection";
    if (sessionStorage.getItem("lq-view") === "chat") return "chat";
    let v = null;
    try { v = sessionStorage.getItem("lq-view"); } catch (e) {}
    return v || S.settings.startView || "dashboard";
  }

  // Klassieke weergave: de originele site blijft zichtbaar. Wij zetten een tandwiel en
  // een chatknop in de kop van de site, met hetzelfde paneel en dezelfde chat als in de nieuwe UI
  function setPanelOnly(on) {
    S.panelOnly = on;
    host.classList.toggle("panel-only", on);
    app.classList.toggle("panel-only", on);
    if (!on) { headerObs?.disconnect(); headerObs = null; document.querySelector(".lq-hbtns")?.remove(); S.ui.classicChat = false; }
  }

  let headerObs = null, headerBtns = null;
  function ensureHeaderButtons() {
    if (!S.panelOnly) return false;
    if (!headerBtns) {
      headerBtns = document.createElement("div");
      headerBtns.className = "lq-hbtns";
      headerBtns.innerHTML = `<button type="button" class="lq-hbtn" data-lq="chat" title="Chat" aria-label="Chat">${icon("chat", 18)}<em class="lq-badge" hidden></em></button>
        <button type="button" class="lq-hbtn" data-lq="settings" title="MyLearnQ+ instellingen" aria-label="Instellingen">${icon("gear", 18)}</button>`;
      headerBtns.addEventListener("click", e => {
        const b = e.target.closest("[data-lq]");
        if (!b) return;
        if (b.dataset.lq === "chat") S.ui.classicChat = !S.ui.classicChat;
        else S.ui.drawer = S.ui.drawer?.type === "settings" ? null : { type: "settings" };
        render();
      });
    }
    // Rechts in de kop, voor de knoppen van de site zelf. Svelte tekent de kop soms
    // opnieuw, dus we zetten de knoppen terug als ze verdwijnen.
    const header = document.querySelector("body > :not(#lq-host) header");
    if (header && !header.contains(headerBtns)) {
      const slot = header.children.length > 1 ? header.lastElementChild : header;
      slot.prepend(headerBtns);
    }
    if (!headerObs && document.body) {
      let queued = false;
      headerObs = new MutationObserver(() => {
        if (queued || headerBtns.isConnected) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; if (ensureHeaderButtons()) render(); });
      });
      headerObs.observe(document.body, { childList: true, subtree: true });
    }
    return headerBtns.isConnected;
  }

  function updateBadge() {
    const em = headerBtns?.querySelector(".lq-badge");
    if (!em) return;
    const n = S.chatReady ? LQChat.rooms.reduce((a, r) => a + LQChat.unread(r.id), 0) : 0;
    em.hidden = !n;
    em.textContent = n > 9 ? "9+" : n;
  }

  function renderPanel() {
    const inHeader = ensureHeaderButtons();
    const open = !!S.ui.classicChat;
    if (!open) lastShell = "";
    const key = ["panel", open, S.ui.room, !!S.chatReady].join("|");
    const same = key === lastShell;
    const kept = keepInputs();
    const msgsEl = shellEl.querySelector(".msgs");
    const nearBottom = !msgsEl || msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 80;
    const msgsTop = msgsEl ? msgsEl.scrollTop : 0;
    // Zonder kop van de site (bijvoorbeeld op een lege pagina) staan de knoppen zelf rechtsboven
    const fab = inHeader ? "" : `<div class="fab-row">
      <button class="btn icon" data-act="openChat" title="Chat">${icon("chat")}</button>
      <button class="btn icon" data-act="customize" title="Instellingen">${icon("gear")}</button></div>`;
    const chat = open ? `<section class="cchat">
      <div class="cchat-h"><b>${icon("chat", 16)} Chat</b><button class="btn ghost icon" data-act="closeChat" title="Sluiten">${icon("x")}</button></div>
      ${chatView()}</section>` : "";
    shellEl.innerHTML = fab + chat;
    shellEl.classList.toggle("still", same);
    restoreInputs(kept);
    const m = shellEl.querySelector(".msgs");
    if (m) m.scrollTop = !same || nearBottom ? m.scrollHeight : msgsTop;
    lastShell = open ? key : "";
    renderOverlay();
    updateBadge();
  }

  // Chat één keer starten, met de naam als "Voornaam L."
  function startChat(user) {
    if (S.chatStarted || !user) return;
    S.chatStarted = true;
    const parts = String(user.name || "").split(",");
    const display = ((parts[1] || parts[0]).trim().split(" ")[0] + " " + (parts[1] ? parts[0].trim()[0] + "." : "")).trim();
    LQChat.init(display, onChatUpdate)
      .then(() => { S.chatReady = true; render(); })
      .catch(e => { S.chatErr = e.message || String(e); render(); });
  }

  // Schakelt tussen nieuwe UI, klassieke weergave en uit, alleen als de modus echt verandert
  let activeMode = null;
  function applyMode() {
    const m = S.settings.mode;
    if (m === activeMode) return false;
    activeMode = m;
    if (m === "rewrite") {
      setPanelOnly(false);
      lastShell = "";
      if (!S.uid) boot(); else { mount(); render(); }
    } else if (m === "classic") {
      if (S.ui.drawer?.type !== "settings") S.ui.drawer = null;
      bootPanel();
    } else host.remove();
    return true;
  }

  function bootPanel() {
    setPanelOnly(true);
    lastShell = "";
    shellEl.innerHTML = "";
    mount();
    render();
    if (!S.user) {
      fetchRoute("/student")
        .then(root => { S.root = root; S.user = root.dbUser || root.user; S.uid = S.user?.userId; startChat(S.user); })
        .catch(() => {});
    } else startChat(S.user);
  }

  async function boot() {
    setPanelOnly(false);
    mount();
    shellEl.innerHTML = `<div class="main" style="grid-column:1/-1"><div class="loader"><div class="spin"></div></div></div>`;
    applyTheme();
    showSplash();
    try {
      const root = await fetchRoute("/student");
      S.root = root;
      S.user = root.dbUser || root.user;
      S.uid = S.user?.userId;
      if (!S.uid) throw new AuthError();
    } catch (e) {
      S.error = "auth";
      return render();
    }
    S.view = initialView();
    render();
    startChat(S.user);
  }

  chrome.storage.sync.get(LQ_DEFAULTS, stored => {
    S.settings = { ...LQ_DEFAULTS, ...stored };
    chrome.storage.local.get({ lqBgImage: "", lqCustomCss: "", lqClassicCss: "", lqAiKeys: {} }, l => {
      local.aiKeys = l.lqAiKeys || {};
      local.bgImage = l.lqBgImage || "";
      local.customCss = l.lqCustomCss || "";
      local.classicCss = l.lqClassicCss || "";
      applyMode();
    });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync") return;
    for (const [k, { newValue }] of Object.entries(changes)) S.settings[k] = newValue;
    if (applyMode()) return;
    if (S.panelOnly || (S.settings.mode === "rewrite" && S.uid)) render();
  });
})();

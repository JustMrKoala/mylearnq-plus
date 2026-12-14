// Achtergrond van MyLearnQ+. Alleen nodig voor de AI-assistent (experimenteel):
// verzoeken naar de AI provider gaan via hier, zodat de site van MyLearnQ ze niet
// blokkeert en je sleutel nooit in de pagina zelf terechtkomt.

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

async function proxy({ url, headers, body }) {
  let u;
  try { u = new URL(url); } catch (e) { return { error: "Ongeldig adres van de AI." }; }
  const local = LOCAL_HOSTS.includes(u.hostname);
  if (u.protocol !== "https:" && !(u.protocol === "http:" && local)) return { error: "Alleen https adressen (of http op je eigen computer) zijn toegestaan." };
  try {
    const r = await fetch(u.href, { method: "POST", headers, body, credentials: "omit", referrerPolicy: "no-referrer" });
    return { status: r.status, text: await r.text() };
  } catch (e) {
    const granted = await chrome.permissions.contains({ origins: [u.origin + "/*"] }).catch(() => false);
    const hint = granted
      ? (local ? " Draait je lokale AI? Bij Ollama moet OLLAMA_ORIGINS ook chrome-extension://* toestaan." : " Controleer het adres en je internet.")
      : " Mogelijk blokkeert de provider verzoeken uit de browser. Geef de extensie toegang tot dit adres en probeer het opnieuw.";
    return { error: "Kon de AI niet bereiken." + hint, code: granted ? "offline" : "network", origin: u.origin };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return;
  if (msg?.type === "lq-ai") {
    proxy(msg).then(sendResponse);
    return true;
  }
  if (msg?.type === "lq-ai-grant" && /^https?:\/\/[^/]+$/.test(msg.origin || "")) {
    chrome.tabs.create({ url: chrome.runtime.getURL("grant.html?o=" + encodeURIComponent(msg.origin)) });
  }
});

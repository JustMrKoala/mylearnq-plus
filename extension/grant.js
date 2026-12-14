// Vraagt toestemming om de AI provider te bereiken. Dat kan alleen vanaf een
// pagina van de extensie zelf, na een klik.
const origin = new URLSearchParams(location.search).get("o") || "";
const valid = /^https:\/\/[^/]+$|^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin);
const status = document.getElementById("status");
document.getElementById("origin").textContent = origin || "(onbekend)";

if (!valid) {
  document.getElementById("go").disabled = true;
  status.textContent = "Dit adres is niet geldig.";
}

document.getElementById("go").addEventListener("click", async () => {
  try {
    const ok = await chrome.permissions.request({ origins: [origin + "/*"] });
    status.textContent = ok ? "Gelukt. Je kunt dit tabblad sluiten en je vraag opnieuw sturen." : "Geen toegang gegeven.";
  } catch (e) {
    status.textContent = "Dat lukte niet: " + (e.message || e);
  }
});

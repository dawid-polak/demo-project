/* theme.js — motyw jasny/ciemny z trybem automatycznym */
window.Theme = (function () {
  const KEY = "wms.theme";
  const ORDER = ["auto", "light", "dark"];
  const LABELS = {
    auto: "Motyw: automatyczny (wg systemu)",
    light: "Motyw: jasny",
    dark: "Motyw: ciemny",
  };

  const media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  /* Preferencja trzymana osobno od wms.data.v1 — tamten klucz jest eksportowany
     do backupu magazynu i czyszczony przez „Reset demo data”. */
  function pref() {
    try {
      const saved = localStorage.getItem(KEY);
      return ORDER.indexOf(saved) === -1 ? "auto" : saved;
    } catch (err) {
      return "auto";
    }
  }

  function resolve(preference) {
    if (preference === "auto") return media && media.matches ? "dark" : "light";
    return preference;
  }

  /* data-theme dostaje zawsze konkretną wartość, nigdy „auto” — CSS zna tylko
     dwa stany. data-theme-pref służy wyłącznie ikonie przełącznika. */
  function apply() {
    const preference = pref();
    const root = document.documentElement;
    root.setAttribute("data-theme", resolve(preference));
    root.setAttribute("data-theme-pref", preference);
    const btn = document.getElementById("themeToggle");
    if (btn) btn.setAttribute("title", LABELS[preference]);
    return preference;
  }

  function set(preference) {
    try {
      localStorage.setItem(KEY, preference);
    } catch (err) {
      console.warn("Nie udało się zapisać motywu.", err);
    }
    apply();
  }

  function cycle() {
    const next = ORDER[(ORDER.indexOf(pref()) + 1) % ORDER.length];
    set(next);
    if (window.UI && UI.toast) UI.toast(LABELS[next], "");
    return next;
  }

  function start() {
    apply();
    const btn = document.getElementById("themeToggle");
    if (btn) btn.addEventListener("click", cycle);
    /* W trybie automatycznym reagujemy na zmianę ustawień systemu na żywo. */
    if (media && media.addEventListener) {
      media.addEventListener("change", function () {
        if (pref() === "auto") apply();
      });
    }
  }

  return { KEY, ORDER, LABELS, pref, resolve, apply, set, cycle, start };
})();

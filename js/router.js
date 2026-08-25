/* router.js — prosty router oparty na hashu */
window.Router = (function () {
  const routes = {
    dashboard: { title: "Dashboard", render: (c) => Dashboard.render(c) },
    products: { title: "Produkty", render: (c) => Products.render(c) },
    history: { title: "Historia operacji", render: (c) => HistoryView.render(c) },
    settings: { title: "Ustawienia", render: (c) => Settings.render(c) },
  };

  function current() {
    const name = (location.hash || "#/dashboard").replace("#/", "");
    return routes[name] ? name : "dashboard";
  }

  function render() {
    const name = current();
    const route = routes[name];
    const view = document.getElementById("view");
    const actionsBar = document.getElementById("topbarActions");
    document.getElementById("pageTitle").textContent = route.title;
    document.title = route.title + " — Magazyn";
    view.innerHTML = "";
    actionsBar.innerHTML = "";

    const actions = route.render(view) || [];
    actions.forEach((a) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn " + (a.variant || "");
      btn.textContent = a.label;
      btn.addEventListener("click", a.onClick);
      actionsBar.appendChild(btn);
    });

    document.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.toggle("active", link.getAttribute("data-route") === name);
    });
    document.getElementById("sidebar").classList.remove("open");
  }

  function start() {
    window.addEventListener("hashchange", render);
    document.addEventListener("data:changed", render);
    if (!location.hash) location.hash = "#/dashboard";
    render();
  }

  return { start, render, current };
})();

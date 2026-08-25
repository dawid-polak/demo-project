/* ui.js — pomocniki interfejsu: modal, toasty, formatowanie */
window.UI = (function () {
  const backdrop = document.getElementById("modalBackdrop");
  const titleEl = document.getElementById("modalTitle");
  const bodyEl = document.getElementById("modalBody");
  const footEl = document.getElementById("modalFoot");

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        if (k === "class") node.className = attrs[k];
        else if (k === "html") node.innerHTML = attrs[k];
        else if (k === "text") node.textContent = attrs[k];
        else if (k.slice(0, 2) === "on") node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach((c) => node.appendChild(typeof c === "string" ? document.createTextNode(c) : c));
    return node;
  }

  function escapeHtml(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[c]);
  }

  function money(value) {
    return (Number(value) || 0).toLocaleString("pl-PL", { style: "currency", currency: "PLN" });
  }

  function number(value) {
    return (Number(value) || 0).toLocaleString("pl-PL");
  }

  function dateTime(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "—";
    return d.toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
  }

  function openModal(options) {
    titleEl.textContent = options.title || "";
    bodyEl.innerHTML = "";
    footEl.innerHTML = "";
    if (typeof options.body === "string") bodyEl.innerHTML = options.body;
    else if (options.body) bodyEl.appendChild(options.body);
    (options.actions || []).forEach((a) => {
      footEl.appendChild(el("button", { class: "btn " + (a.variant || ""), onclick: a.onClick, type: "button" }, [a.label]));
    });
    backdrop.hidden = false;
    const focusable = bodyEl.querySelector("input, select, textarea");
    if (focusable) focusable.focus();
  }

  function closeModal() {
    backdrop.hidden = true;
    bodyEl.innerHTML = "";
    footEl.innerHTML = "";
  }

  function confirm(options) {
    openModal({
      title: options.title || "Potwierdź",
      body: el("p", { text: options.message || "Czy chcesz kontynuować?" }),
      actions: [
        { label: options.cancelLabel || "Anuluj", onClick: closeModal },
        {
          label: options.confirmLabel || "Potwierdź",
          variant: options.danger ? "btn-danger" : "btn-primary",
          onClick: function () {
            closeModal();
            options.onConfirm();
          },
        },
      ],
    });
  }

  function toast(message, type) {
    const box = document.getElementById("toasts");
    const node = el("div", { class: "toast " + (type || ""), text: message });
    box.appendChild(node);
    setTimeout(() => node.remove(), 3200);
  }

  document.getElementById("modalClose").addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) closeModal();
  });

  return { el, escapeHtml, money, number, dateTime, openModal, closeModal, confirm, toast };
})();

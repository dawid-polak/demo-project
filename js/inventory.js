/* inventory.js — operacje magazynowe: przyjęcie, wydanie, korekta */
window.Inventory = (function () {
  const TYPES = {
    receipt: "Przyjęcie",
    issue: "Wydanie",
    adjustment: "Korekta stanu",
    initial: "Stan początkowy",
  };

  function typeLabel(type) {
    return TYPES[type] || type;
  }

  function log(product, type, change, before, after, note) {
    Storage.update((data) => {
      data.movements.unshift({
        id: Storage.uid("m"),
        date: Storage.nowISO(),
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        type,
        change,
        before,
        after,
        note: note || "",
      });
    });
  }

  function movements() {
    return Storage.load()
      .movements.slice()
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function forProduct(productId) {
    return movements().filter((m) => m.productId === productId);
  }

  /* Ranking rotacji: suma wydanych sztuk w oknie ostatnich N dni.
     Liczony wyłącznie z historii ruchów, bez sięgania do Products — dzięki temu
     produkt usunięty z katalogu nadal pojawia się w zestawieniu. */
  function topRotating(options) {
    const opts = options || {};
    const days = opts.days || 30;
    const limit = opts.limit || 5;
    const since = Date.now() - days * 86400000;
    const totals = {};

    movements().forEach((m) => {
      if (m.type !== "issue") return;
      const time = new Date(m.date).getTime();
      if (!Number.isFinite(time) || time < since) return;
      if (!totals[m.productId]) {
        totals[m.productId] = {
          productId: m.productId,
          productName: m.productName,
          sku: m.sku,
          issued: 0,
          operations: 0,
        };
      }
      totals[m.productId].issued += Math.abs(m.change);
      totals[m.productId].operations += 1;
    });

    return Object.keys(totals)
      .map((id) => totals[id])
      .sort((a, b) => b.issued - a.issued || a.productName.localeCompare(b.productName, "pl"))
      .slice(0, limit);
  }

  function apply(productId, type, value, note) {
    const product = Products.byId(productId);
    if (!product) return { ok: false, error: "Produkt nie istnieje." };
    const before = product.quantity;
    let after;
    if (type === "receipt") after = before + value;
    else if (type === "issue") {
      if (value > before) return { ok: false, error: "Nie można wydać więcej niż stan magazynowy (" + before + " szt.)." };
      after = before - value;
    } else after = value;

    if (after < 0) return { ok: false, error: "Stan magazynowy nie może być ujemny." };
    if (after === before) return { ok: false, error: "Operacja nie zmienia stanu magazynowego." };

    Storage.update((data) => {
      const p = data.products.find((x) => x.id === productId);
      p.quantity = after;
      p.updatedAt = Storage.nowISO();
    });
    log(product, type, after - before, before, after, note);
    return { ok: true, before, after };
  }

  function openOperation(product, type) {
    const isAdjust = type === "adjustment";
    const body = UI.el("div");
    body.innerHTML = `
      <p class="hint">${UI.escapeHtml(product.name)} (${UI.escapeHtml(product.sku)}) — aktualny stan:
        <strong>${UI.number(product.quantity)} szt.</strong></p>
      <div class="form-grid" style="margin-top:12px">
        <div class="field">
          <label for="opQty">${isAdjust ? "Nowy stan magazynowy" : "Ilość (szt.)"}</label>
          <input id="opQty" type="number" min="0" step="1" value="${isAdjust ? product.quantity : 1}" />
          <span class="error-text" id="opError"></span>
        </div>
        <div class="field">
          <label for="opNote">Notatka</label>
          <input id="opNote" placeholder="np. dostawa, wydanie na produkcję" />
        </div>
      </div>
    `;
    UI.openModal({
      title: typeLabel(type),
      body,
      actions: [
        { label: "Anuluj", onClick: UI.closeModal },
        {
          label: "Zatwierdź",
          variant: "btn-primary",
          onClick: function () {
            const value = parseInt(document.getElementById("opQty").value, 10);
            const note = document.getElementById("opNote").value.trim();
            const errEl = document.getElementById("opError");
            if (!Number.isFinite(value) || value < 0 || (!isAdjust && value === 0)) {
              errEl.textContent = isAdjust ? "Podaj poprawny stan (>= 0)." : "Podaj ilość większą od 0.";
              return;
            }
            const res = apply(product.id, type, value, note);
            if (!res.ok) {
              errEl.textContent = res.error;
              return;
            }
            UI.closeModal();
            UI.toast(typeLabel(type) + ": stan " + res.before + " → " + res.after + " szt.", "success");
          },
        },
      ],
    });
  }

  return { TYPES, typeLabel, log, movements, forProduct, topRotating, apply, openOperation };
})();

/* dashboard.js — ekran główny z podsumowaniem magazynu */
window.Dashboard = (function () {
  function stats() {
    const products = Products.all();
    const totalUnits = products.reduce((s, p) => s + p.quantity, 0);
    const value = products.reduce((s, p) => s + p.quantity * p.price, 0);
    const low = products.filter((p) => Products.statusOf(p).key === "low");
    const out = products.filter((p) => Products.statusOf(p).key === "out");
    return { count: products.length, totalUnits, value, low, out };
  }

  function render(container) {
    const s = stats();
    const lowAndOut = Products.all()
      .filter((p) => p.quantity <= p.minStock)
      .sort((a, b) => a.quantity - b.quantity);
    const recent = Inventory.movements().slice(0, 8);
    const rotating = Inventory.topRotating({ days: 30, limit: 5 });

    container.innerHTML = `
      <div class="cards">
        <div class="card"><div class="card-label">Produkty</div><div class="card-value">${UI.number(s.count)}</div><div class="card-hint">pozycji w katalogu</div></div>
        <div class="card"><div class="card-label">Łączna liczba sztuk</div><div class="card-value">${UI.number(s.totalUnits)}</div><div class="card-hint">na magazynie</div></div>
        <div class="card"><div class="card-label">Wartość magazynu</div><div class="card-value">${UI.money(s.value)}</div><div class="card-hint">ilość × cena</div></div>
        <div class="card"><div class="card-label">Niski stan</div><div class="card-value">${UI.number(s.low.length)}</div><div class="card-hint">na poziomie minimum lub poniżej</div></div>
        <div class="card"><div class="card-label">Bez zapasu</div><div class="card-value">${UI.number(s.out.length)}</div><div class="card-hint">stan 0 szt.</div></div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Niski stan magazynowy</h2><span class="hint">ilość ≤ minimalny poziom zapasu</span></div>
        ${
          lowAndOut.length
            ? `<div class="table-wrap"><table>
                <thead><tr><th>Nazwa / SKU</th><th>Kategoria</th><th class="num">Stan</th><th class="num">Min.</th><th>Lokalizacja</th><th>Status</th><th class="num">Akcje</th></tr></thead>
                <tbody>${lowAndOut
                  .map((p) => {
                    const st = Products.statusOf(p);
                    return `<tr class="clickable" data-id="${p.id}">
                      <td><strong>${UI.escapeHtml(p.name)}</strong><br /><span class="hint">${UI.escapeHtml(p.sku)}</span></td>
                      <td>${UI.escapeHtml(p.category)}</td>
                      <td class="num">${UI.number(p.quantity)}</td>
                      <td class="num">${UI.number(p.minStock)}</td>
                      <td>${UI.escapeHtml(p.location || "—")}</td>
                      <td><span class="badge ${st.cls}">${st.label}</span></td>
                      <td><div class="row-actions"><button class="btn btn-sm" data-act="receipt">Przyjęcie</button></div></td>
                    </tr>`;
                  })
                  .join("")}</tbody></table></div>`
            : '<div class="empty">Wszystkie produkty mają wystarczający zapas.</div>'
        }
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Najszybciej rotujące produkty</h2><span class="hint">suma wydań z ostatnich 30 dni</span></div>
        ${
          rotating.length
            ? `<div class="table-wrap"><table>
                <thead><tr><th>Nazwa / SKU</th><th>Kategoria</th><th class="num">Wydano</th><th class="num">Operacje</th><th class="num">Stan obecny</th></tr></thead>
                <tbody>${rotating
                  .map((r) => {
                    const p = Products.byId(r.productId);
                    return `<tr class="${p ? "clickable" : ""}"${p ? ` data-id="${p.id}"` : ""}>
                      <td><strong>${UI.escapeHtml(r.productName)}</strong><br /><span class="hint">${UI.escapeHtml(r.sku)}</span></td>
                      <td>${p ? UI.escapeHtml(p.category) : "—"}</td>
                      <td class="num">${UI.number(r.issued)}</td>
                      <td class="num">${UI.number(r.operations)}</td>
                      <td class="num">${p ? UI.number(p.quantity) : "—"}</td>
                    </tr>`;
                  })
                  .join("")}</tbody></table></div>`
            : '<div class="empty">Brak wydań w ostatnich 30 dniach.</div>'
        }
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Ostatnie operacje</h2><a class="btn btn-sm" href="#/history">Zobacz wszystkie</a></div>
        ${
          recent.length
            ? `<div class="table-wrap"><table>
                <thead><tr><th>Data</th><th>Produkt</th><th>Typ</th><th class="num">Zmiana</th><th class="num">Po operacji</th></tr></thead>
                <tbody>${recent
                  .map(
                    (m) => `<tr>
                      <td>${UI.dateTime(m.date)}</td>
                      <td>${UI.escapeHtml(m.productName)}<br /><span class="hint">${UI.escapeHtml(m.sku)}</span></td>
                      <td>${Inventory.typeLabel(m.type)}</td>
                      <td class="num">${m.change > 0 ? "+" : ""}${UI.number(m.change)}</td>
                      <td class="num">${UI.number(m.after)}</td>
                    </tr>`
                  )
                  .join("")}</tbody></table></div>`
            : '<div class="empty">Brak operacji magazynowych.</div>'
        }
      </div>
    `;

    container.querySelectorAll("tbody tr[data-id]").forEach((tr) => {
      const product = Products.byId(tr.getAttribute("data-id"));
      tr.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-act]");
        if (btn) {
          e.stopPropagation();
          Inventory.openOperation(product, btn.getAttribute("data-act"));
        } else {
          Products.openDetails(product);
        }
      });
    });

    return [{ label: "Nowy produkt", variant: "btn-primary", onClick: () => Products.openForm(null) }];
  }

  return { render, stats };
})();

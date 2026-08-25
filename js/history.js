/* history.js — ekran historii operacji magazynowych */
window.HistoryView = (function () {
  const filters = { q: "", type: "" };

  function list() {
    const q = filters.q.trim().toLowerCase();
    return Inventory.movements().filter((m) => {
      const matchQ = !q || m.productName.toLowerCase().includes(q) || m.sku.toLowerCase().includes(q);
      const matchT = !filters.type || m.type === filters.type;
      return matchQ && matchT;
    });
  }

  function renderTable() {
    const panel = document.getElementById("historyTable");
    if (!panel) return;
    const rows = list();
    if (!rows.length) {
      panel.innerHTML = '<div class="empty">Brak operacji do wyświetlenia.</div>';
      return;
    }
    panel.innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr><th>Data</th><th>Produkt</th><th>SKU</th><th>Typ operacji</th><th class="num">Zmiana</th><th class="num">Stan przed</th><th class="num">Stan po</th><th>Notatka</th></tr></thead>
        <tbody>${rows
          .map(
            (m) => `<tr>
              <td>${UI.dateTime(m.date)}</td>
              <td>${UI.escapeHtml(m.productName)}</td>
              <td>${UI.escapeHtml(m.sku)}</td>
              <td>${Inventory.typeLabel(m.type)}</td>
              <td class="num">${m.change > 0 ? "+" : ""}${UI.number(m.change)}</td>
              <td class="num">${UI.number(m.before)}</td>
              <td class="num">${UI.number(m.after)}</td>
              <td>${UI.escapeHtml(m.note || "—")}</td>
            </tr>`
          )
          .join("")}</tbody>
      </table></div>
    `;
  }

  function render(container) {
    container.innerHTML = `
      <div class="panel" style="margin-top:0">
        <div class="panel-body">
          <div class="filters">
            <div class="field" style="flex:2 1 240px">
              <label for="hq">Szukaj (produkt lub SKU)</label>
              <input id="hq" value="${UI.escapeHtml(filters.q)}" />
            </div>
            <div class="field" style="flex:1 1 180px">
              <label for="ht">Typ operacji</label>
              <select id="ht">
                <option value="">Wszystkie</option>
                ${Object.keys(Inventory.TYPES)
                  .map((k) => `<option value="${k}" ${filters.type === k ? "selected" : ""}>${Inventory.TYPES[k]}</option>`)
                  .join("")}
              </select>
            </div>
          </div>
        </div>
      </div>
      <div class="panel" id="historyTable"></div>
    `;
    container.querySelector("#hq").addEventListener("input", (e) => {
      filters.q = e.target.value;
      renderTable();
    });
    container.querySelector("#ht").addEventListener("change", (e) => {
      filters.type = e.target.value;
      renderTable();
    });
    renderTable();
    return [];
  }

  return { render };
})();

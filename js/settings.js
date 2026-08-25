/* settings.js — kategorie, import/eksport JSON, reset danych demo */
window.Settings = (function () {
  function exportData() {
    const data = Storage.load();
    const payload = JSON.stringify(data, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "magazyn-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    URL.revokeObjectURL(url);
    UI.toast("Dane wyeksportowane do pliku JSON.", "success");
  }

  function importFile(file) {
    const reader = new FileReader();
    reader.onload = function () {
      let parsed;
      try {
        parsed = JSON.parse(String(reader.result));
      } catch (err) {
        UI.toast("Nieprawidłowy plik JSON.", "error");
        return;
      }
      if (!Storage.isValid(parsed)) {
        UI.toast("Struktura danych jest nieprawidłowa — import przerwany.", "error");
        return;
      }
      UI.confirm({
        title: "Import danych",
        message:
          "Import nadpisze wszystkie aktualne dane (" +
          parsed.products.length +
          " produktów, " +
          parsed.movements.length +
          " operacji). Kontynuować?",
        confirmLabel: "Importuj",
        danger: true,
        onConfirm: function () {
          Storage.replaceAll({
            version: 1,
            categories: parsed.categories.length ? parsed.categories : Storage.DEFAULT_CATEGORIES.slice(),
            products: parsed.products,
            movements: parsed.movements,
          });
          UI.toast("Dane zaimportowane.", "success");
        },
      });
    };
    reader.readAsText(file);
  }

  function addCategory(name) {
    const clean = name.trim();
    if (!clean) return;
    const data = Storage.load();
    if (data.categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      UI.toast("Taka kategoria już istnieje.", "error");
      return;
    }
    Storage.update((d) => d.categories.push(clean));
    UI.toast("Kategoria dodana.", "success");
  }

  function removeCategory(name) {
    const used = Products.all().filter((p) => p.category === name).length;
    if (used) {
      UI.toast("Nie można usunąć — kategoria używana przez " + used + " produkt(ów).", "error");
      return;
    }
    UI.confirm({
      title: "Usuń kategorię",
      message: 'Usunąć kategorię "' + name + '"?',
      confirmLabel: "Usuń",
      danger: true,
      onConfirm: function () {
        Storage.update((d) => {
          d.categories = d.categories.filter((c) => c !== name);
        });
        UI.toast("Kategoria usunięta.");
      },
    });
  }

  function resetDemo() {
    UI.confirm({
      title: "Reset demo data",
      message: "To usunie wszystkie lokalne dane i przywróci początkowy zestaw demonstracyjny. Kontynuować?",
      confirmLabel: "Resetuj dane",
      danger: true,
      onConfirm: function () {
        Storage.resetDemo();
        UI.toast("Dane demonstracyjne przywrócone.", "success");
      },
    });
  }

  function render(container) {
    const cats = Products.categories();
    container.innerHTML = `
      <div class="panel" style="margin-top:0">
        <div class="panel-head"><h2>Kategorie</h2></div>
        <div class="panel-body">
          <div class="filters">
            <div class="field" style="flex:1 1 240px">
              <label for="newCat">Nowa kategoria</label>
              <input id="newCat" placeholder="np. Opakowania" />
            </div>
            <button class="btn btn-primary" id="addCat" type="button">Dodaj</button>
          </div>
          <div class="table-wrap" style="margin-top:14px">
            <table>
              <thead><tr><th>Kategoria</th><th class="num">Produkty</th><th class="num">Akcje</th></tr></thead>
              <tbody>
                ${cats
                  .map(
                    (c) => `<tr>
                      <td>${UI.escapeHtml(c)}</td>
                      <td class="num">${Products.all().filter((p) => p.category === c).length}</td>
                      <td><div class="row-actions"><button class="btn btn-sm" data-del-cat="${UI.escapeHtml(c)}">Usuń</button></div></td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Kopia zapasowa danych</h2></div>
        <div class="panel-body">
          <p class="hint">Eksportuj wszystkie dane do pliku JSON lub przywróć je z wcześniejszej kopii.</p>
          <div class="filters" style="margin-top:10px">
            <button class="btn btn-primary" id="btnExport" type="button">Eksport do JSON</button>
            <button class="btn" id="btnImport" type="button">Import z JSON</button>
            <input type="file" id="fileInput" accept="application/json,.json" hidden />
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Dane demonstracyjne</h2></div>
        <div class="panel-body">
          <p class="hint">Usuwa lokalne dane i ładuje początkowy zestaw demonstracyjny.</p>
          <button class="btn btn-danger" id="btnReset" type="button" style="margin-top:10px">Reset demo data</button>
        </div>
      </div>
    `;

    const catInput = container.querySelector("#newCat");
    container.querySelector("#addCat").addEventListener("click", () => addCategory(catInput.value));
    catInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") addCategory(catInput.value);
    });
    container.querySelectorAll("[data-del-cat]").forEach((btn) =>
      btn.addEventListener("click", () => removeCategory(btn.getAttribute("data-del-cat")))
    );
    container.querySelector("#btnExport").addEventListener("click", exportData);
    const fileInput = container.querySelector("#fileInput");
    container.querySelector("#btnImport").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      if (fileInput.files && fileInput.files[0]) importFile(fileInput.files[0]);
      fileInput.value = "";
    });
    container.querySelector("#btnReset").addEventListener("click", resetDemo);
    return [];
  }

  return { render, exportData, importFile, resetDemo };
})();

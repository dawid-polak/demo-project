/* products.js — model produktów, CRUD i ekran listy produktów */
window.Products = (function () {
  const STATUS = {
    out: { key: "out", label: "Out of stock", cls: "badge-out" },
    low: { key: "low", label: "Low stock", cls: "badge-low" },
    in: { key: "in", label: "In stock", cls: "badge-in" },
  };

  function statusOf(product) {
    if (product.quantity <= 0) return STATUS.out;
    if (product.quantity <= product.minStock) return STATUS.low;
    return STATUS.in;
  }

  function all() {
    return Storage.load().products;
  }

  function categories() {
    return Storage.load().categories;
  }

  function byId(id) {
    return all().find((p) => p.id === id) || null;
  }

  function skuExists(sku, exceptId) {
    const norm = String(sku).trim().toLowerCase();
    return all().some((p) => p.sku.toLowerCase() === norm && p.id !== exceptId);
  }

  function validate(values, exceptId) {
    const errors = {};
    if (!values.sku) errors.sku = "SKU jest wymagane.";
    else if (skuExists(values.sku, exceptId)) errors.sku = "Produkt z tym SKU już istnieje.";
    if (!values.name) errors.name = "Nazwa jest wymagana.";
    if (!values.category) errors.category = "Kategoria jest wymagana.";
    if (!Number.isFinite(values.quantity) || values.quantity < 0) errors.quantity = "Podaj ilość >= 0.";
    if (!Number.isFinite(values.minStock) || values.minStock < 0) errors.minStock = "Podaj poziom minimalny >= 0.";
    if (!Number.isFinite(values.price) || values.price < 0) errors.price = "Podaj cenę >= 0.";
    return errors;
  }

  function create(values) {
    const now = Storage.nowISO();
    const product = Object.assign({ id: Storage.uid("p"), createdAt: now, updatedAt: now }, values);
    Storage.update((data) => {
      data.products.push(product);
      if (data.categories.indexOf(product.category) === -1) data.categories.push(product.category);
    });
    if (product.quantity > 0) {
      Inventory.log(product, "initial", product.quantity, 0, product.quantity, "Stan początkowy przy utworzeniu produktu");
    }
    return product;
  }

  function update(id, values) {
    Storage.update((data) => {
      const product = data.products.find((p) => p.id === id);
      if (!product) return;
      const before = product.quantity;
      Object.assign(product, values, { updatedAt: Storage.nowISO() });
      product._quantityBefore = before;
      if (data.categories.indexOf(product.category) === -1) data.categories.push(product.category);
    });
    const product = byId(id);
    if (product && typeof product._quantityBefore === "number") {
      const before = product._quantityBefore;
      delete product._quantityBefore;
      Storage.save();
      if (before !== product.quantity) {
        Inventory.log(product, "adjustment", product.quantity - before, before, product.quantity, "Korekta przy edycji produktu");
      }
    }
    return product;
  }

  function remove(id) {
    Storage.update((data) => {
      data.products = data.products.filter((p) => p.id !== id);
    });
  }

  /* ----- Formularz ----- */
  function formFields(product) {
    const p = product || {};
    const catOptions = categories()
      .map((c) => `<option value="${UI.escapeHtml(c)}" ${p.category === c ? "selected" : ""}>${UI.escapeHtml(c)}</option>`)
      .join("");
    const wrap = UI.el("form", { class: "form-grid", id: "productForm" });
    wrap.innerHTML = `
      <div class="field">
        <label for="f-sku">SKU *</label>
        <input id="f-sku" name="sku" value="${UI.escapeHtml(p.sku || "")}" placeholder="np. ELE-1010" />
        <span class="error-text" data-error="sku"></span>
      </div>
      <div class="field">
        <label for="f-name">Nazwa *</label>
        <input id="f-name" name="name" value="${UI.escapeHtml(p.name || "")}" />
        <span class="error-text" data-error="name"></span>
      </div>
      <div class="field">
        <label for="f-category">Kategoria *</label>
        <select id="f-category" name="category">${catOptions}</select>
        <span class="error-text" data-error="category"></span>
      </div>
      <div class="field">
        <label for="f-location">Lokalizacja</label>
        <input id="f-location" name="location" value="${UI.escapeHtml(p.location || "")}" placeholder="np. A-01-02" />
      </div>
      <div class="field">
        <label for="f-quantity">Ilość na magazynie *</label>
        <input id="f-quantity" name="quantity" type="number" min="0" step="1" value="${p.quantity !== undefined ? p.quantity : 0}" />
        <span class="error-text" data-error="quantity"></span>
      </div>
      <div class="field">
        <label for="f-minStock">Minimalny poziom zapasu *</label>
        <input id="f-minStock" name="minStock" type="number" min="0" step="1" value="${p.minStock !== undefined ? p.minStock : 0}" />
        <span class="error-text" data-error="minStock"></span>
      </div>
      <div class="field">
        <label for="f-price">Cena jednostkowa (PLN) *</label>
        <input id="f-price" name="price" type="number" min="0" step="0.01" value="${p.price !== undefined ? p.price : 0}" />
        <span class="error-text" data-error="price"></span>
      </div>
      <div class="field">
        <label for="f-supplier">Dostawca</label>
        <input id="f-supplier" name="supplier" value="${UI.escapeHtml(p.supplier || "")}" />
      </div>
      <div class="field full">
        <label for="f-description">Opis</label>
        <textarea id="f-description" name="description">${UI.escapeHtml(p.description || "")}</textarea>
      </div>
    `;
    return wrap;
  }

  function readForm() {
    const f = document.getElementById("productForm");
    const get = (name) => f.elements[name].value;
    return {
      sku: get("sku").trim(),
      name: get("name").trim(),
      category: get("category"),
      location: get("location").trim(),
      quantity: parseInt(get("quantity"), 10),
      minStock: parseInt(get("minStock"), 10),
      price: parseFloat(get("price")),
      supplier: get("supplier").trim(),
      description: get("description").trim(),
    };
  }

  function showErrors(errors) {
    document.querySelectorAll("#productForm [data-error]").forEach((n) => (n.textContent = ""));
    Object.keys(errors).forEach((k) => {
      const node = document.querySelector('#productForm [data-error="' + k + '"]');
      if (node) node.textContent = errors[k];
    });
  }

  function openForm(product) {
    UI.openModal({
      title: product ? "Edytuj produkt" : "Nowy produkt",
      body: formFields(product),
      actions: [
        { label: "Anuluj", onClick: UI.closeModal },
        {
          label: product ? "Zapisz zmiany" : "Dodaj produkt",
          variant: "btn-primary",
          onClick: function () {
            const values = readForm();
            const errors = validate(values, product ? product.id : null);
            if (Object.keys(errors).length) {
              showErrors(errors);
              return;
            }
            if (product) {
              update(product.id, values);
              UI.toast("Produkt zaktualizowany.", "success");
            } else {
              create(values);
              UI.toast("Produkt dodany.", "success");
            }
            UI.closeModal();
          },
        },
      ],
    });
  }

  function confirmDelete(product) {
    UI.confirm({
      title: "Usuń produkt",
      message: 'Czy na pewno usunąć "' + product.name + '" (' + product.sku + ')? Tej operacji nie można cofnąć.',
      confirmLabel: "Usuń",
      danger: true,
      onConfirm: function () {
        remove(product.id);
        UI.toast("Produkt usunięty.");
      },
    });
  }

  function openDetails(product) {
    const st = statusOf(product);
    const moves = Inventory.forProduct(product.id).slice(0, 5);
    const body = UI.el("div");
    body.innerHTML = `
      <dl class="detail-grid">
        <div><dt>SKU</dt><dd>${UI.escapeHtml(product.sku)}</dd></div>
        <div><dt>Nazwa</dt><dd>${UI.escapeHtml(product.name)}</dd></div>
        <div><dt>Kategoria</dt><dd>${UI.escapeHtml(product.category)}</dd></div>
        <div><dt>Status</dt><dd><span class="badge ${st.cls}">${st.label}</span></dd></div>
        <div><dt>Stan magazynowy</dt><dd>${UI.number(product.quantity)} szt.</dd></div>
        <div><dt>Minimalny zapas</dt><dd>${UI.number(product.minStock)} szt.</dd></div>
        <div><dt>Cena jednostkowa</dt><dd>${UI.money(product.price)}</dd></div>
        <div><dt>Wartość pozycji</dt><dd>${UI.money(product.price * product.quantity)}</dd></div>
        <div><dt>Lokalizacja</dt><dd>${UI.escapeHtml(product.location || "—")}</dd></div>
        <div><dt>Dostawca</dt><dd>${UI.escapeHtml(product.supplier || "—")}</dd></div>
        <div><dt>Utworzono</dt><dd>${UI.dateTime(product.createdAt)}</dd></div>
        <div><dt>Ostatnia aktualizacja</dt><dd>${UI.dateTime(product.updatedAt)}</dd></div>
        <div class="full" style="grid-column:1/-1"><dt>Opis</dt><dd>${UI.escapeHtml(product.description || "—")}</dd></div>
      </dl>
      <h3 style="margin-top:18px;font-size:14px">Ostatnie operacje</h3>
      ${
        moves.length
          ? `<div class="table-wrap"><table><thead><tr><th>Data</th><th>Typ</th><th class="num">Zmiana</th><th class="num">Po</th></tr></thead><tbody>${moves
              .map(
                (m) =>
                  `<tr><td>${UI.dateTime(m.date)}</td><td>${Inventory.typeLabel(m.type)}</td><td class="num">${
                    m.change > 0 ? "+" : ""
                  }${UI.number(m.change)}</td><td class="num">${UI.number(m.after)}</td></tr>`
              )
              .join("")}</tbody></table></div>`
          : '<p class="hint">Brak operacji dla tego produktu.</p>'
      }
    `;
    UI.openModal({
      title: product.name,
      body,
      actions: [
        { label: "Przyjęcie", onClick: () => Inventory.openOperation(product, "receipt") },
        { label: "Wydanie", onClick: () => Inventory.openOperation(product, "issue") },
        { label: "Korekta", onClick: () => Inventory.openOperation(product, "adjustment") },
        { label: "Edytuj", variant: "btn-primary", onClick: () => openForm(product) },
      ],
    });
  }

  /* ----- Ekran listy ----- */
  const filters = { q: "", category: "", status: "", sort: "name-asc" };

  function filtered() {
    const q = filters.q.trim().toLowerCase();
    let list = all().filter((p) => {
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      const matchC = !filters.category || p.category === filters.category;
      const matchS = !filters.status || statusOf(p).key === filters.status;
      return matchQ && matchC && matchS;
    });
    const [field, dir] = filters.sort.split("-");
    const mul = dir === "desc" ? -1 : 1;
    list.sort((a, b) => {
      if (field === "name") return a.name.localeCompare(b.name, "pl") * mul;
      return (a[field] - b[field]) * mul;
    });
    return list;
  }

  function renderList(container) {
    const cats = categories();
    container.innerHTML = `
      <div class="panel" style="margin-top:0">
        <div class="panel-body">
          <div class="filters">
            <div class="field" style="flex:2 1 240px">
              <label for="q">Szukaj (nazwa lub SKU)</label>
              <input id="q" value="${UI.escapeHtml(filters.q)}" placeholder="np. laptop lub ELE-1001" />
            </div>
            <div class="field" style="flex:1 1 160px">
              <label for="fc">Kategoria</label>
              <select id="fc">
                <option value="">Wszystkie</option>
                ${cats.map((c) => `<option value="${UI.escapeHtml(c)}" ${filters.category === c ? "selected" : ""}>${UI.escapeHtml(c)}</option>`).join("")}
              </select>
            </div>
            <div class="field" style="flex:1 1 150px">
              <label for="fs">Status</label>
              <select id="fs">
                <option value="">Wszystkie</option>
                <option value="in" ${filters.status === "in" ? "selected" : ""}>In stock</option>
                <option value="low" ${filters.status === "low" ? "selected" : ""}>Low stock</option>
                <option value="out" ${filters.status === "out" ? "selected" : ""}>Out of stock</option>
              </select>
            </div>
            <div class="field" style="flex:1 1 180px">
              <label for="fsort">Sortowanie</label>
              <select id="fsort">
                <option value="name-asc" ${filters.sort === "name-asc" ? "selected" : ""}>Nazwa A-Z</option>
                <option value="name-desc" ${filters.sort === "name-desc" ? "selected" : ""}>Nazwa Z-A</option>
                <option value="quantity-asc" ${filters.sort === "quantity-asc" ? "selected" : ""}>Ilość rosnąco</option>
                <option value="quantity-desc" ${filters.sort === "quantity-desc" ? "selected" : ""}>Ilość malejąco</option>
                <option value="price-asc" ${filters.sort === "price-asc" ? "selected" : ""}>Cena rosnąco</option>
                <option value="price-desc" ${filters.sort === "price-desc" ? "selected" : ""}>Cena malejąco</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      <div class="panel" id="tablePanel"></div>
    `;

    container.querySelector("#q").addEventListener("input", (e) => {
      filters.q = e.target.value;
      renderTable();
    });
    container.querySelector("#fc").addEventListener("change", (e) => {
      filters.category = e.target.value;
      renderTable();
    });
    container.querySelector("#fs").addEventListener("change", (e) => {
      filters.status = e.target.value;
      renderTable();
    });
    container.querySelector("#fsort").addEventListener("change", (e) => {
      filters.sort = e.target.value;
      renderTable();
    });

    renderTable();
  }

  function sortBy(field) {
    const [f, dir] = filters.sort.split("-");
    filters.sort = field + "-" + (f === field && dir === "asc" ? "desc" : "asc");
    const sel = document.getElementById("fsort");
    if (sel) sel.value = filters.sort;
    renderTable();
  }

  function renderTable() {
    const panel = document.getElementById("tablePanel");
    if (!panel) return;
    const list = filtered();
    if (!list.length) {
      panel.innerHTML = '<div class="empty">Brak produktów spełniających kryteria.</div>';
      return;
    }
    panel.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="sortable" data-sort="name">Nazwa / SKU</th>
              <th>Kategoria</th>
              <th class="num sortable" data-sort="quantity">Stan</th>
              <th class="num">Min.</th>
              <th class="num sortable" data-sort="price">Cena</th>
              <th>Lokalizacja</th>
              <th>Status</th>
              <th class="num">Akcje</th>
            </tr>
          </thead>
          <tbody>
            ${list
              .map((p) => {
                const st = statusOf(p);
                return `<tr class="clickable" data-id="${p.id}">
                  <td><strong>${UI.escapeHtml(p.name)}</strong><br /><span class="hint">${UI.escapeHtml(p.sku)}</span></td>
                  <td>${UI.escapeHtml(p.category)}</td>
                  <td class="num">${UI.number(p.quantity)}</td>
                  <td class="num">${UI.number(p.minStock)}</td>
                  <td class="num">${UI.money(p.price)}</td>
                  <td>${UI.escapeHtml(p.location || "—")}</td>
                  <td><span class="badge ${st.cls}">${st.label}</span></td>
                  <td>
                    <div class="row-actions">
                      <button class="btn btn-sm" data-act="receipt" title="Przyjęcie">+</button>
                      <button class="btn btn-sm" data-act="issue" title="Wydanie">−</button>
                      <button class="btn btn-sm" data-act="edit">Edytuj</button>
                      <button class="btn btn-sm btn-danger" data-act="delete">Usuń</button>
                    </div>
                  </td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    panel.querySelectorAll("th.sortable").forEach((th) =>
      th.addEventListener("click", () => sortBy(th.getAttribute("data-sort")))
    );

    panel.querySelectorAll("tbody tr").forEach((tr) => {
      const product = byId(tr.getAttribute("data-id"));
      tr.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-act]");
        if (!btn) {
          openDetails(product);
          return;
        }
        e.stopPropagation();
        const act = btn.getAttribute("data-act");
        if (act === "edit") openForm(product);
        else if (act === "delete") confirmDelete(product);
        else Inventory.openOperation(product, act);
      });
    });
  }

  function render(container) {
    renderList(container);
    return [{ label: "Nowy produkt", variant: "btn-primary", onClick: () => openForm(null) }];
  }

  return {
    STATUS,
    statusOf,
    all,
    byId,
    categories,
    create,
    update,
    remove,
    validate,
    openForm,
    openDetails,
    confirmDelete,
    render,
  };
})();

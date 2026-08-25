/* storage.js — trwałe przechowywanie danych w localStorage */
window.Storage = (function () {
  const KEY = "wms.data.v1";

  const DEFAULT_CATEGORIES = [
    "Elektronika",
    "Narzędzia",
    "Materiały biurowe",
    "Części",
    "Pozostałe",
  ];

  function uid(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function demoData() {
    const t = nowISO();
    const p = (sku, name, category, description, quantity, minStock, price, location, supplier) => ({
      id: uid("p"),
      sku,
      name,
      category,
      description,
      quantity,
      minStock,
      price,
      location,
      supplier,
      createdAt: t,
      updatedAt: t,
    });

    const products = [
      p("ELE-1001", "Laptop 14\" biznesowy", "Elektronika", "Laptop 14 cali, 16 GB RAM, 512 GB SSD.", 12, 4, 4199.0, "A-01-02", "TechDystrybucja Sp. z o.o."),
      p("ELE-1002", "Monitor 27\" IPS", "Elektronika", "Monitor 27 cali, 2560x1440, IPS.", 3, 5, 1249.5, "A-01-05", "TechDystrybucja Sp. z o.o."),
      p("ELE-1003", "Klawiatura mechaniczna", "Elektronika", "Klawiatura mechaniczna, układ US.", 0, 6, 329.0, "A-02-01", "Perifer Hurt"),
      p("NAR-2001", "Wiertarka udarowa 800W", "Narzędzia", "Wiertarka udarowa z walizką i zestawem wierteł.", 18, 5, 449.0, "B-03-01", "ProTools S.A."),
      p("NAR-2002", "Zestaw kluczy nasadowych", "Narzędzia", "Zestaw 40 elementów, chrom-wanad.", 7, 8, 219.9, "B-03-04", "ProTools S.A."),
      p("BIU-3001", "Papier A4 80g (ryza)", "Materiały biurowe", "Ryza 500 arkuszy, biel 161 CIE.", 240, 50, 21.5, "C-01-01", "Biuro Plus"),
      p("BIU-3002", "Segregator A4 75mm", "Materiały biurowe", "Segregator z mechanizmem dźwigniowym.", 64, 20, 14.9, "C-01-03", "Biuro Plus"),
      p("CZE-4001", "Łożysko kulkowe 6203", "Części", "Łożysko jednorzędowe 17x40x12 mm.", 150, 60, 12.4, "D-02-02", "MechParts"),
      p("CZE-4002", "Pasek napędowy A-1200", "Części", "Pasek klinowy, profil A, długość 1200 mm.", 22, 25, 38.0, "D-02-05", "MechParts"),
      p("POZ-5001", "Taśma pakowa 48mm", "Pozostałe", "Taśma akrylowa, 66 m.", 95, 30, 6.8, "E-01-02", "PackHurt"),
    ];

    const movements = [];
    const days = [6, 5, 4, 3, 2, 1];
    days.forEach((d, i) => {
      const prod = products[i % products.length];
      const date = new Date(Date.now() - d * 86400000).toISOString();
      const type = i % 2 === 0 ? "receipt" : "issue";
      const change = type === "receipt" ? 10 : -3;
      const before = Math.max(0, prod.quantity - change);
      movements.push({
        id: uid("m"),
        date,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        type,
        change,
        before,
        after: before + change,
        note: type === "receipt" ? "Dostawa od dostawcy" : "Wydanie na produkcję",
      });
    });

    return {
      version: 1,
      categories: DEFAULT_CATEGORIES.slice(),
      products,
      movements,
    };
  }

  function isValid(data) {
    return (
      data &&
      typeof data === "object" &&
      Array.isArray(data.products) &&
      Array.isArray(data.categories) &&
      Array.isArray(data.movements) &&
      data.products.every(
        (p) =>
          p &&
          typeof p.sku === "string" &&
          typeof p.name === "string" &&
          typeof p.quantity === "number" &&
          typeof p.minStock === "number" &&
          typeof p.price === "number"
      )
    );
  }

  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValid(parsed)) {
          cache = parsed;
          return cache;
        }
      }
    } catch (err) {
      console.warn("Nie udało się odczytać danych, ładuję dane demo.", err);
    }
    cache = demoData();
    save();
    return cache;
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(cache));
  }

  function update(fn) {
    const data = load();
    fn(data);
    save();
    document.dispatchEvent(new CustomEvent("data:changed"));
  }

  function replaceAll(data) {
    cache = data;
    save();
    document.dispatchEvent(new CustomEvent("data:changed"));
  }

  function resetDemo() {
    replaceAll(demoData());
  }

  return {
    KEY,
    uid,
    nowISO,
    load,
    save,
    update,
    replaceAll,
    resetDemo,
    isValid,
    demoData,
    DEFAULT_CATEGORIES,
  };
})();

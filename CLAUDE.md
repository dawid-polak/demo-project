# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Czym naprawdę jest to repo

Repozytorium ma **dwie warstwy** i to jest najważniejsza rzecz do zrozumienia przed jakąkolwiek zmianą:

1. **Właściwa aplikacja** — „Magazyn", w 100% frontendowy system WMS bez frameworków, bez bundlera
   i bez backendu: `index.html` + `css/styles.css` + `js/*.js` + `assets/`. Działa po dwukliku na
   `index.html` (protokół `file://`), dane trzyma w `localStorage`.
2. **Skorupa hostingowa** — scaffold Lovable: TanStack Start + React 19 + Vite + shadcn/ui w `src/`.
   Nie zawiera logiki magazynu. Jedyna trasa (`src/routes/index.tsx`) renderuje `<iframe>` z
   `/app/index.html`, żeby hostowany podgląd pokazywał dokładnie tę samą aplikację co plik lokalny.

**Logikę biznesową dopisuj wyłącznie w `js/`.** Nie przepisuj aplikacji na React, nie przenoś ekranów
do `src/routes/` — chyba że użytkownik wprost o to poprosi.

### Pliki generowane — nigdy nie edytuj ręcznie

`vite.config.ts` zawiera plugin `mirrorStandaloneApp`, który przy starcie dev i przy buildzie kopiuje
`index.html`, `css/`, `js/`, `assets/` do `public/app/` oraz `css`/`js`/`assets` do `public/`.

- `public/js/`, `public/css/`, `public/assets/` — **kopie**, zacommitowane w repo (brak `.gitignore`).
  Edycja tutaj zostanie nadpisana. Zmieniasz `js/` → uruchamiasz dev/build, żeby mirror się odświeżył.
- `public/app/` — generowane, nietrackowane.
- `src/routeTree.gen.ts` — generowane przez `@tanstack/router-plugin`.

## Komendy

Menedżer pakietów: **bun** (`bun.lock`, `bunfig.toml`).

```bash
bun install
```

```bash
bun run dev
```

```bash
bun run build
```

```bash
bun run lint
```

```bash
bun run format
```

**W repo nie ma testów** — brak frameworka, brak skryptu `test`. Weryfikacja zmian w warstwie `js/`
odbywa się przez otwarcie `index.html` w przeglądarce (dev server nie jest do tego potrzebny).

`bunfig.toml` ustawia `minimumReleaseAge = 86400` (blokada paczek młodszych niż doba).
Dopisywanie czegokolwiek do `minimumReleaseAgeExcludes` wymaga zgody użytkownika.

## Architektura aplikacji magazynowej (`js/`)

Brak modułów ES — każdy plik to IIFE przypisujący obiekt do `window`. **Kolejność `<script>`
w `index.html` jest znacząca** i odzwierciedla zależności; nowy plik dopisuj we właściwym miejscu.

```
Storage  →  Inventory  →  Products  →  Dashboard / HistoryView / Settings  →  Router  →  app
```

### Warstwa danych — `js/storage.js`

Cały stan to jeden klucz `wms.data.v1` w `localStorage`:
`{ version: 1, categories: string[], products: [], movements: [] }`. `Storage` trzyma go w zmiennej
`cache`. Odczyt niepoprawnej lub brakującej struktury (`isValid`) powoduje ciche załadowanie danych
demo — dlatego `isValid` jest jednocześnie walidatorem importu JSON w Ustawieniach.

### Przepływ renderowania — `js/router.js`

Router jest hashowy (`#/dashboard`, `#/products`, `#/history`, `#/settings`) i **przerysowuje cały
widok od zera** — `view.innerHTML = ""`, potem `route.render(view)`. Nasłuchuje na `hashchange`
oraz na własne zdarzenie `data:changed`.

`Storage.update()` / `Storage.replaceAll()` emitują `data:changed` → router renderuje ekran ponownie.
Konsekwencje, o których trzeba pamiętać:

- Żaden ekran nie aktualizuje DOM punktowo. Po zapisie danych stan lokalny widoku (scroll, focus,
  rozwinięte elementy) znika. Filtry i sortowanie ekranów żyją w zmiennych modułu, nie w DOM.
- Moduł ekranu eksportuje `render(container)` i **zwraca tablicę akcji topbara**
  (`[{ label, variant, onClick }]`), które router zamienia na przyciski w `#topbarActions`.

### Operacje magazynowe — `js/inventory.js`

Jedyna poprawna droga zmiany ilości to `Inventory.apply(productId, type, value, note)`, gdzie `type`
to `receipt` | `issue` | `adjustment`. Funkcja waliduje reguły (wydanie nie może zejść poniżej zera,
operacja musi zmienić stan), zapisuje produkt i dopisuje wpis do `movements`. Zwraca
`{ ok, before, after }` albo `{ ok: false, error }` — komunikat błędu trafia do pola formularza,
nie do wyjątku.

Historia jest **denormalizowana**: wpis ruchu kopiuje `productName` i `sku` w momencie operacji, więc
usunięcie produktu (`Products.remove`) nie kasuje jego historii i nie psuje jej wyświetlania.

### Produkty — `js/products.js`

Największy moduł: model, walidacja, formularz, szczegóły i ekran listy. Status zapasu nie jest
przechowywany, tylko wyliczany w `statusOf()`: `quantity <= 0` → `out`, `quantity <= minStock` →
`low`, inaczej `in`. SKU musi być unikalne (porównanie case-insensitive w `skuExists`).

`Products.update()` ma nieoczywisty mechanizm: żeby wykryć zmianę ilości zrobioną z poziomu edycji
produktu, zapisuje tymczasowe pole `_quantityBefore` na obiekcie w `cache`, po czym je usuwa,
ponownie zapisuje i loguje ruch typu `adjustment`. Modyfikując tę funkcję nie zostaw
`_quantityBefore` w danych — trafiłoby do eksportu JSON.

`Products.create()` przy `quantity > 0` loguje ruch typu `initial`.

### UI — `js/ui.js`

Jeden współdzielony modal (`#modalBackdrop` w `index.html`), toasty, formatowanie PL
(`money` → PLN, `dateTime` → `pl-PL`) i `escapeHtml`. Formularze budowane są przez `innerHTML` ze
stringów, więc **każda wartość pochodząca z danych musi przejść przez `UI.escapeHtml`**.

## Warstwa TanStack Start (`src/`)

Dotykaj jej tylko przy pracy nad hostingiem/podglądem, nie przy funkcjach magazynu.

- Routing plikowy TanStack Router — konwencje opisane w `src/routes/README.md`
  (`$id`, `{-$category}`, `$.tsx`, `_layout.tsx`, `__root.tsx`). Bez `src/pages/` i `app/layout.tsx`.
- `vite.config.ts` używa `defineConfig` z `@lovable.dev/vite-tanstack-config`, który **już zawiera**
  tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro, devtools i alias `@`. Dodanie ich
  ręcznie duplikuje pluginy i psuje build.
- `src/server.ts` + `src/start.ts` to opakowanie błędów SSR (h3 zamienia rzucone wyjątki na JSON-owe
  500 — `normalizeCatastrophicSsrResponse` je wyłapuje). `src/start.ts` musi jawnie rejestrować
  `createCsrfMiddleware`, bo samo istnienie tego pliku wyłącza domyślną instalację.
- shadcn/ui: `components.json`, styl `new-york`, komponenty w `src/components/ui/`, alias `@/*`.
  Design system (kolory oklch) w `src/styles.css`.
- `tsconfig.json` jest ostry: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noPropertyAccessFromIndexSignature`, `noImplicitReturns`.
- ESLint sprawdza tylko `**/*.{ts,tsx}` — katalog `js/` nie jest lintowany. Prettier działa przez
  `eslint-plugin-prettier`, więc `bun run lint` zgłasza też formatowanie.

## Konwencje

- Interfejs, komunikaty i komentarze w kodzie są **po polsku**; klucze danych i nazwy funkcji po
  angielsku (`quantity`, `minStock`, `movements`). Etykiety statusów zostały świadomie po angielsku
  (`In stock` / `Low stock` / `Out of stock`).
- `README.md` opisuje wyłącznie warstwę vanilla i nie wspomina o Vite/TanStack. Zmieniając strukturę
  `js/` zaktualizuj tam sekcję „Struktura projektu".

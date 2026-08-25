# Magazyn — lokalny system zarządzania stanami magazynowymi

Prosta, w 100% frontendowa aplikacja do zarządzania magazynem. Bez backendu, bez frameworków,
bez bundlerów i bez połączenia z internetem. Wszystkie dane są zapisywane lokalnie w przeglądarce
(`localStorage`) i pozostają dostępne po odświeżeniu oraz po ponownym uruchomieniu przeglądarki.

## Uruchomienie

1. Sklonuj repozytorium.
2. Otwórz plik `index.html` w przeglądarce (dwuklik lub przeciągnij do okna przeglądarki).
3. Gotowe.

Przy pierwszym uruchomieniu aplikacja automatycznie tworzy przykładowe dane demonstracyjne.

## Funkcje

- **Dashboard** — liczba produktów, łączna liczba sztuk, wartość magazynu, produkty z niskim stanem
  i bez zapasu, sekcja „Niski stan magazynowy" oraz ostatnie operacje.
- **Produkty** — pełny CRUD (dodawanie, podglad szczegółów, edycja, usuwanie z potwierdzeniem),
  walidacja wymaganych pól i unikalności SKU.
- **Operacje magazynowe** — przyjęcie towaru, wydanie towaru (bez możliwości zejścia poniżej zera)
  oraz korekta stanu.
- **Historia operacji** — data, produkt, SKU, typ operacji, zmiana ilości, stan przed i po,
  z wyszukiwaniem i filtrem typu.
- **Wyszukiwanie i filtrowanie** — po nazwie i SKU, filtr kategorii i statusu, sortowanie po nazwie,
  ilości i cenie.
- **Statusy zapasu** — `In stock`, `Low stock`, `Out of stock` wyliczane z ilości i poziomu minimalnego.
- **Kategorie** — zarządzane w Ustawieniach, zapisywane lokalnie.
- **Import / eksport JSON** — backup i przenoszenie danych, walidacja struktury oraz potwierdzenie
  przed nadpisaniem.
- **Reset demo data** — czyści dane i ładuje ponownie zestaw demonstracyjny (z potwierdzeniem).
- **Motyw jasny / ciemny** — przycisk w pasku górnym przełącza między trybem automatycznym
  (według ustawień systemu), jasnym i ciemnym. Wybór zapisywany pod kluczem `wms.theme`,
  osobno od danych magazynu, więc przeżywa import i reset danych demo.

## Struktura projektu

```
index.html          # jedyny plik startowy
css/styles.css      # styl aplikacji
js/storage.js       # warstwa danych (localStorage) + dane demo
js/ui.js            # pomocniki UI: modal, toasty, formatowanie
js/theme.js         # motyw jasny/ciemny (auto wg systemu), zapis w wms.theme
js/products.js      # model produktów, CRUD, ekran listy
js/inventory.js     # operacje magazynowe i zapis do historii
js/dashboard.js     # ekran dashboardu
js/history.js       # ekran historii operacji
js/settings.js      # kategorie, import/eksport, reset danych
js/router.js        # router oparty na hashu (#/dashboard, #/products, ...)
js/app.js           # inicjalizacja aplikacji
assets/favicon.svg  # ikona
```

## Dane

Wszystko trzymane jest pod jednym kluczem `wms.data.v1` w `localStorage`:

```json
{ "version": 1, "categories": [], "products": [], "movements": [] }
```

Aby ręcznie wyczyścić dane: Ustawienia → **Reset demo data**, albo usuń klucz `wms.data.v1`
w narzędziach deweloperskich przeglądarki.

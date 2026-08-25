import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Magazyn — lokalny system zarządzania magazynem" },
      {
        name: "description",
        content:
          "Frontendowa aplikacja magazynowa: produkty, przyjęcia, wydania, korekty stanu, historia operacji i raporty. Dane zapisywane lokalnie w przeglądarce.",
      },
      { property: "og:title", content: "Magazyn — lokalny system zarządzania magazynem" },
      {
        property: "og:description",
        content:
          "Produkty, operacje magazynowe, historia i raporty. Bez backendu — dane zapisywane lokalnie w przeglądarce.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

// The actual application is the dependency-free static app at the repository root
// (index.html + css/ + js/). It is mirrored to /app/index.html and embedded here so
// the hosted preview shows exactly the same app that opening index.html gives you.
function Index() {
  return (
    <iframe
      src="/app/index.html"
      title="Magazyn"
      style={{
        position: "fixed",
        inset: 0,
        border: "none",
        width: "100%",
        height: "100%",
        display: "block",
      }}
    />
  );
}

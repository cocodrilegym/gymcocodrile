import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GYM BATTLE — Entrena, compite, progresa" },
      {
        name: "description",
        content:
          "App de gimnasio para registrar entrenamientos, competir 1v1 con tu gym bro y progresar con un entrenador IA.",
      },
      { property: "og:title", content: "GYM BATTLE — Entrena, compite, progresa" },
      { property: "og:description", content: "Registro de series, batalla 1v1 y entrenador IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/inicio" });
  },
});

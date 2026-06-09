import { createFileRoute } from "@tanstack/react-router";
import { ArtchitectoursLanding } from "@/components/site/ArtchitectoursLanding";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Artchitectours — Architectural Travel Agency" },
      { name: "description", content: "Travel agency expert in architectural trips. Curated by architects." },
    ],
  }),
  component: () => <ArtchitectoursLanding />,
});

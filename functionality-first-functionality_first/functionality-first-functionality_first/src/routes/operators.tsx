import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";

export const Route = createFileRoute("/operators")({
  head: () => ({
    meta: [
      { title: "For Operators — Voyaria" },
      { name: "description", content: "Operator portal coming soon." },
    ],
  }),
  component: OperatorsPage,
});

function OperatorsPage() {
  return (
    <main className="relative min-h-screen bg-background text-foreground">
      <Navbar />
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-40 pb-32 text-center">
        <div className="micro-label text-primary mb-3">For Operators</div>
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">For Operators</h1>
        <p className="mt-5 text-lg text-muted-foreground max-w-xl mx-auto">
          Operator portal coming soon.
        </p>
      </section>
      <Footer />
    </main>
  );
}
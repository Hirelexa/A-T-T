import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { MapPin, Calendar, Users } from "lucide-react";

type ExploreSearch = {
  destination?: string;
  date?: string;
  travelers?: string;
};

export const Route = createFileRoute("/explore")({
  validateSearch: (search: Record<string, unknown>): ExploreSearch => ({
    destination: typeof search.destination === "string" ? search.destination : undefined,
    date: typeof search.date === "string" ? search.date : undefined,
    travelers: typeof search.travelers === "string" ? search.travelers : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Explore Trips — Voyaria" },
      { name: "description", content: "Browse curated retreats and expeditions on Voyaria." },
    ],
  }),
  component: ExplorePage,
});

function ExplorePage() {
  const { destination, date, travelers } = Route.useSearch();
  const hasFilters = !!(destination || date || travelers);
  return (
    <main className="relative min-h-screen bg-background text-foreground">
      <Navbar />
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-40 pb-24">
        <div className="micro-label text-primary mb-3">Explore</div>
        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight">
          {hasFilters ? "Showing trips for" : "Explore all trips"}
        </h1>

        {hasFilters && (
          <div className="mt-8 flex flex-wrap gap-3">
            {destination && (
              <div className="glass rounded-2xl px-4 py-3 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">{destination}</span>
              </div>
            )}
            {date && (
              <div className="glass rounded-2xl px-4 py-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">{date}</span>
              </div>
            )}
            {travelers && (
              <div className="glass rounded-2xl px-4 py-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">{travelers}</span>
              </div>
            )}
          </div>
        )}

        <p className="mt-10 text-muted-foreground max-w-xl">
          We're curating the perfect set of trips for you. Trip listings coming soon.
        </p>
      </section>
      <Footer />
    </main>
  );
}
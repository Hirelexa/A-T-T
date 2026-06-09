import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { MapPin, Calendar, Star, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { getTripById } from "@/data/trips";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/trip/$id")({
  head: ({ params }) => {
    const trip = getTripById(params.id);
    return {
      meta: [
        { title: trip ? `${trip.title} — artchitectours` : "Trip — artchitectours" },
        { name: "description", content: trip?.description ?? "artchitectours trip details." },
      ],
    };
  },
  component: TripDetailsPage,
});

function TripDetailsPage() {
  const { id } = useParams({ from: "/trip/$id" });
  const trip = getTripById(id);
  const [pkg, setPkg] = useState("shared");

  if (!trip) {
    return (
      <main className="relative min-h-screen bg-background text-foreground">
        <Navbar />
        <section className="mx-auto max-w-3xl px-4 sm:px-6 pt-40 pb-24 text-center">
          <div className="micro-label text-primary mb-3">404</div>
          <h1 className="text-5xl font-bold tracking-tight">Trip not found</h1>
          <p className="mt-4 text-muted-foreground">
            We couldn't find the journey you're looking for.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 bg-foreground text-background font-semibold px-6 py-3.5 rounded-full hover:scale-105 transition-transform shadow-elegant"
          >
            <ArrowLeft className="w-4 h-4" />
            Return Home
          </Link>
        </section>
        <Footer />
      </main>
    );
  }

  return (
    <main className="relative min-h-screen bg-background text-foreground">
      <Navbar />

      {/* Hero */}
      <section className="relative h-[72vh] min-h-[520px] w-full overflow-hidden">
        <motion.img
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
          src={trip.img}
          alt={trip.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[oklch(0.05_0.04_260/0.45)] via-[oklch(0.05_0.04_260/0.25)] to-[oklch(0.05_0.04_260/0.85)]" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 h-full flex flex-col justify-end pb-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="inline-flex w-fit items-center gap-2 px-4 py-2 rounded-full glass text-white/90 text-sm font-medium"
          >
            <MapPin className="w-4 h-4 text-[oklch(0.82_0.14_70)]" />
            {trip.location}
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-4xl text-4xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] text-white tracking-tight"
          >
            {trip.title}
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="mt-5 flex flex-wrap items-center gap-4 text-white/85"
          >
            <div className="flex items-center gap-1.5 text-sm">
              <Calendar className="w-4 h-4" />
              {trip.dates}
            </div>
            <div className="flex items-center gap-1.5 text-sm">
              <Star className="w-4 h-4 fill-[oklch(0.82_0.14_70)] text-[oklch(0.82_0.14_70)]" />
              {trip.rating} · Hosted by {trip.host}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Content */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Left: details */}
          <div className="lg:col-span-2">
            <div className="micro-label text-primary mb-3">About this journey</div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {trip.title}
            </h2>
            <div className="mt-3 flex items-center gap-2 text-muted-foreground">
              <MapPin className="w-4 h-4" />
              <span className="text-sm">{trip.location}</span>
              <span className="text-sm">·</span>
              <Calendar className="w-4 h-4" />
              <span className="text-sm">{trip.dates}</span>
            </div>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              {trip.description}
            </p>

            <div className="mt-14">
              <div className="micro-label text-primary mb-3">Itinerary</div>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6">
                Day by day
              </h3>
              <Accordion type="single" collapsible className="w-full">
                {trip.itinerary.map((d) => (
                  <AccordionItem key={d.day} value={`day-${d.day}`}>
                    <AccordionTrigger className="text-left">
                      <div className="flex items-center gap-4">
                        <span className="text-xs micro-label text-primary">
                          Day {d.day}
                        </span>
                        <span className="text-base font-semibold">{d.title}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <p className="text-muted-foreground leading-relaxed pl-1">
                        {d.description}
                      </p>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>

          {/* Right: sticky booking widget */}
          <aside className="lg:col-span-1">
            <div className="lg:sticky lg:top-28">
              <div className="rounded-3xl bg-card shadow-elegant border border-border/50 p-6">
                <div className="text-xs text-muted-foreground">From</div>
                <div className="mt-1 flex items-baseline gap-1">
                  <div className="text-4xl font-bold">
                    ${trip.price.toLocaleString()}
                  </div>
                  <div className="text-sm text-muted-foreground">/ traveler</div>
                </div>
                <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="w-3 h-3" />
                  {trip.dates}
                </div>

                <div className="mt-6">
                  <label className="micro-label text-foreground/70 mb-2 block">
                    Package
                  </label>
                  <Select value={pkg} onValueChange={setPkg}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select a package" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="shared">Shared Room</SelectItem>
                      <SelectItem value="private">Private Room (+$420)</SelectItem>
                      <SelectItem value="vip">VIP Package (+$1,100)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <button
                  onClick={() => toast("Booking flow coming soon.")}
                  className="mt-6 w-full inline-flex items-center justify-center gap-2 gradient-sunset rounded-xl px-6 py-4 text-white font-semibold hover:scale-[1.02] transition-transform shadow-glow"
                >
                  Book Now
                </button>

                <div className="mt-4 text-center text-xs text-muted-foreground">
                  Free cancellation up to 30 days before departure
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <Footer />
    </main>
  );
}
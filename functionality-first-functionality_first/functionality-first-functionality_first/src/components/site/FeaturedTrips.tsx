import { motion } from "framer-motion";
import { ArrowRight, Star, MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { trips } from "@/data/trips";

type FeaturedTripsProps = {
  filters?: { location: string; date: Date | undefined };
};

export function FeaturedTrips({ filters }: FeaturedTripsProps = {}) {
  const year = new Date().getFullYear();
  const visibleTrips = trips.filter((t) => {
    if (filters?.location && filters.location.trim()) {
      if (!t.location.toLowerCase().includes(filters.location.trim().toLowerCase())) {
        return false;
      }
    }
    if (filters?.date) {
      const start = new Date(`${t.startDate}, ${year}`);
      if (isNaN(start.getTime())) return true;
      const filterDay = new Date(filters.date);
      filterDay.setHours(0, 0, 0, 0);
      start.setHours(0, 0, 0, 0);
      if (start < filterDay) return false;
    }
    return true;
  });
  return (
    <section id="explore" className="relative py-28 px-4 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-14">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7 }}
          >
            <div className="micro-label text-primary mb-3">Featured journeys</div>
            <h2 className="text-4xl sm:text-5xl font-bold tracking-tight max-w-2xl">
              Hand-picked, this season.
            </h2>
            <p className="mt-3 text-muted-foreground max-w-xl">
              Cinematic experiences crafted by the world's most respected operators.
            </p>
          </motion.div>
          <button className="inline-flex items-center gap-2 text-sm font-semibold text-foreground hover:gap-3 transition-all">
            View all <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {visibleTrips.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground text-lg">
            No trips found matching your criteria
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visibleTrips.map((t, i) => (
            <motion.article
              key={t.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -8, scale: 1.02 }}
              className="group relative rounded-3xl overflow-hidden bg-card shadow-card hover:shadow-elegant transition-shadow duration-500 cursor-pointer"
            >
              <Link
                to="/trip/$id"
                params={{ id: t.id }}
                className="absolute inset-0 z-20"
                aria-label={`View details for ${t.title}`}
              />
              <div className="relative aspect-[4/5] overflow-hidden">
                <img
                  src={t.img}
                  alt={t.title}
                  width={1024}
                  height={1280}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[1.2s] ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1 rounded-full glass text-white text-xs font-semibold">
                  {t.tag}
                </div>
                <div className="absolute top-4 right-4 flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-foreground text-xs font-bold">
                  <Star className="w-3 h-3 fill-[oklch(0.82_0.14_70)] text-[oklch(0.82_0.14_70)]" />
                  {t.rating}
                </div>

                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <div className="flex items-center gap-1 text-xs text-white/80 mb-1.5">
                    <MapPin className="w-3 h-3" />
                    {t.location}
                  </div>
                  <h3 className="text-xl font-semibold leading-tight">{t.title}</h3>
                  <div className="mt-2 text-xs text-white/70">{t.dates}</div>
                </div>

                {/* Reveal CTA */}
                <div className="absolute bottom-5 right-5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                  <div className="gradient-sunset rounded-full p-3 shadow-glow">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-5 bg-card">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full gradient-brand grid place-items-center text-xs font-bold text-primary-foreground">
                    {t.host[0]}
                  </div>
                  <span className="text-sm text-muted-foreground">{t.host}</span>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">from</div>
                  <div className="font-bold text-foreground">${t.price.toLocaleString()}</div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
        )}
      </div>
    </section>
  );
}
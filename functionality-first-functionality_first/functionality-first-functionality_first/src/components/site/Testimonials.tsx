import { motion } from "framer-motion";
import { Star } from "lucide-react";

const reviews = [
  { name: "Maya Chen", role: "Retreat Leader", quote: "I sold out my Bali retreat in 11 days. The trip page felt like a magazine spread.", color: "from-[oklch(0.66_0.13_195)] to-[oklch(0.78_0.14_185)]" },
  { name: "Diego Alvarez", role: "Expedition Guide", quote: "Voyaria replaced 4 tools. Bookings, payments, customer chat — finally one place.", color: "from-[oklch(0.72_0.18_40)] to-[oklch(0.82_0.14_70)]" },
  { name: "Sara Lindqvist", role: "Traveler", quote: "Booking felt like staying at a five-star hotel. The trip itself? Even better.", color: "from-[oklch(0.5_0.12_195)] to-[oklch(0.66_0.13_195)]" },
  { name: "Kwame Boateng", role: "Tour Operator", quote: "Installment payments doubled our conversion. The dashboard is genuinely beautiful.", color: "from-[oklch(0.78_0.14_185)] to-[oklch(0.82_0.14_70)]" },
  { name: "Léa Moreau", role: "Yoga Teacher", quote: "I went from spreadsheet chaos to a real business. My travelers keep coming back.", color: "from-[oklch(0.72_0.18_40)] to-[oklch(0.5_0.12_195)]" },
];

export function Testimonials() {
  return (
    <section id="stories" className="relative py-28 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <div className="micro-label text-primary mb-3">Stories</div>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight">
            Loved by people who move the world.
          </h2>
        </motion.div>
      </div>

      {/* Marquee */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-background to-transparent z-10" />
        <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-background to-transparent z-10" />
        <motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
          className="flex gap-6 w-max"
        >
          {[...reviews, ...reviews].map((r, i) => (
            <div
              key={i}
              className="w-[360px] shrink-0 glass rounded-3xl p-6 shadow-card border border-border/50"
            >
              <div className="flex gap-1 mb-4">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star key={j} className="w-4 h-4 fill-[oklch(0.82_0.14_70)] text-[oklch(0.82_0.14_70)]" />
                ))}
              </div>
              <p className="text-foreground leading-relaxed text-lg font-medium">
                "{r.quote}"
              </p>
              <div className="mt-5 flex items-center gap-3">
                <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${r.color} grid place-items-center text-white font-bold`}>
                  {r.name[0]}
                </div>
                <div>
                  <div className="font-semibold text-sm">{r.name}</div>
                  <div className="text-xs text-muted-foreground">{r.role}</div>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
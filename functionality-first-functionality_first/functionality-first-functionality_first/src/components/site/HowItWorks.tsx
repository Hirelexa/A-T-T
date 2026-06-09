import { motion } from "framer-motion";
import { PenLine, Send, Wallet } from "lucide-react";

const steps = [
  {
    icon: PenLine,
    title: "Design your trip",
    desc: "Build itineraries day-by-day with our cinematic trip builder. Pricing, rooms, deposits — handled.",
  },
  {
    icon: Send,
    title: "Publish in minutes",
    desc: "Launch a stunning trip page with built-in checkout. Share one link, get global discoverability.",
  },
  {
    icon: Wallet,
    title: "Get paid, stress-free",
    desc: "Automated installments, secure payouts, and a dashboard that actually loves you back.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-28 px-4 sm:px-6 overflow-hidden">
      <div className="absolute inset-0 -z-10 gradient-hero opacity-[0.03]" />
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-2xl mx-auto mb-20"
        >
          <div className="micro-label text-primary mb-3">How it works</div>
          <h2 className="text-4xl sm:text-5xl font-bold tracking-tight">
            From spark to <span className="gradient-text italic font-light">sold out</span>.
          </h2>
          <p className="mt-4 text-muted-foreground">
            Everything operators need to run a beautiful travel business.
          </p>
        </motion.div>

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* connecting line */}
          <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

          {steps.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
              className="relative text-center group"
            >
              <div className="relative inline-flex items-center justify-center mb-6">
                <div className="absolute inset-0 gradient-brand rounded-2xl blur-xl opacity-40 group-hover:opacity-80 transition-opacity" />
                <div className="relative w-24 h-24 rounded-2xl glass border-2 border-white grid place-items-center shadow-card group-hover:scale-110 transition-transform duration-500">
                  <s.icon className="w-9 h-9 text-primary" strokeWidth={1.5} />
                </div>
                <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-foreground text-background text-xs font-bold grid place-items-center">
                  {i + 1}
                </span>
              </div>
              <h3 className="text-2xl font-semibold mb-2">{s.title}</h3>
              <p className="text-muted-foreground max-w-xs mx-auto leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
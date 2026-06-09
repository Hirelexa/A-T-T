import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import patagonia from "@/assets/trip-patagonia.jpg";
import { useAuth } from "@/lib/auth-store";
import { useNavigate } from "@tanstack/react-router";

export function OperatorCTA() {
  const { openAuth } = useAuth();
  const navigate = useNavigate();

  const perks = [
    "0% platform fee on your first 5 trips",
    "Built-in installment payments",
    "Cinematic trip pages, instant",
    "White-glove onboarding",
  ];
  return (
    <section id="operators" className="py-28 px-4 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative overflow-hidden rounded-[2.5rem] gradient-hero p-8 sm:p-16 shadow-elegant"
        >
          <div className="absolute inset-0 opacity-30">
            <img src={patagonia} alt="" className="w-full h-full object-cover" loading="lazy" />
            <div className="absolute inset-0 gradient-hero opacity-80" />
          </div>
          <div className="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-accent/30 blur-3xl animate-float" />

          <div className="relative grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="micro-label text-[oklch(0.82_0.14_70)] mb-4">For operators</div>
              <h2 className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-tight">
                Run a travel business worth{" "}
                <span className="italic font-light">remembering</span>.
              </h2>
              <p className="mt-5 text-white/80 text-lg max-w-lg">
                The all-in-one operating system for retreat leaders, expedition guides, and group travel companies.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button 
                  onClick={() => openAuth("signup")}
                  className="inline-flex items-center gap-2 bg-white text-foreground font-semibold px-7 py-4 rounded-full hover:scale-105 transition-transform shadow-elegant"
                >
                  Start free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => navigate({ to: "/request-demo" })}
                  className="inline-flex items-center gap-2 glass text-white font-semibold px-7 py-4 rounded-full hover:bg-white/20 transition"
                >
                  Book a demo
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {perks.map((p, i) => (
                <motion.div
                  key={p}
                  initial={{ opacity: 0, x: 30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="glass rounded-2xl p-4 flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-xl gradient-sunset grid place-items-center shrink-0">
                    <Check className="w-5 h-5 text-white" strokeWidth={3} />
                  </div>
                  <span className="text-white font-medium">{p}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
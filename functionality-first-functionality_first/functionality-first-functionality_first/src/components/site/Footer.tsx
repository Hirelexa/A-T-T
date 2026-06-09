import { Compass, Globe, Camera, Send, Play } from "lucide-react";
import { toast } from "sonner";

export function Footer() {
  const cols = [
    { title: "Travelers", links: ["Explore trips", "Wellness retreats", "Adventure", "Gift cards", "Travel insurance"] },
    { title: "Operators", links: ["Create a trip", "Pricing", "Trip builder", "Payments", "Resources"] },
    { title: "Company", links: ["About", "Careers", "Press", "Sustainability", "Contact"] },
  ];
  return (
    <footer className="relative mt-20 border-t border-border">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl gradient-brand grid place-items-center shadow-glow">
                <Compass className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
              </div>
              <span className="text-2xl font-bold">Voyaria</span>
            </div>
            <p className="text-muted-foreground max-w-sm leading-relaxed">
              The marketplace and operating system for the next generation of travel experiences.
            </p>
            <form 
              className="mt-6 flex max-w-sm rounded-full glass p-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                toast.success("Thanks for subscribing!");
                (e.target as HTMLFormElement).reset();
              }}
            >
              <input
                required
                type="email"
                placeholder="you@somewhere.com"
                className="flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
              />
              <button className="gradient-sunset rounded-full px-5 py-2.5 text-sm font-semibold text-white hover:scale-105 transition-transform">
                Subscribe
              </button>
            </form>
          </div>

          {cols.map((c) => (
            <div key={c.title}>
              <div className="micro-label text-foreground mb-4">{c.title}</div>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {c.links.map((l) => (
                  <li key={l}>
                    <a href="#" className="hover:text-foreground transition-colors">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div>© {new Date().getFullYear()} Voyaria. Made for wanderers.</div>
          <div className="flex items-center gap-5">
            <button className="flex items-center gap-1.5 hover:text-foreground transition">
              <Globe className="w-4 h-4" /> English
            </button>
            <a href="#" aria-label="Instagram" className="hover:text-foreground transition"><Camera className="w-4 h-4" /></a>
            <a href="#" aria-label="X" className="hover:text-foreground transition"><Send className="w-4 h-4" /></a>
            <a href="#" aria-label="YouTube" className="hover:text-foreground transition"><Play className="w-4 h-4" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
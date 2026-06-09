import { Link } from "@tanstack/react-router";
import { Compass, Menu } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-store";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { openAuth } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "py-3" : "py-5"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div
          className={`flex items-center justify-between rounded-full px-5 py-3 transition-all duration-500 ${
            scrolled ? "glass shadow-card" : ""
          }`}
        >
          <Link to="/" className="flex items-center gap-2 group">
            <div className="relative w-9 h-9 rounded-xl gradient-brand grid place-items-center shadow-glow group-hover:scale-110 transition-transform">
              <Compass className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="text-xl font-bold tracking-tight text-foreground">Voyaria</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-foreground/80">
            <a href="#explore" onClick={scrollTo("explore")} className="hover:text-foreground transition-colors">Explore</a>
            <a href="#how-it-works" onClick={scrollTo("how-it-works")} className="hover:text-foreground transition-colors">How it works</a>
            <a href="#stories" onClick={scrollTo("stories")} className="hover:text-foreground transition-colors">Stories</a>
            <Link to="/operators" className="hover:text-foreground transition-colors">For Operators</Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openAuth("signin")}
              className="hidden sm:inline-flex text-sm font-medium px-4 py-2 rounded-full text-foreground/80 hover:text-foreground transition"
            >
              Sign in
            </button>
            <button
              onClick={() => navigate({ to: "/create-trip" })}
              className="text-sm font-semibold px-5 py-2.5 rounded-full bg-foreground text-background hover:scale-105 transition-transform shadow-elegant"
            >
              Create a Trip
            </button>
            <button className="md:hidden p-2 rounded-full glass">
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
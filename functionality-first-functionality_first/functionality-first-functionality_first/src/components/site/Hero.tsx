import { motion } from "framer-motion";
import { ArrowRight, Search, MapPin, Calendar as CalendarIcon, Users, Sparkles, Star } from "lucide-react";
import heroImg from "@/assets/hero-coast.jpg";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-store";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

type HeroProps = {
  onSearch?: (location: string, date: Date | undefined) => void;
};

export function Hero({ onSearch }: HeroProps) {
  const navigate = useNavigate();
  const { openAuth } = useAuth();
  const [destination, setDestination] = useState("");
  const [travelDate, setTravelDate] = useState<Date | undefined>(undefined);
  const [travelers, setTravelers] = useState<string>("");

  const handleSearch = () => {
    onSearch?.(destination, travelDate);
  };

  return (
    <section className="relative min-h-screen w-full overflow-hidden">
      {/* Background image with parallax-feel */}
      <motion.div
        initial={{ scale: 1.15, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0"
      >
        <img
          src={heroImg}
          alt="Traveler on a cliff overlooking the ocean at golden hour"
          width={1920}
          height={1080}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[oklch(0.05_0.04_260/0.55)] via-[oklch(0.05_0.04_260/0.35)] to-[oklch(0.05_0.04_260/0.85)]" />
      </motion.div>

      {/* Floating ambient glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-primary/30 blur-3xl animate-float" />
      <div className="pointer-events-none absolute bottom-0 right-0 w-[600px] h-[600px] rounded-full bg-accent/20 blur-3xl animate-float" style={{ animationDelay: "2s" }} />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 pt-40 pb-20 min-h-screen flex flex-col justify-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="inline-flex w-fit items-center gap-2 px-4 py-2 rounded-full glass text-white/90 text-sm font-medium"
        >
          <Sparkles className="w-4 h-4 text-[oklch(0.82_0.14_70)]" />
          The marketplace for unforgettable group travel
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 max-w-5xl text-5xl sm:text-7xl lg:text-[5.5rem] font-bold leading-[1.02] text-white tracking-tight"
        >
          Journeys that{" "}
          <span className="italic font-light bg-gradient-to-r from-[oklch(0.82_0.14_70)] to-[oklch(0.74_0.18_40)] bg-clip-text text-transparent">
            move
          </span>{" "}
          you.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.8 }}
          className="mt-6 max-w-xl text-lg sm:text-xl text-white/80 leading-relaxed"
        >
          Discover handcrafted retreats and expeditions from the world's most inspired
          organizers — or design your own and start taking bookings tonight.
        </motion.p>

        {/* Glass search bar */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1 }}
          className="mt-10 glass rounded-2xl p-2 max-w-3xl flex flex-col sm:flex-row items-stretch gap-2 shadow-elegant"
        >
          <SearchField icon={<MapPin className="w-4 h-4" />} label="Where" placeholder="Bali, Patagonia, anywhere" value={destination} onChange={setDestination} />
          <div className="hidden sm:block w-px bg-white/15" />
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex-1 px-4 py-2 rounded-xl hover:bg-white/5 transition cursor-pointer text-left"
              >
                <div className="micro-label text-white/70 flex items-center gap-1.5">
                  <CalendarIcon className="w-4 h-4" />
                  When
                </div>
                <div
                  className={cn(
                    "w-full bg-transparent outline-none text-sm font-medium mt-0.5",
                    travelDate ? "text-white" : "text-white/40",
                  )}
                >
                  {travelDate ? format(travelDate, "PPP") : "Any week"}
                </div>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={travelDate}
                onSelect={setTravelDate}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
          <div className="hidden sm:block w-px bg-white/15" />
          <div className="flex-1 px-4 py-2 rounded-xl hover:bg-white/5 transition cursor-text">
            <div className="micro-label text-white/70 flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              Who
            </div>
            <input
              type="number"
              min={1}
              value={travelers}
              onChange={(e) => setTravelers(e.target.value)}
              className="w-full bg-transparent text-white placeholder:text-white/40 outline-none text-sm font-medium mt-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              placeholder="2 travelers"
            />
          </div>
          <button onClick={handleSearch} className="shrink-0 flex items-center justify-center gap-2 gradient-sunset rounded-xl px-6 py-4 text-white font-semibold hover:scale-[1.02] transition-transform shadow-glow">
            <Search className="w-4 h-4" />
            Search
          </button>
        </motion.div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.15 }}
          className="mt-8 flex flex-wrap items-center gap-4"
        >
          <button onClick={() => navigate({ to: "/explore" })} className="group inline-flex items-center gap-2 bg-white text-foreground font-semibold px-6 py-3.5 rounded-full hover:scale-105 transition-transform shadow-elegant">
            Explore Trips
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
          <button onClick={() => openAuth("signup")} className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full glass text-white font-semibold hover:bg-white/20 transition">
            Become an Organizer
          </button>
        </motion.div>

        {/* Floating stat cards */}
        <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl">
          {[
            { v: "12,400+", l: "Curated Trips" },
            { v: "94 ★", l: "Avg. Rating" },
            { v: "180", l: "Destinations" },
            { v: "$84M", l: "Paid to Hosts" },
          ].map((s, i) => (
            <motion.div
              key={s.l}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.3 + i * 0.1 }}
              className="glass rounded-2xl px-4 py-3"
            >
              <div className="text-2xl font-bold text-white flex items-center gap-1">
                {s.v.includes("★") ? (
                  <>
                    {s.v.replace(" ★", "")}
                    <Star className="w-4 h-4 fill-[oklch(0.82_0.14_70)] text-[oklch(0.82_0.14_70)]" />
                  </>
                ) : (
                  s.v
                )}
              </div>
              <div className="text-xs text-white/70 mt-0.5">{s.l}</div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 text-white/60 text-xs micro-label flex flex-col items-center gap-2"
      >
        Scroll
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-px h-10 bg-gradient-to-b from-white/60 to-transparent"
        />
      </motion.div>
    </section>
  );
}

function SearchField({
  icon,
  label,
  placeholder,
  value,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex-1 px-4 py-2 rounded-xl hover:bg-white/5 transition cursor-text">
      <div className="micro-label text-white/70 flex items-center gap-1.5">
        {icon}
        {label}
      </div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent text-white placeholder:text-white/40 outline-none text-sm font-medium mt-0.5"
        placeholder={placeholder}
      />
    </div>
  );
}
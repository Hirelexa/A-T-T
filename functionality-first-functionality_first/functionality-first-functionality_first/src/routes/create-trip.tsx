import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RequireAuth } from "@/components/auth/RequireAuth";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Check,
  Compass,
  Upload,
  Image as ImageIcon,
  Trash2,
  Copy,
  Plus,
  GripVertical,
  ArrowUp,
  ArrowDown,
  CalendarDays,
  MapPin,
  CheckCircle2,
  Loader2,
  Menu as MenuIcon,
  X,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

export const Route = createFileRoute("/create-trip")({
  head: () => ({
    meta: [
      { title: "Create a Trip — Voyaria Trip Builder" },
      { name: "description", content: "Design your itinerary, packages, and checkout in one elegant flow." },
    ],
  }),
  component: ProtectedCreateTripPage,
});

function ProtectedCreateTripPage() {
  return (
    <RequireAuth>
      <CreateTripPage />
    </RequireAuth>
  );
}


type StepId = "basics" | "pricing" | "itinerary" | "checkout";
const STEPS: { id: StepId; label: string }[] = [
  { id: "basics", label: "Basics" },
  { id: "pricing", label: "Pricing" },
  { id: "itinerary", label: "Itinerary" },
  { id: "checkout", label: "Checkout" },
];

type Pkg = {
  id: string;
  name: string;
  price: string;
  currency: string;
  inventory: string;
  deposit: string;
  earlyBird: string;
};
type Day = { id: string; title: string; description: string };
type TripState = {
  basics: { title: string; destination: string; start: string; end: string; description: string; cover: string | null };
  packages: Pkg[];
  days: Day[];
  checkout: { onlinePayments: boolean; requireDeposit: boolean; depositPct: string; terms: string; cancellation: string; requireAgreement: boolean };
  completed: Record<StepId, boolean>;
};

const STORAGE_KEY = "voyaria.trip.draft";
const uid = () => Math.random().toString(36).slice(2, 10);

const initialState: TripState = {
  basics: { title: "", destination: "", start: "", end: "", description: "", cover: null },
  packages: [{ id: uid(), name: "Single Room", price: "", currency: "USD", inventory: "", deposit: "", earlyBird: "" }],
  days: [{ id: uid(), title: "Arrival & Welcome Dinner", description: "" }],
  checkout: { onlinePayments: true, requireDeposit: true, depositPct: "25", terms: "", cancellation: "", requireAgreement: true },
  completed: { basics: false, pricing: false, itinerary: false, checkout: false },
};

function CreateTripPage() {
  const [state, setState] = useState<TripState>(initialState);
  const [step, setStep] = useState<StepId>("basics");
  const [published, setPublished] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [publishLoading, setPublishLoading] = useState(false);
  const navigate = useNavigate();

  // Load draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState({ ...initialState, ...JSON.parse(raw) });
    } catch {}
  }, []);

  // Autosave
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  const goNext = (msg: string) => {
    setState((s) => ({ ...s, completed: { ...s.completed, [step]: true } }));
    toast.success(msg);
    const next = STEPS[stepIndex + 1];
    if (next) setStep(next.id);
    setSidebarOpen(false);
  };

  const publishTrip = async () => {
    if (!state.basics.title.trim() || !state.basics.destination.trim()) {
      toast.error('Please fill in trip title and destination before publishing');
      setStep('basics');
      return;
    }

    setPublishLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/trips`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
      const raw = await response.text();
      let result: any;
      try {
        result = JSON.parse(raw);
      } catch (e) {
        result = { error: raw };
      }
      if (!response.ok) {
        toast.error(result?.error || 'Failed to publish trip');
        return;
      }

      localStorage.removeItem(STORAGE_KEY);
      setState(initialState);
      setStep('basics');
      setPublished(true);
      toast.success('Trip published successfully');
    } catch (error) {
      console.error(error);
      toast.error('Unable to connect to the backend');
    } finally {
      setPublishLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between px-4 h-14 border-b border-border bg-background/80 backdrop-blur">
        <button onClick={() => navigate({ to: "/" })} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg gradient-brand grid place-items-center">
            <Compass className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-bold">Voyaria</span>
        </button>
        <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg border border-border">
          <MenuIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Sidebar */}
      <Sidebar
        step={step}
        setStep={(id) => {
          setStep(id);
          setSidebarOpen(false);
        }}
        completed={state.completed}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main */}
      <main className="flex-1 lg:ml-[280px] pt-14 lg:pt-0">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 py-10 lg:py-14">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === "basics" && (
                <BasicsStep
                  value={state.basics}
                  onChange={(b) => setState((s) => ({ ...s, basics: b }))}
                  onSave={() => goNext("Basics saved successfully")}
                />
              )}
              {step === "pricing" && (
                <PricingStep
                  packages={state.packages}
                  onChange={(p) => setState((s) => ({ ...s, packages: p }))}
                  onSave={() => goNext("Pricing saved successfully")}
                />
              )}
              {step === "itinerary" && (
                <ItineraryStep
                  days={state.days}
                  onChange={(d) => setState((s) => ({ ...s, days: d }))}
                  onSave={() => goNext("Itinerary saved successfully")}
                />
              )}
              {step === "checkout" && (
                <CheckoutStep
                  value={state.checkout}
                  onChange={(c) => setState((s) => ({ ...s, checkout: c }))}
                  onPublish={publishTrip}
                  loading={publishLoading}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <PublishedModal
        open={published}
        onClose={() => setPublished(false)}
        onViewTrip={() => navigate({ to: "/dashboard" })}
        onDashboard={() => navigate({ to: "/dashboard" })}
      />
    </div>
  );
}

function Sidebar({
  step,
  setStep,
  completed,
  open,
  onClose,
}: {
  step: StepId;
  setStep: (s: StepId) => void;
  completed: Record<StepId, boolean>;
  open: boolean;
  onClose: () => void;
}) {
  const completedCount = Object.values(completed).filter(Boolean).length;
  const progress = (completedCount / STEPS.length) * 100;

  const content = (
    <div className="h-full flex flex-col p-6">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl gradient-brand grid place-items-center shadow-glow">
            <Compass className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <div className="text-xs text-muted-foreground micro-label">Voyaria</div>
            <div className="text-base font-bold">Trip Builder</div>
          </div>
        </div>
        <button onClick={onClose} className="lg:hidden text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-xs text-muted-foreground mb-2">
          <span>Progress</span>
          <span>{completedCount}/{STEPS.length}</span>
        </div>
        <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
          <motion.div
            className="h-full gradient-brand"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>

      <nav className="space-y-1 flex-1">
        {STEPS.map((s, i) => {
          const isActive = step === s.id;
          const isDone = completed[s.id];
          return (
            <button
              key={s.id}
              onClick={() => setStep(s.id)}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left transition group ${
                isActive ? "bg-secondary border-l-4 border-primary pl-2" : "hover:bg-secondary/60 border-l-4 border-transparent pl-2"
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full grid place-items-center text-xs font-semibold shrink-0 ${
                  isDone
                    ? "bg-primary text-primary-foreground"
                    : isActive
                    ? "bg-foreground text-background"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : i + 1}
              </span>
              <span className={`text-sm ${isActive ? "font-bold text-foreground" : "font-medium text-foreground/80"}`}>
                {s.label}
              </span>
            </button>
          );
        })}
      </nav>

      <a href="/" className="text-xs text-muted-foreground hover:text-foreground transition mt-4">
        ← Back to artchitectours
      </a>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-[280px] border-r border-border bg-card">
        {content}
      </aside>
      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              className="lg:hidden fixed inset-0 z-50 bg-foreground/40 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.aside
              className="lg:hidden fixed inset-y-0 left-0 z-50 w-[280px] bg-card border-r border-border"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function StepHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">{title}</h1>
      <p className="text-muted-foreground mt-2">{subtitle}</p>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <label className="block text-sm font-semibold mb-1.5">{children}</label>;
}

function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full h-11 rounded-xl border border-border bg-background px-4 text-sm outline-none focus:border-primary transition ${props.className ?? ""}`}
    />
  );
}

function PrimaryButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-foreground text-background font-semibold text-sm hover:scale-[1.02] active:scale-[0.99] transition shadow-elegant ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}

function StickyFooter({ children }: { children: React.ReactNode }) {
  return <div className="mt-10 flex justify-end gap-3">{children}</div>;
}

/* -------------------- Basics -------------------- */
function BasicsStep({
  value,
  onChange,
  onSave,
}: {
  value: TripState["basics"];
  onChange: (v: TripState["basics"]) => void;
  onSave: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const onFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange({ ...value, cover: reader.result as string });
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.title.trim() || !value.destination.trim()) {
      toast.error("Please fill in trip title and destination");
      return;
    }
    onSave();
  };

  return (
    <form onSubmit={handleSubmit}>
      <StepHeader title="Trip Basics" subtitle="Tell travelers what makes this journey unforgettable." />

      <div className="space-y-5">
        <div>
          <Label>Trip Title</Label>
          <TextInput
            placeholder="e.g. Sunrise over Patagonia"
            value={value.title}
            onChange={(e) => onChange({ ...value, title: e.target.value })}
          />
        </div>

        <div>
          <Label>Destination</Label>
          <div className="relative">
            <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <TextInput
              placeholder="Search city, country, or region"
              value={value.destination}
              onChange={(e) => onChange({ ...value, destination: e.target.value })}
              className="pl-9"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label>Start Date</Label>
            <div className="relative">
              <CalendarDays className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <TextInput
                type="date"
                value={value.start}
                onChange={(e) => onChange({ ...value, start: e.target.value })}
                className="pl-9"
              />
            </div>
          </div>
          <div>
            <Label>End Date</Label>
            <div className="relative">
              <CalendarDays className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <TextInput
                type="date"
                value={value.end}
                onChange={(e) => onChange({ ...value, end: e.target.value })}
                className="pl-9"
              />
            </div>
          </div>
        </div>

        <div>
          <Label>Short Description</Label>
          <textarea
            placeholder="A few lines to entice travelers..."
            value={value.description}
            onChange={(e) => onChange({ ...value, description: e.target.value })}
            className="w-full min-h-[120px] rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary transition resize-y"
          />
        </div>

        <div>
          <Label>Cover Image</Label>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              onFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileRef.current?.click()}
            className={`relative cursor-pointer rounded-2xl border-2 border-dashed transition overflow-hidden ${
              drag ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 bg-secondary/40"
            }`}
          >
            {value.cover ? (
              <div className="relative">
                <img src={value.cover} alt="Cover" className="w-full h-64 object-cover" />
                <div className="absolute inset-0 bg-foreground/30 opacity-0 hover:opacity-100 transition flex items-center justify-center gap-3">
                  <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-background text-foreground text-sm font-semibold">
                    <ImageIcon className="w-4 h-4" /> Replace image
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center px-6">
                <div className="w-12 h-12 rounded-2xl bg-background grid place-items-center shadow-card mb-3">
                  <Upload className="w-5 h-5 text-primary" />
                </div>
                <p className="text-sm font-semibold">Drag & drop your cover image</p>
                <p className="text-xs text-muted-foreground mt-1">or click to upload (JPG, PNG up to 10MB)</p>
              </div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </div>
        </div>
      </div>

      <StickyFooter>
        <PrimaryButton type="submit">Save and Continue</PrimaryButton>
      </StickyFooter>
    </form>
  );
}

/* -------------------- Pricing -------------------- */
function PricingStep({
  packages,
  onChange,
  onSave,
}: {
  packages: Pkg[];
  onChange: (p: Pkg[]) => void;
  onSave: () => void;
}) {
  const update = (id: string, patch: Partial<Pkg>) =>
    onChange(packages.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const remove = (id: string) => onChange(packages.filter((p) => p.id !== id));
  const duplicate = (id: string) => {
    const p = packages.find((x) => x.id === id);
    if (!p) return;
    onChange([...packages, { ...p, id: uid(), name: `${p.name} (Copy)` }]);
  };
  const add = () =>
    onChange([
      ...packages,
      { id: uid(), name: "New Package", price: "", currency: "USD", inventory: "", deposit: "", earlyBird: "" },
    ]);

  return (
    <div>
      <StepHeader title="Pricing & Packages" subtitle="Offer flexible options to suit every traveler." />

      <div className="space-y-4">
        {packages.map((p, i) => (
          <motion.div
            key={p.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-card p-5 shadow-card"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-muted-foreground micro-label">Package {i + 1}</span>
              <div className="flex items-center gap-1">
                <button onClick={() => duplicate(p.id)} className="p-2 rounded-lg hover:bg-secondary transition" title="Duplicate">
                  <Copy className="w-4 h-4" />
                </button>
                {packages.length > 1 && (
                  <button
                    onClick={() => remove(p.id)}
                    className="p-2 rounded-lg hover:bg-destructive/10 hover:text-destructive transition"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label>Package Name</Label>
                <TextInput value={p.name} onChange={(e) => update(p.id, { name: e.target.value })} />
              </div>
              <div>
                <Label>Price</Label>
                <div className="flex gap-2">
                  <select
                    value={p.currency}
                    onChange={(e) => update(p.id, { currency: e.target.value })}
                    className="h-11 rounded-xl border border-border bg-background px-2 text-sm"
                  >
                    <option>USD</option>
                    <option>EUR</option>
                    <option>GBP</option>
                  </select>
                  <TextInput
                    type="number"
                    placeholder="2400"
                    value={p.price}
                    onChange={(e) => update(p.id, { price: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Inventory</Label>
                <TextInput
                  type="number"
                  placeholder="Spots available"
                  value={p.inventory}
                  onChange={(e) => update(p.id, { inventory: e.target.value })}
                />
              </div>
              <div>
                <Label>Deposit (optional)</Label>
                <TextInput
                  type="number"
                  placeholder="500"
                  value={p.deposit}
                  onChange={(e) => update(p.id, { deposit: e.target.value })}
                />
              </div>
              <div>
                <Label>Early Bird Discount (optional)</Label>
                <TextInput
                  type="number"
                  placeholder="10%"
                  value={p.earlyBird}
                  onChange={(e) => update(p.id, { earlyBird: e.target.value })}
                />
              </div>
            </div>
          </motion.div>
        ))}

        <button
          onClick={add}
          className="w-full flex items-center justify-center gap-2 h-12 rounded-2xl border-2 border-dashed border-border hover:border-primary hover:text-primary text-muted-foreground transition font-semibold text-sm"
        >
          <Plus className="w-4 h-4" /> Add Package
        </button>
      </div>

      <StickyFooter>
        <PrimaryButton onClick={onSave}>Save and Continue</PrimaryButton>
      </StickyFooter>
    </div>
  );
}

/* -------------------- Itinerary -------------------- */
function ItineraryStep({
  days,
  onChange,
  onSave,
}: {
  days: Day[];
  onChange: (d: Day[]) => void;
  onSave: () => void;
}) {
  const add = () =>
    onChange([...days, { id: uid(), title: `Day ${days.length + 1}`, description: "" }]);
  const remove = (id: string) => onChange(days.filter((d) => d.id !== id));
  const update = (id: string, patch: Partial<Day>) =>
    onChange(days.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  const move = (id: string, dir: -1 | 1) => {
    const idx = days.findIndex((d) => d.id === id);
    const target = idx + dir;
    if (target < 0 || target >= days.length) return;
    const next = [...days];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  return (
    <div>
      <StepHeader title="Trip Itinerary" subtitle="Craft a day-by-day journey worth dreaming about." />

      <div className="space-y-3">
        <AnimatePresence>
          {days.map((d, i) => (
            <motion.div
              key={d.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="rounded-2xl border border-border bg-card p-5 shadow-card"
            >
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center gap-1 pt-1">
                  <button
                    onClick={() => move(d.id, -1)}
                    disabled={i === 0}
                    className="p-1 rounded hover:bg-secondary disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <GripVertical className="w-4 h-4 text-muted-foreground" />
                  <button
                    onClick={() => move(d.id, 1)}
                    disabled={i === days.length - 1}
                    className="p-1 rounded hover:bg-secondary disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl gradient-brand text-primary-foreground grid place-items-center font-bold text-sm shrink-0">
                      {i + 1}
                    </span>
                    <TextInput
                      placeholder={`Day ${i + 1} title`}
                      value={d.title}
                      onChange={(e) => update(d.id, { title: e.target.value })}
                    />
                  </div>
                  <textarea
                    placeholder="Describe the day's activities, meals, and highlights..."
                    value={d.description}
                    onChange={(e) => update(d.id, { description: e.target.value })}
                    className="w-full min-h-[90px] rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary transition resize-y"
                  />
                </div>

                {days.length > 1 && (
                  <button
                    onClick={() => remove(d.id)}
                    className="p-2 rounded-lg hover:bg-destructive/10 hover:text-destructive transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <button
          onClick={add}
          className="w-full flex items-center justify-center gap-2 h-12 rounded-2xl border-2 border-dashed border-border hover:border-primary hover:text-primary text-muted-foreground transition font-semibold text-sm"
        >
          <Plus className="w-4 h-4" /> Add Day
        </button>
      </div>

      <StickyFooter>
        <PrimaryButton onClick={onSave}>Save and Continue</PrimaryButton>
      </StickyFooter>
    </div>
  );
}

/* -------------------- Checkout -------------------- */
function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition ${value ? "bg-primary" : "bg-secondary"}`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-background shadow transition-transform ${
          value ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}

function CheckoutStep({
  value,
  onChange,
  onPublish,
  loading,
}: {
  value: TripState["checkout"];
  onChange: (c: TripState["checkout"]) => void;
  onPublish: () => void;
  loading: boolean;
}) {
  return (
    <div>
      <StepHeader title="Checkout Configuration" subtitle="Set up how travelers will book and pay." />

      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm">Enable Online Payments</div>
              <div className="text-xs text-muted-foreground mt-0.5">Accept cards, wallets, and bank transfers.</div>
            </div>
            <Toggle value={value.onlinePayments} onChange={(v) => onChange({ ...value, onlinePayments: v })} />
          </div>
          <div className="h-px bg-border" />
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm">Require Deposit</div>
              <div className="text-xs text-muted-foreground mt-0.5">Lock in spots with a partial payment.</div>
            </div>
            <Toggle value={value.requireDeposit} onChange={(v) => onChange({ ...value, requireDeposit: v })} />
          </div>
          {value.requireDeposit && (
            <div>
              <Label>Deposit Percentage</Label>
              <div className="flex items-center gap-2">
                <TextInput
                  type="number"
                  value={value.depositPct}
                  onChange={(e) => onChange({ ...value, depositPct: e.target.value })}
                  className="max-w-[120px]"
                />
                <span className="text-muted-foreground text-sm">%</span>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
          <div>
            <Label>Terms & Conditions</Label>
            <textarea
              value={value.terms}
              onChange={(e) => onChange({ ...value, terms: e.target.value })}
              className="w-full min-h-[100px] rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary transition resize-y"
              placeholder="Outline the terms travelers agree to..."
            />
          </div>
          <div>
            <Label>Cancellation Policy</Label>
            <textarea
              value={value.cancellation}
              onChange={(e) => onChange({ ...value, cancellation: e.target.value })}
              className="w-full min-h-[100px] rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary transition resize-y"
              placeholder="When can travelers cancel and what's refundable?"
            />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={value.requireAgreement}
              onChange={(e) => onChange({ ...value, requireAgreement: e.target.checked })}
              className="w-4 h-4 rounded border-border accent-primary"
            />
            <span className="text-sm">Require traveler agreement at checkout</span>
          </label>
        </div>
      </div>

      <StickyFooter>
        <PrimaryButton type="button" onClick={onPublish} disabled={loading}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Publish Trip
        </PrimaryButton>
      </StickyFooter>
    </div>
  );
}

/* -------------------- Published Modal -------------------- */
function PublishedModal({
  open,
  onClose,
  onViewTrip,
  onDashboard,
}: {
  open: boolean;
  onClose: () => void;
  onViewTrip: () => void;
  onDashboard: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="absolute inset-0 bg-foreground/40 backdrop-blur-md"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className="relative w-full max-w-[460px] rounded-3xl bg-card p-8 shadow-elegant text-center"
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.1 }}
              className="mx-auto w-20 h-20 rounded-full gradient-brand grid place-items-center shadow-glow mb-5"
            >
              <Check className="w-10 h-10 text-primary-foreground" strokeWidth={3} />
            </motion.div>
            <h2 className="text-2xl font-bold tracking-tight">Trip Published Successfully</h2>
            <p className="text-muted-foreground text-sm mt-2">Your trip is now ready to accept bookings.</p>
            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                onClick={onViewTrip}
                className="flex-1 h-11 rounded-xl bg-foreground text-background font-semibold text-sm hover:opacity-90 transition"
              >
                View Trip
              </button>
              <button
                onClick={onDashboard}
                className="flex-1 h-11 rounded-xl border border-border bg-background font-semibold text-sm hover:bg-secondary transition"
              >
                Back to Dashboard
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
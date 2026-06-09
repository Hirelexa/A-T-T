import cubeHousesImg from "@/assets/cube-houses.png";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth-store";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

const signinSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(6, "At least 6 characters").max(72),
  });

type SigninValues = z.infer<typeof signinSchema>;
type SignupValues = z.infer<typeof signupSchema>;

function SignInForm({ onAuthed }: { onAuthed: (u: { email: string; name?: string }) => void }) {
  const { register, handleSubmit, formState } = useForm<SigninValues>({
    resolver: zodResolver(signinSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: SigninValues) => {
    try {
      const res = await fetch(`${API_BASE}/api/signin`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await res.json();
      if (!res.ok) { toast.error(result.error || "Unable to sign in"); return; }
      onAuthed({ email: result.user.email, name: result.user.name });
    } catch {
      toast.error("Unable to connect to the server");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="artch-form">
      <div className="artch-field-group">
        <label className="artch-field-label">EMAIL</label>
        <input
          type="email"
          placeholder="john@servicehub.com"
          autoComplete="email"
          className="artch-field-input"
          {...register("email")}
        />
        {formState.errors.email && <p className="artch-field-error">{formState.errors.email.message}</p>}
      </div>
      <div className="artch-field-group">
        <label className="artch-field-label">PASSWORD</label>
        <input
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          className="artch-field-input"
          {...register("password")}
        />
        {formState.errors.password && <p className="artch-field-error">{formState.errors.password.message}</p>}
      </div>
      <div className="artch-form-actions">
        <button type="submit" disabled={formState.isSubmitting} className="artch-btn-primary">
          {formState.isSubmitting ? <Loader2 className="artch-spinner" /> : "LOG IN"}
        </button>
      </div>
    </form>
  );
}

function SignUpForm({ onAuthed }: { onAuthed: (u: { email: string; name?: string }) => void }) {
  const { register, handleSubmit, formState } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = async (values: SignupValues) => {
    try {
      const res = await fetch(`${API_BASE}/api/signup`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await res.json();
      if (!res.ok) { toast.error(result.error || "Unable to create account"); return; }
      onAuthed({ email: result.user.email, name: result.user.name });
    } catch {
      toast.error("Unable to connect to the server");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="artch-form">
      <div className="artch-field-group">
        <label className="artch-field-label">FULL NAME</label>
        <input
          type="text"
          placeholder="Your name"
          autoComplete="name"
          className="artch-field-input"
          {...register("name")}
        />
        {formState.errors.name && <p className="artch-field-error">{formState.errors.name.message}</p>}
      </div>
      <div className="artch-field-group">
        <label className="artch-field-label">EMAIL</label>
        <input
          type="email"
          placeholder="john@servicehub.com"
          autoComplete="email"
          className="artch-field-input"
          {...register("email")}
        />
        {formState.errors.email && <p className="artch-field-error">{formState.errors.email.message}</p>}
      </div>
      <div className="artch-field-group">
        <label className="artch-field-label">PASSWORD</label>
        <input
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
          className="artch-field-input"
          {...register("password")}
        />
        {formState.errors.password && <p className="artch-field-error">{formState.errors.password.message}</p>}
      </div>
      <div className="artch-form-actions">
        <button type="submit" disabled={formState.isSubmitting} className="artch-btn-primary">
          {formState.isSubmitting ? <Loader2 className="artch-spinner" /> : "CREATE ACCOUNT"}
        </button>
      </div>
    </form>
  );
}

export function ArtchitectoursLanding() {
  const [showAuth, setShowAuth] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const { setUser } = useAuth();

  const handleAuthed = (u: { email: string; name?: string }) => {
    setUser(u);
    toast.success(mode === "signin" ? "Welcome back!" : "Account created!");
    // Full page navigation so AuthProvider re-hydrates from localStorage
    // before RequireAuth runs its check on the dashboard route.
    window.location.href = "/dashboard";
  };

  return (
    <div className="artch-root">
      {/* Ticker banner */}
      <div className="artch-ticker">
        <div className="artch-ticker-track">
          {[0, 1].map((i) => (
            <span key={i} className="artch-ticker-text">
              TRAVEL AGENCY EXPERT IN ARCHITECTURAL TRIPS &nbsp;·&nbsp;
              CURATED BY ARCHITECTS &nbsp;·&nbsp;
              ARCHITECTURAL, URBANISM AND DESIGN FOCUS &nbsp;·&nbsp;
              TRAVEL : LIVE THE ARCHITECTURE &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
            </span>
          ))}
        </div>
      </div>

      {/* Main layout: hero + right panel */}
      <div className="artch-body">
        {/* Hero image */}
        <div className="artch-hero">
          <img src={cubeHousesImg} alt="Cube Houses — Rotterdam" className="artch-hero-img" />
          <div className="artch-hero-overlay">
            <h1 className="artch-hero-title">LIVE THE<br />ARCHITECTURE</h1>
            <p className="artch-hero-sub">CURATED TRIPS · EXPERT ARCHITECTS · UNIQUE EXPERIENCES</p>
          </div>
        </div>

        {showAuth ? (
          /* ── Auth panel ── */
          <div className="artch-auth-panel">
            <div className="artch-auth-inner">
              {/* Logo */}
              <div className="artch-auth-logo">
                <div className="artch-auth-logo-box">a</div>
                <span className="artch-auth-brand">artchitectours</span>
              </div>

              {/* Tab toggle */}
              <div className="artch-tab-toggle">
                <button
                  onClick={() => setMode("signup")}
                  className={`artch-tab-btn ${mode === "signup" ? "artch-tab-active" : ""}`}
                >
                  SIGN UP
                </button>
                <button
                  onClick={() => setMode("signin")}
                  className={`artch-tab-btn ${mode === "signin" ? "artch-tab-active" : ""}`}
                >
                  LOG IN
                </button>
              </div>

              {/* Form */}
              {mode === "signup" ? (
                <SignUpForm onAuthed={handleAuthed} />
              ) : (
                <SignInForm onAuthed={handleAuthed} />
              )}

              {/* Back button */}
              <button onClick={() => setShowAuth(false)} className="artch-btn-back">
                BACK
              </button>
            </div>
          </div>
        ) : (
          /* ── Normal nav ── */
          <div className="artch-right">
            {/* SIGN IN column */}
            <div className="artch-signin-col">
              <button onClick={() => setShowAuth(true)} className="artch-signin-btn">
                <span className="artch-nav-dot artch-nav-dot-white" />
                <span className="artch-nav-label">SIGN IN</span>
              </button>
            </div>

            {/* Main nav column */}
            <nav className="artch-sidenav">
              <a href="#trips" className="artch-nav-item artch-nav-active">
                <span className="artch-nav-dot" />
                <span className="artch-nav-label">TRIPS</span>
              </a>
              <a href="#services" className="artch-nav-item">
                <span className="artch-nav-dot" />
                <span className="artch-nav-label">TRAVEL SERVICES</span>
              </a>
              <a href="#about" className="artch-nav-item">
                <span className="artch-nav-dot" />
                <span className="artch-nav-label">ABOUT US</span>
              </a>
              <a href="#contact" className="artch-nav-item">
                <span className="artch-nav-dot" />
                <span className="artch-nav-label">CONTACT</span>
              </a>
            </nav>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="artch-footer">
        <div className="artch-footer-logo">
          <div className="artch-logo-box">a</div>
          <span className="artch-brand">artchitectours</span>
        </div>
        <span className="artch-copy">© Artchitectours. All rights reserved</span>
      </footer>
    </div>
  );
}

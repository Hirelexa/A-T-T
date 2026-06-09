import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Compass, Eye, EyeOff, Loader2, Mail, Lock, User } from "lucide-react";
import { useAuth } from "@/lib/auth-store";


const signinSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "At least 6 characters"),
});

const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(6, "At least 6 characters").max(72),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";

type SigninValues = z.infer<typeof signinSchema>;
type SignupValues = z.infer<typeof signupSchema>;

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.6 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.9 6.1 29.7 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.9 6.1 29.7 4 24 4 16.3 4 9.7 8.4 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.5 0 10.5-2.1 14.3-5.5l-6.6-5.4C29.6 34.7 26.9 36 24 36c-5.3 0-9.7-3.4-11.3-8.1l-6.5 5C9.6 39.5 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.7l6.6 5.4C41.7 35.5 44 30.2 44 24c0-1.2-.1-2.4-.4-3.5z"/>
    </svg>
  );
}

export function AuthModalHost() {
  const { modal, closeAuth, setMode, setUser } = useAuth();
  return (
    <AnimatePresence>
      {modal.open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="absolute inset-0 bg-foreground/40 backdrop-blur-md"
            onClick={closeAuth}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-[420px] rounded-3xl bg-card text-card-foreground shadow-elegant p-7"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <AuthPanel
              mode={modal.mode}
              onClose={closeAuth}
              onSwitch={setMode}
              onAuthed={(u) => {
                setUser(u);
                closeAuth();
                toast.success("Successfully signed in");
                window.location.href = "http://localhost:8080/dashboard";
              }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AuthPanel({
  mode,
  onClose,
  onSwitch,
  onAuthed,
}: {
  mode: "signin" | "signup";
  onClose: () => void;
  onSwitch: (m: "signin" | "signup") => void;
  onAuthed: (u: { email: string; name?: string }) => void;
}) {
  const [show, setShow] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  return (
    <div>
      <button
        aria-label="Close"
        onClick={onClose}
        className="absolute right-4 top-4 text-muted-foreground hover:text-foreground transition"
      >
        ✕
      </button>

      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-12 h-12 rounded-2xl gradient-brand grid place-items-center shadow-glow mb-3">
          <Compass className="w-6 h-6 text-primary-foreground" strokeWidth={2.5} />
        </div>
        <h2 className="text-2xl font-bold tracking-tight">
          {mode === "signin" ? "Welcome Back" : "Create your account"}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {mode === "signin"
            ? "Sign in to manage your trips and bookings"
            : "Join artchitectours and start building unforgettable trips"}
        </p>
      </div>

      <button
        type="button"
        disabled={googleLoading}
        onClick={() => {
          setGoogleLoading(true);
          setTimeout(() => {
            setGoogleLoading(false);
            onAuthed({ email: "you@google.com", name: "Google User" });
          }, 800);
        }}
        className="w-full flex items-center justify-center gap-3 h-11 rounded-xl border border-border bg-background hover:bg-secondary transition font-medium text-sm shadow-sm"
      >
        {googleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
        Continue with Google
      </button>

      <div className="flex items-center gap-3 my-5">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground uppercase tracking-wider">or</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      {mode === "signin" ? (
        <SigninForm show={show} setShow={setShow} onAuthed={onAuthed} />
      ) : (
        <SignupForm show={show} setShow={setShow} onAuthed={onAuthed} />
      )}

      <p className="mt-5 text-center text-sm text-muted-foreground">
        {mode === "signin" ? (
          <>
            Don't have an account?{" "}
            <button onClick={() => onSwitch("signup")} className="text-primary font-semibold hover:underline">
              Sign Up
            </button>
          </>
        ) : (
          <>
            Already a member?{" "}
            <button onClick={() => onSwitch("signin")} className="text-primary font-semibold hover:underline">
              Log In
            </button>
          </>
        )}
      </p>
    </div>
  );
}

function Field({
  icon,
  error,
  children,
}: {
  icon: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <div className={`flex items-center gap-2 h-11 rounded-xl border bg-background px-3 transition focus-within:border-primary ${error ? "border-destructive" : "border-border"}`}>
        <span className="text-muted-foreground">{icon}</span>
        {children}
      </div>
      {error && <p className="text-xs text-destructive pl-1">{error}</p>}
    </div>
  );
}

function SigninForm({
  show,
  setShow,
  onAuthed,
}: {
  show: boolean;
  setShow: (v: boolean) => void;
  onAuthed: (u: { email: string }) => void;
}) {
  const form = useForm<SigninValues>({
    resolver: zodResolver(signinSchema),
    defaultValues: { email: "", password: "" },
  });
  const { register, handleSubmit, formState } = form;

  const onSubmit = async (values: SigninValues) => {
    try {
      const response = await fetch(`${API_BASE}/api/signin`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(result.error || "Unable to sign in");
        return;
      }
      onAuthed({ email: result.user.email });
    } catch (error) {
      console.error(error);
      toast.error("Unable to connect to the backend");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <Field icon={<Mail className="w-4 h-4" />} error={formState.errors.email?.message}>
        <input
          type="email"
          placeholder="Email address"
          className="flex-1 bg-transparent outline-none text-sm"
          {...register("email")}
        />
      </Field>
      <Field icon={<Lock className="w-4 h-4" />} error={formState.errors.password?.message}>
        <input
          type={show ? "text" : "password"}
          placeholder="Password"
          className="flex-1 bg-transparent outline-none text-sm"
          {...register("password")}
        />
        <button type="button" onClick={() => setShow(!show)} className="text-muted-foreground">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </Field>
      <button
        type="submit"
        disabled={formState.isSubmitting}
        className="w-full h-11 rounded-xl bg-foreground text-background font-semibold text-sm hover:opacity-90 transition shadow-elegant disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {formState.isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
        Log In
      </button>
    </form>
  );
}

function SignupForm({
  show,
  setShow,
  onAuthed,
}: {
  show: boolean;
  setShow: (v: boolean) => void;
  onAuthed: (u: { email: string; name: string }) => void;
}) {
  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "", confirm: "" },
  });
  const { register, handleSubmit, formState } = form;

  const onSubmit = async (values: SignupValues) => {
    try {
      const response = await fetch(`${API_BASE}/api/signup`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          password: values.password,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(result.error || "Unable to create account");
        return;
      }
      onAuthed({ email: result.user.email, name: result.user.name });
    } catch (error) {
      console.error(error);
      toast.error("Unable to connect to the backend");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <Field icon={<User className="w-4 h-4" />} error={formState.errors.name?.message}>
        <input
          type="text"
          placeholder="Full name"
          className="flex-1 bg-transparent outline-none text-sm"
          {...register("name")}
        />
      </Field>
      <Field icon={<Mail className="w-4 h-4" />} error={formState.errors.email?.message}>
        <input
          type="email"
          placeholder="Email address"
          className="flex-1 bg-transparent outline-none text-sm"
          {...register("email")}
        />
      </Field>
      <Field icon={<Lock className="w-4 h-4" />} error={formState.errors.password?.message}>
        <input
          type={show ? "text" : "password"}
          placeholder="Password"
          className="flex-1 bg-transparent outline-none text-sm"
          {...register("password")}
        />
        <button type="button" onClick={() => setShow(!show)} className="text-muted-foreground">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </Field>
      <Field icon={<Lock className="w-4 h-4" />} error={formState.errors.confirm?.message}>
        <input
          type={show ? "text" : "password"}
          placeholder="Confirm password"
          className="flex-1 bg-transparent outline-none text-sm"
          {...register("confirm")}
        />
      </Field>
      <button
        type="submit"
        disabled={formState.isSubmitting}
        className="w-full h-11 rounded-xl bg-foreground text-background font-semibold text-sm hover:opacity-90 transition shadow-elegant disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {formState.isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
        Create Account
      </button>
    </form>
  );
}
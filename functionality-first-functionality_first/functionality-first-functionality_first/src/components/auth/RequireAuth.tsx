import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-store";

/**
 * Client-side route guard. Hydration-safe: waits one tick before redirecting
 * so that AuthProvider can rehydrate the user from localStorage.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { authenticated } = useAuth();
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // give AuthProvider's hydration effect a chance to run
    const t = setTimeout(() => setChecked(true), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (checked && !authenticated) {
      navigate({ to: "/" });
    }
  }, [checked, authenticated, navigate]);

  if (!checked || !authenticated) {
    return null;
  }

  return <>{children}</>;
}

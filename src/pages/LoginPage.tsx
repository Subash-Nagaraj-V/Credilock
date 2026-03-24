import { useState } from "react";
import { Link, useNavigate, useLocation, Navigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { motion } from "framer-motion";
import logo from "@/assets/logo.png";

export default function LoginPage() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);

  if (authLoading) {
    return (
      <div className="auth-container">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const from = (location.state as any)?.from || "/dashboard";

    if (failedAttempts >= 5) {
      setError("Too many failed attempts. Try again later.");
      return;
    }

    setLoading(true);
    setError("");

    // Demo Admin Bypass
    if (emailOrPhone === "admin@credilock.ai" && password === "password123") {
      localStorage.setItem("credilock_demo_mode", "true");
      localStorage.setItem("credilock_is_admin", "true");
      navigate(from, { replace: true });
      setLoading(false);
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: emailOrPhone,
      password,
    });

    if (signInError) {
      if (signInError.message?.includes("rate_limit")) {
        setError("Please wait a moment before trying again.");
      } else {
        setFailedAttempts((p) => p + 1);
        setError("Incorrect email or password.");
      }
      setLoading(false);
      return;
    }

    navigate(from, { replace: true });
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="auth-card">
          <div className="text-center mb-8">
            <div className="mx-auto w-40 h-40 mb-2 overflow-hidden rounded-2xl shadow-lg border border-white/5">
              <img src={logo} alt="CREDILOCK Logo" className="w-full h-full object-contain" />
            </div>
            <p className="text-muted-foreground">Secure System Access</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1.5 text-muted-foreground uppercase tracking-wider">Identifier</label>
              <input
                type="text"
                className="input-field"
                value={emailOrPhone}
                onChange={(e) => setEmailOrPhone(e.target.value)}
                placeholder="Email or Username"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5 text-muted-foreground uppercase tracking-wider">Access Key</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  className="input-field pr-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm cursor-pointer bg-transparent">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                Remember me
              </label>
              <span className="text-sm text-muted-foreground cursor-not-allowed">
                Reset Access Key
              </span>
            </div>

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary-gradient w-full flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-border text-center">
            <Link to="/register" className="text-sm font-medium text-primary hover:underline uppercase tracking-widest">
              Access Code Entry →
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

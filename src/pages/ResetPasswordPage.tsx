import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Loader2, Check, X, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import PasswordStrengthMeter from "@/components/PasswordStrengthMeter";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [sessionValid, setSessionValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    if (!code) {
      navigate("/forgot-password", { replace: true });
      return;
    }
    supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) {
        setSessionValid(false);
      } else {
        setSessionValid(true);
      }
      setLoading(false);
    });
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    setSubmitting(true);
    setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) { setError(updateError.message); setSubmitting(false); return; }
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="auth-container">
        <div className="auth-card text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Validating your reset link...</p>
        </div>
      </div>
    );
  }

  if (!sessionValid) {
    return (
      <div className="auth-container">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-md">
          <div className="auth-card text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-6">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <h1 className="text-2xl font-bold mb-2">This reset link has expired</h1>
            <p className="text-muted-foreground mb-6">
              Password reset links are single-use and expire after 1 hour.
            </p>
            <Link to="/forgot-password" className="btn-primary-gradient inline-block">
              Request a New Link
            </Link>
            <div className="mt-4">
              <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground">
                Back to Login
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="auth-card">
          <h1 className="text-2xl font-bold mb-6">Set your new password</h1>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium mb-1.5">New password</label>
              <input type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <PasswordStrengthMeter password={password} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5">Confirm password</label>
              <input type="password" className="input-field" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
              {confirmPassword && (
                <div className="flex items-center gap-1 mt-1">
                  {password === confirmPassword ? (
                    <><Check className="h-4 w-4 text-success" /><span className="text-xs text-success">Passwords match</span></>
                  ) : (
                    <><X className="h-4 w-4 text-destructive" /><span className="text-xs text-destructive">Passwords don't match</span></>
                  )}
                </div>
              )}
            </div>
            {error && <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-2">{error}</p>}
            <button type="submit" disabled={submitting || password !== confirmPassword} className="btn-primary-gradient w-full flex items-center justify-center gap-2">
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Reset Password
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

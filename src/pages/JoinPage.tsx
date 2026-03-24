import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { Loader2, Clock, CheckCircle, LinkIcon, Shield } from "lucide-react";
import { motion } from "framer-motion";

interface InvitePreview {
  status: "active" | "expired" | "consumed" | "invalidated" | "invalid";
  referrer_name?: string;
  referrer_tier?: string;
  referrer_trust_score?: number;
  referrer_successful_refs?: number;
  expires_at?: string;
  locked_to_last4?: string;
}

export default function JoinPage() {
  const { token } = useParams<{ token: string }>();
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    supabase.functions
      .invoke("get-invite-preview", { body: { token } })
      .then(({ data, error }) => {
        if (error || !data) setInvite({ status: "invalid" });
        else setInvite(data as InvitePreview);
        setLoading(false);
      });
  }, [token]);

  if (authLoading || loading) {
    return (
      <div className="auth-container">
        <div className="w-full max-w-md">
          <div className="auth-card space-y-4 animate-pulse">
            <div className="h-6 bg-muted rounded w-3/4 mx-auto" />
            <div className="h-4 bg-muted rounded w-1/2 mx-auto" />
            <div className="h-32 bg-muted rounded" />
            <div className="h-12 bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="auth-container">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-md">
          <div className="auth-card text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6">
              <CheckCircle className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-bold mb-2">You already have a CREDILOCK account.</h1>
            <p className="text-muted-foreground mb-6">You're already signed in.</p>
            <button onClick={() => navigate("/dashboard")} className="btn-primary-gradient">
              Go to Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!invite || invite.status === "invalid") {
    return (
      <div className="auth-container">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-md">
          <div className="auth-card text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-6">
              <LinkIcon className="h-8 w-8 text-destructive" />
            </div>
            <h1 className="text-2xl font-bold mb-2">This invite link is not valid</h1>
            <p className="text-muted-foreground mb-6">Make sure you copied the full link from your SMS or email.</p>
            <Link to="/" className="btn-primary-gradient inline-block">Go to CREDILOCK Home</Link>
          </div>
        </motion.div>
      </div>
    );
  }

  if (invite.status === "expired") {
    return (
      <div className="auth-container">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-md">
          <div className="auth-card text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center mb-6">
              <Clock className="h-8 w-8 text-warning" />
            </div>
            <h1 className="text-2xl font-bold mb-2">This invite has expired</h1>
            <p className="text-muted-foreground mb-6">
              Ask {invite.referrer_name} to send a new one.
            </p>
            <Link to="/" className="btn-primary-gradient inline-block">Go to CREDILOCK Home</Link>
          </div>
        </motion.div>
      </div>
    );
  }

  if (invite.status === "consumed") {
    return (
      <div className="auth-container">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-md">
          <div className="auth-card text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-6">
              <CheckCircle className="h-8 w-8 text-success" />
            </div>
            <h1 className="text-2xl font-bold mb-2">This invite has already been used</h1>
            <p className="text-muted-foreground mb-6">If this was you, log in to your account.</p>
            <Link to="/login" className="btn-primary-gradient inline-block">Log In</Link>
          </div>
        </motion.div>
      </div>
    );
  }

  // Active invite
  const expiresAt = invite.expires_at ? new Date(invite.expires_at) : null;

  return (
    <div className="auth-container">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="auth-card">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold gradient-text mb-2">You've been invited to CREDILOCK</h1>
            <p className="text-muted-foreground">A personal invitation from a trusted member</p>
          </div>

          <div className="bg-muted/50 rounded-xl p-6 mb-6 space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-semibold">{invite.referrer_name}</p>
                <p className="text-sm text-muted-foreground capitalize">{invite.referrer_tier} member</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-card rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-primary">{invite.referrer_trust_score ?? 0}</p>
                <p className="text-xs text-muted-foreground">Trust Score</p>
              </div>
              <div className="bg-card rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-primary">{invite.referrer_successful_refs ?? 0}</p>
                <p className="text-xs text-muted-foreground">Successful Referrals</p>
              </div>
            </div>

            {expiresAt && (
              <p className="text-xs text-muted-foreground text-center">
                Expires {expiresAt.toLocaleDateString()} at {expiresAt.toLocaleTimeString()}
              </p>
            )}
          </div>

          <button
            onClick={() => navigate(`/register?code=${token}&locked=true`)}
            className="btn-primary-gradient w-full"
          >
            Accept Invite and Create Account
          </button>
        </div>
      </motion.div>
    </div>
  );
}

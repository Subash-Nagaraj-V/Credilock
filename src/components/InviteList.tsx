import { motion } from "framer-motion";
import { Check, Clock, X, Ban, ChevronDown, ChevronRight } from "lucide-react";

interface InviteRecord {
  id: string;
  code: string;
  status: string;
  created_at: string;
  expires_at: string;
  consumed_at: string | null;
  locked_phone_last4: string;
  referrer_name: string;
  referee_name: string | null;
}

interface Props {
  invites: InviteRecord[];
  loading: boolean;
}

const statusConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  active: { icon: <Clock className="h-3.5 w-3.5" />, color: "text-warning bg-warning/10", label: "Active" },
  consumed: { icon: <Check className="h-3.5 w-3.5" />, color: "text-success bg-success/10", label: "Activated" },
  expired: { icon: <X className="h-3.5 w-3.5" />, color: "text-muted-foreground bg-muted", label: "Expired" },
  invalidated: { icon: <Ban className="h-3.5 w-3.5" />, color: "text-destructive bg-destructive/10", label: "Invalidated" },
};

export default function InviteList({ invites, loading }: Props) {
  if (loading) {
    return (
      <div className="auth-card">
        <div className="animate-pulse space-y-3">
          <div className="h-5 bg-muted rounded w-1/3" />
          {[1, 2, 3].map((i) => <div key={i} className="h-12 bg-muted rounded-lg" />)}
        </div>
      </div>
    );
  }

  if (!invites.length) {
    return (
      <div className="auth-card text-center py-8">
        <p className="text-muted-foreground">No invite codes yet. Generate one above!</p>
      </div>
    );
  }

  return (
    <div className="auth-card">
      <h3 className="text-lg font-bold mb-4 font-[family-name:var(--font-display)]">Your Invite Codes</h3>
      <div className="space-y-2">
        {invites.map((invite, i) => {
          const cfg = statusConfig[invite.status] || statusConfig.active;
          return (
            <motion.div
              key={invite.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/50"
            >
              <div className="flex items-center gap-3">
                <code className="font-mono font-semibold text-sm tracking-wider text-foreground">{invite.code}</code>
                <span className="text-xs text-muted-foreground">→ •••{invite.locked_phone_last4}</span>
              </div>
              <div className="flex items-center gap-2">
                {invite.referee_name && (
                  <span className="text-xs text-success font-medium">{invite.referee_name}</span>
                )}
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${cfg.color}`}>
                  {cfg.icon} {cfg.label}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

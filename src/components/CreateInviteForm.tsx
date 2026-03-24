import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { Loader2, Copy, Check, Send } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface Props {
  onInviteCreated: () => void;
}

export default function CreateInviteForm({ onInviteCreated }: Props) {
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [copied, setCopied] = useState(false);

  const handleCreate = async () => {
    setLoading(true);
    setError("");
    setGeneratedCode("");

    const isDemoMode = localStorage.getItem("credilock_demo_mode") === "true";

    if (isDemoMode) {
      setTimeout(() => {
        const dummy = "DEMO-" + Math.random().toString(36).substring(2, 8).toUpperCase();
        setGeneratedCode(dummy);
        setPhone("");
        toast.success("Demo code generated!");
        onInviteCreated();
        setLoading(false);
      }, 800);
      return;
    }

    let cleanPhone = phone.replace(/[^\d]/g, "");
    const ccDigits = countryCode.replace(/[^\d]/g, "");
    if (cleanPhone.startsWith(ccDigits)) {
      cleanPhone = cleanPhone.slice(ccDigits.length);
    }
    const fullPhone = `${countryCode}${cleanPhone}`;
    const { data: { session } } = await supabase.auth.getSession();

    const { data, error: fnErr } = await supabase.functions.invoke("create-invite", {
      body: { locked_phone: fullPhone },
      headers: { Authorization: `Bearer ${session?.access_token}` },
    });

    if (fnErr || !data?.success) {
      const msgs: Record<string, string> = {
        self_invite: "You can't invite your own number.",
        active_invite_exists: "Already have an active invite for this number.",
        phone_already_registered: "Number already registered.",
        phone_required: "Please enter a phone number.",
      };
      setError(msgs[data?.reason] || data?.reason || "Failed to create invite.");
      setLoading(false);
      return;
    }

    setGeneratedCode(data.code);
    setPhone("");
    toast.success("Invite code generated!");
    onInviteCreated();
    setLoading(false);
  };

  const handleCopy = async () => {
    const joinUrl = `${window.location.host}/join/${generatedCode}`;
    await navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    toast.success("Invite link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="auth-card">
      <h3 className="text-lg font-bold mb-4 font-[family-name:var(--font-display)]">Generate Invite Code</h3>

      <div className="space-y-3">
        <div className="flex gap-2">
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="input-field w-24 text-sm"
          >
            <option value="+91">+91</option>
            <option value="+1">+1</option>
          </select>
          <input
            type="tel"
            className="input-field flex-1"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number"
          />
        </div>

        {error && (
          <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-2 text-center">{error}</p>
        )}

        <button
          onClick={handleCreate}
          disabled={loading || !phone.trim()}
          className="btn-primary-gradient w-full flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Generate Code
        </button>
      </div>

      <AnimatePresence>
        {generatedCode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4"
          >
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
              <p className="text-sm text-muted-foreground">Share this code with your contact:</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-card text-center text-xl font-mono font-bold tracking-widest py-2 rounded-lg text-primary">
                  {generatedCode}
                </code>
                <button
                  onClick={handleCopy}
                  className="p-2 rounded-lg bg-card border border-border hover:bg-muted transition-colors"
                >
                  {copied ? <Check className="h-5 w-5 text-success" /> : <Copy className="h-5 w-5 text-muted-foreground" />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

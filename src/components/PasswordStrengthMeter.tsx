import { Check, X } from "lucide-react";

const requirements = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "Uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Number", test: (p: string) => /\d/.test(p) },
  { label: "Special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

export default function PasswordStrengthMeter({ password }: { password: string }) {
  const met = requirements.filter((r) => r.test(password)).length;
  const color = met <= 1 ? "bg-destructive" : met <= 2 ? "bg-destructive" : met === 3 ? "bg-warning" : "bg-success";
  const width = password.length === 0 ? "0%" : `${(met / 4) * 100}%`;

  return (
    <div className="mt-2 space-y-2">
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={`strength-bar ${color}`} style={{ width }} />
      </div>
      <div className="grid grid-cols-2 gap-1">
        {requirements.map((r) => (
          <div key={r.label} className="flex items-center gap-1">
            {r.test(password) ? (
              <Check className="h-3 w-3 text-success" />
            ) : (
              <X className="h-3 w-3 text-muted-foreground" />
            )}
            <span className={`text-xs ${r.test(password) ? "text-success" : "text-muted-foreground"}`}>
              {r.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

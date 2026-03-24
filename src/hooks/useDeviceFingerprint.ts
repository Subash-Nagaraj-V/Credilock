import { useEffect, useState } from "react";

async function computeFingerprint(): Promise<string> {
  const raw = [
    navigator.userAgent,
    `${screen.width}x${screen.height}`,
    String(screen.colorDepth),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    navigator.language,
  ].join("|");

  const encoder = new TextEncoder();
  const data = encoder.encode(raw);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function useDeviceFingerprint() {
  const [fingerprint, setFingerprint] = useState<string>("");

  useEffect(() => {
    computeFingerprint().then(setFingerprint);
  }, []);

  return fingerprint;
}

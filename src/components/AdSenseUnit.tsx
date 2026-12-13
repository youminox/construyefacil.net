"use client";

import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT } from "@/lib/site";

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

interface AdSenseUnitProps {
  slot: string;
  variant?: "in-article" | "display";
  enabled?: boolean;
  className?: string;
}

export default function AdSenseUnit({
  slot,
  variant = "display",
  enabled = true,
  className = "my-8",
}: AdSenseUnitProps) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !slot || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script not loaded or blocked by client
    }
  }, [enabled, slot]);

  if (!enabled || !slot) return null;

  return (
    <div className={className}>
      {variant === "in-article" ? (
        <ins
          className="adsbygoogle"
          style={{ display: "block", textAlign: "center" }}
          data-ad-layout="in-article"
          data-ad-format="fluid"
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slot}
        />
      ) : (
        <ins
          className="adsbygoogle"
          style={{ display: "block" }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      )}
    </div>
  );
}

"use client";

import { trackWhatsAppClick } from "@/lib/gtm";

const WHATSAPP_NUMBER = "905324072694";

export default function WhatsAppCta({
  label,
  message,
  location,
  variant = "solid",
}: {
  label: string;
  message: string;
  location: string;
  variant?: "solid" | "outline";
}) {
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  const cls =
    variant === "solid"
      ? "bg-orange text-white hover:bg-orange-dark"
      : "border border-white/40 text-white hover:bg-white/10";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        trackWhatsAppClick({
          click_location: location,
          click_text: label,
          service_interest: "dijital_donusum",
        })
      }
      className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-colors ${cls}`}
    >
      {label}
    </a>
  );
}

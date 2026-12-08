"use client";

import { useState } from "react";
import { useParams } from "next/navigation";

// BSA Phase 27 Area 7 (template v71) — the demo payment provider's stand-in
// for Square's hosted checkout, for a paid TRIP booking. Only reachable while
// "demo" is the site's payment provider; a Square connection sends the
// customer to Square's own page instead. Confirming calls the same
// completeTripBooking a real Square webhook calls (registers the travellers),
// then continues to /trip-booked like Square's redirect does.
export default function DemoTripCheckoutPage() {
  const params = useParams<{ token: string }>();
  const [state, setState] = useState<"idle" | "confirming" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleConfirm() {
    setState("confirming");
    setMessage(null);
    try {
      const res = await fetch("/api/trips/book/demo-confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: params.token }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setState("error");
        setMessage(json.message ?? "Something went wrong. Please try again.");
        return;
      }
      let next = "/";
      try {
        const u = new URL(json.successUrl);
        next = `${u.pathname}${u.search}`; // stay on this site
      } catch {
        /* keep "/" */
      }
      window.location.href = next;
    } catch {
      setState("error");
      setMessage("Something went wrong. Please try again.");
    }
  }

  return (
    <div style={{ maxWidth: 480, margin: "64px auto", padding: "0 24px", fontFamily: "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" }}>
      <div style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 32, background: "#fff" }}>
        <div style={{ display: "inline-block", background: "#fff3cd", color: "#856404", fontSize: 12, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", padding: "4px 10px", borderRadius: 6, marginBottom: 16 }}>
          Demo mode — no real charge
        </div>
        <h1 style={{ fontSize: 20, margin: "0 0 12px" }}>Confirm your trip payment</h1>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: "#444", margin: "0 0 24px" }}>
          This is a demo checkout standing in for the real card payment page (Square). Confirming does not charge
          anything; it completes the booking exactly as a real payment would and registers the travellers for the trip.
        </p>
        <button
          onClick={handleConfirm}
          disabled={state === "confirming"}
          style={{ background: "#5b21b6", color: "#fff", border: "none", borderRadius: 8, padding: "12px 24px", fontSize: 15, fontWeight: 600, cursor: state === "confirming" ? "default" : "pointer", opacity: state === "confirming" ? 0.7 : 1 }}
        >
          {state === "confirming" ? "Confirming…" : "Pay (demo)"}
        </button>
        {message && <p style={{ color: "#b91c1c", fontSize: 14, marginTop: 16 }}>{message}</p>}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

// Renders on the live staging site itself (ADR-001 "Staging-First
// Deployment with Time-Boxed Claim Flow") — loss aversion only works if the
// timer is visible wherever the Site Owner or anyone they've shared the link
// with actually encounters the site, not just in the chat.
//
// v66: "Get help" button + optional early-contact discount line. Anyone can
// open a preview, so the form only goes through for the site owner: they
// type their account email, the platform mails a 6-digit code to it (only
// if it IS the owner's — the reply never says), and the request is sent
// once that code is entered. Discount copy and deadline come from the
// platform (/api/staging-help/status), so they change without a template bump.
//
// v74: "Keep this site" button. Same ownership rule as Get help: the visitor
// types the owner's email and the platform emails that address a link to
// choose a plan and pay (the reply never says whether it matched). The link
// itself is never shown here, since anyone can open a preview.
function formatRemaining(ms: number): string {
  if (ms <= 0) return "less than a minute";
  const days = Math.floor(ms / (24 * 60 * 60 * 1000));
  const hours = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));
  if (days >= 1) return `${days}d ${hours}h`;
  if (hours >= 1) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatDeadline(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

type Discount = { text: string; deadline: string };
type Step = "form" | "code" | "done";

async function post(action: string, body: Record<string, string>): Promise<{ ok: boolean; message?: string }> {
  try {
    const res = await fetch(`/api/staging-help/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
    return { ok: res.ok && json.ok === true, message: json.message };
  } catch {
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

export function StagingBanner({ expiresAt }: { expiresAt: string }) {
  const target = new Date(expiresAt).getTime();
  const [remaining, setRemaining] = useState(() => target - Date.now());
  const [discount, setDiscount] = useState<Discount | null>(null);
  const [open, setOpen] = useState(false);
  const [keepOpen, setKeepOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setRemaining(target - Date.now()), 30_000);
    return () => clearInterval(id);
  }, [target]);

  useEffect(() => {
    fetch("/api/staging-help/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { discount?: Discount | null } | null) => {
        if (j?.discount && new Date(j.discount.deadline).getTime() > Date.now()) setDiscount(j.discount);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <div className="staging-banner" role="status">
        <span>This is a free preview — it will be removed in {formatRemaining(remaining)}.</span>{" "}
        <button type="button" className="staging-banner-btn staging-banner-btn-primary" onClick={() => setKeepOpen(true)}>
          Keep this site
        </button>{" "}
        {discount ? (
          <span className="staging-banner-offer">
            Contact us by {formatDeadline(discount.deadline)} to get {discount.text}.
          </span>
        ) : (
          <span>Need a hand?</span>
        )}{" "}
        <button type="button" className="staging-banner-btn" onClick={() => setOpen(true)}>
          Get help
        </button>
      </div>
      {open ? <HelpDialog discount={discount} onClose={() => setOpen(false)} /> : null}
      {keepOpen ? <KeepDialog onClose={() => setKeepOpen(false)} /> : null}
    </>
  );
}

function KeepDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstField.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function send(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await post("plan-link", { email });
    setBusy(false);
    if (!r.ok) {
      setError(r.message ?? "Something went wrong. Please try again.");
      return;
    }
    setSent(r.message ?? "Check your inbox for a link to choose a plan.");
  }

  return (
    <div className="staging-help-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="staging-help-dialog" role="dialog" aria-modal="true" aria-labelledby="staging-keep-title">
        <button type="button" className="staging-help-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        <h2 id="staging-keep-title">Keep this site online</h2>
        {sent ? (
          <>
            <p className="staging-help-lead">{sent}</p>
            <button type="button" className="staging-help-submit" onClick={onClose}>
              Close
            </button>
          </>
        ) : (
          <form onSubmit={send}>
            <p className="staging-help-lead">
              Choose monthly or yearly and pay securely on Stripe. The site becomes permanent as soon as the payment goes through.
            </p>
            <label>
              Your account email
              <input
                ref={firstField}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <p className="staging-help-hint">The email you used to create this site. We&rsquo;ll send the secure link there.</p>
            {error ? <p className="staging-help-error" role="alert">{error}</p> : null}
            <button type="submit" className="staging-help-submit" disabled={busy}>
              {busy ? "Sending…" : "Email me the link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function HelpDialog({ discount, onClose }: { discount: Discount | null; onClose: () => void }) {
  const [step, setStep] = useState<Step>("form");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstField.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  async function sendCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await post("request-code", { email, message });
    setBusy(false);
    if (!r.ok) {
      setError(r.message ?? "Something went wrong. Please try again.");
      return;
    }
    setInfo(r.message ?? null);
    setCode("");
    setStep("code");
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await post("verify-code", { email, code });
    setBusy(false);
    if (!r.ok) {
      setError(r.message ?? "Something went wrong. Please try again.");
      return;
    }
    setInfo(r.message ?? null);
    setStep("done");
  }

  return (
    <div className="staging-help-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="staging-help-dialog" role="dialog" aria-modal="true" aria-labelledby="staging-help-title">
        <button type="button" className="staging-help-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
        <h2 id="staging-help-title">Get help with your site</h2>

        {step === "form" ? (
          <form onSubmit={sendCode}>
            <p className="staging-help-lead">
              We&rsquo;ll help you finish and keep this site.
              {discount ? <> Ask by {formatDeadline(discount.deadline)} to get {discount.text}.</> : null}
            </p>
            <label>
              Your account email
              <input
                ref={firstField}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <p className="staging-help-hint">The email you used to create this site. We&rsquo;ll send a code there to confirm it&rsquo;s you.</p>
            <label>
              What do you need help with? <span className="staging-help-optional">(optional)</span>
              <textarea rows={4} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
            </label>
            {error ? <p className="staging-help-error" role="alert">{error}</p> : null}
            <button type="submit" className="staging-help-submit" disabled={busy}>
              {busy ? "Sending…" : "Send code"}
            </button>
          </form>
        ) : null}

        {step === "code" ? (
          <form onSubmit={verify}>
            <p className="staging-help-lead">{info ?? "Check your inbox for a 6-digit code."}</p>
            <label>
              6-digit code
              <input
                ref={firstField}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9 ]{6,7}"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
            {error ? <p className="staging-help-error" role="alert">{error}</p> : null}
            <button type="submit" className="staging-help-submit" disabled={busy}>
              {busy ? "Checking…" : "Send request"}
            </button>
            <button
              type="button"
              className="staging-help-back"
              onClick={() => {
                setError(null);
                setStep("form");
              }}
            >
              Use a different email
            </button>
          </form>
        ) : null}

        {step === "done" ? (
          <>
            <p className="staging-help-lead">{info ?? "Thanks — your request was sent."}</p>
            <button type="button" className="staging-help-submit" onClick={onClose}>
              Close
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

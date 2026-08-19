import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Copy, HeartHandshake, PartyPopper, ShieldAlert, Sparkles } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { LegalLinks } from "../components/LegalLinks";
import {
  DONATION_NETWORKS,
  getDonationNetwork,
  type DonationNetworkId,
} from "../lib/donations";

const steps = ["Read", "Choose network", "Send"] as const;

const burstDots = [
  { top: "8%", left: "12%", background: "#7dd3fc", delay: "0s" },
  { top: "14%", right: "16%", background: "#f9a8d4", delay: "0.2s" },
  { top: "22%", left: "78%", background: "#86efac", delay: "0.35s" },
  { top: "70%", left: "10%", background: "#fde68a", delay: "0.15s" },
  { top: "76%", right: "14%", background: "#c4b5fd", delay: "0.45s" },
  { top: "48%", left: "6%", background: "#67e8f9", delay: "0.55s" },
  { top: "52%", right: "8%", background: "#fda4af", delay: "0.1s" },
];

export function DonatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [networkId, setNetworkId] = useState<DonationNetworkId | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [thanksOpen, setThanksOpen] = useState(false);

  const network = getDonationNetwork(networkId);
  const backTo = user ? "/library" : "/";

  async function copyAddress() {
    if (!network) return;
    await navigator.clipboard.writeText(network.address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function exitStepThree() {
    setThanksOpen(true);
  }

  function finishThanks() {
    setThanksOpen(false);
    navigate(backTo);
  }

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col overflow-y-auto px-4 py-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        {step === 2 ? (
          <button
            className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm"
            type="button"
            onClick={exitStepThree}
          >
            <ArrowLeft className="h-4 w-4" />
            {user ? "Back to library" : "Back home"}
          </button>
        ) : (
          <Link className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm" to={backTo}>
            <ArrowLeft className="h-4 w-4" />
            {user ? "Back to library" : "Back home"}
          </Link>
        )}
        <span className="text-sm font-semibold tracking-tight">Ainiconva</span>
      </header>

      <div className="mb-6 flex items-center gap-2">
        {steps.map((label, index) => {
          const done = index < step;
          const active = index === step;
          return (
            <div key={label} className="flex min-w-0 flex-1 items-center gap-2">
              <div
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                  done ? "bg-emerald-400/25 text-emerald-100" : active ? "glass-strong" : "bg-white/10 text-white/50"
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : index + 1}
              </div>
              <span className={`hidden truncate text-xs sm:inline ${active ? "text-white" : "text-white/50"}`}>
                {label}
              </span>
              {index < steps.length - 1 ? <span className="h-px flex-1 bg-white/15" /> : null}
            </div>
          );
        })}
      </div>

      {step === 0 ? (
        <section className="glass space-y-4 rounded-[32px] p-6">
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">Step 1 of 3</p>
          <h1 className="flex items-start gap-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            <HeartHandshake className="mt-1 h-7 w-7 shrink-0 text-rose-200" />
            Fund our initiative to help you and a million others to gain freedom and control on
            their data. Als must serve only.
          </h1>
          <p className="rounded-2xl bg-amber-400/12 px-4 py-3 text-sm text-amber-50">
            Kindly follow the steps so we don&apos;t lose the fund to the wrong network.
          </p>
          <p className="text-sm text-white/70">
            Crypto donations are accepted on Solana, Polygon, and TRON only. The next screens make
            you pick the network first, then show the matching address and QR code.
          </p>
          <button
            className="glass-strong rounded-full px-5 py-3 text-sm font-medium"
            type="button"
            onClick={() => setStep(1)}
          >
            Continue to network selection
          </button>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="glass space-y-4 rounded-[32px] p-6">
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">Step 2 of 3</p>
          <h1 className="text-2xl font-semibold tracking-tight">Please select your preferred network.</h1>
          <p className="flex items-start gap-2 text-sm text-rose-100">
            <ShieldAlert className="mt-0.5 h-4 w-4" />
            Sending to the wrong network will result in lost funds.
          </p>
          <div className="grid gap-3">
            {DONATION_NETWORKS.map((item) => {
              const selected = networkId === item.id;
              return (
                <button
                  key={item.id}
                  className={`rounded-3xl border px-4 py-4 text-left transition ${
                    selected
                      ? "border-white/50 bg-white/16"
                      : "border-white/15 bg-white/6 hover:bg-white/10"
                  }`}
                  type="button"
                  onClick={() => {
                    setNetworkId(item.id);
                    setConfirmed(false);
                  }}
                >
                  <span className="block text-base font-medium">{item.name}</span>
                  <span className="mt-1 block text-sm text-white/65">Accepts: {item.accepts}</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="glass rounded-full px-4 py-2.5 text-sm" type="button" onClick={() => setStep(0)}>
              Back
            </button>
            <button
              className="glass-strong rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50"
              disabled={!networkId}
              type="button"
              onClick={() => setStep(2)}
            >
              Use {network?.shortName ?? "selected"} address
            </button>
          </div>
        </section>
      ) : null}

      {step === 2 && network ? (
        <section className="glass space-y-4 rounded-[32px] p-6">
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">Step 3 of 3 · {network.name}</p>
          <h1 className="text-2xl font-semibold tracking-tight">Send on {network.shortName} only</h1>
          <p className="text-sm text-white/70">
            Accepts: <strong className="text-white">{network.accepts}</strong>
          </p>
          <p className="rounded-2xl bg-rose-400/12 px-4 py-3 text-sm text-rose-50">{network.warning}</p>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/8 px-4 py-3 text-sm">
            <input
              className="mt-1"
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            <span>
              I confirm I will send {network.accepts} on the {network.shortName} network, not any
              other chain.
            </span>
          </label>

          {confirmed ? (
            <div className="space-y-4">
              <div className="mx-auto max-w-xs overflow-hidden rounded-3xl bg-black/30 p-2">
                <img alt={network.qrAlt} className="block w-full rounded-2xl" src={network.qrSrc} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-white/50">
                  {network.shortName} address
                </p>
                <p className="mt-2 break-all font-mono text-sm text-sky-100">{network.address}</p>
                <button
                  className="glass mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm"
                  type="button"
                  onClick={() => void copyAddress()}
                >
                  <Copy className="h-4 w-4" />
                  {copied ? "Address copied" : "Copy address"}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-white/55">
              Confirm the network above to reveal the matching QR code and address.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              className="glass rounded-full px-4 py-2.5 text-sm"
              type="button"
              onClick={() => {
                setConfirmed(false);
                setStep(1);
              }}
            >
              Choose a different network
            </button>
            <button
              className="glass-strong rounded-full px-5 py-2.5 text-sm font-medium"
              type="button"
              onClick={exitStepThree}
            >
              Done
            </button>
          </div>
        </section>
      ) : null}

      {thanksOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 px-4 backdrop-blur-md">
          <div className="donate-thanks-burst pointer-events-none absolute inset-0 overflow-hidden">
            {burstDots.map((dot, index) => (
              <span
                key={index}
                style={{
                  top: dot.top,
                  left: dot.left,
                  right: dot.right,
                  background: dot.background,
                  animationDelay: dot.delay,
                  boxShadow: `0 0 18px ${dot.background}`,
                }}
              />
            ))}
          </div>
          <div className="donate-thanks-card glass-strong relative w-full max-w-md rounded-[32px] p-7 text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-emerald-300/20 text-emerald-100">
              <PartyPopper className="h-8 w-8" />
            </div>
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-100/80">Congratulations</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Thank you</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              We appreciate you. Your support helps you and a million others gain freedom and
              control of their data. Als must serve only.
            </p>
            <p className="mt-3 inline-flex items-center gap-1 text-sm text-amber-100">
              <Sparkles className="h-4 w-4" />
              You just backed a freer AI future.
            </p>
            <button
              className="glass-strong mt-6 w-full rounded-full px-5 py-3 text-sm font-medium"
              type="button"
              onClick={finishThanks}
            >
              Continue
            </button>
          </div>
        </div>
      ) : null}

      <LegalLinks className="mt-8 justify-center pb-4" />
    </div>
  );
}

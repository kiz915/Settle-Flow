"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from "motion/react";
import {
  CheckCircle2,
  FileText,
  Lock,
  Mail,
  RotateCcw,
  Send,
  UserCheck,
} from "lucide-react";

type MarketMode = "us" | "india";

const SCENARIOS: Record<
  MarketMode,
  {
    invoiceId: string;
    client: string;
    apSender: string;
    amount: string;
    blockerTag: string;
    apMessage: string;
    humanTask: string;
    draftSubject: string;
    draftBody: string;
    docChips: string[];
  }
> = {
  us: {
    invoiceId: "INV-4082",
    client: "Meridian Freight Systems",
    apSender: "Claire Bennett (AP) • 2h ago",
    amount: "$8,450",
    blockerTag: "Blocker: W-9 & COI Needed",
    apMessage:
      "\"Hi Alex — our AP portal paused your vendor profile because your 2026 W-9 and COI aren't attached. Can you resend them?\"",
    humanTask: "Confirm W-9 & COI PDFs are current before clicking Approve.",
    draftSubject: "W-9 & COI for Invoice INV-4082 ($8,450)",
    draftBody:
      "Hi Claire — attached are our signed 2026 W-9 and Certificate of Insurance for your AP portal. Once uploaded, you can settle INV-4082 ($8,450) directly via ACH here.",
    docChips: ["w9-2026.pdf", "coi-2026.pdf", "ACH Link"],
  },
  india: {
    invoiceId: "INV-IN-209",
    client: "Kaveri Cloud Logistics Pvt Ltd",
    apSender: "Rohan Deshmukh (Finance) • 1h ago",
    amount: "₹3,40,000",
    blockerTag: "Blocker: Missing PO # & GSTIN",
    apMessage:
      "\"Please resend INV-IN-209 with PO #PO-7741 mentioned and your updated GST certificate before Friday's NEFT batch.\"",
    humanTask: "Ask your account manager to verify PO #PO-7741 with Kaveri's sponsor.",
    draftSubject: "Updated INV-IN-209 (PO #PO-7741) & GST Doc — ₹3,40,000",
    draftBody:
      "Hi Rohan — we've updated INV-IN-209 (₹3,40,000) to reference PO #PO-7741 and attached our GST certificate for Friday's NEFT cycle. Direct payment link included below.",
    docChips: ["gst-cert.pdf", "PO #PO-7741", "UPI / NEFT Link"],
  },
};

export function HeroDemo() {
  const [market, setMarket] = useState<MarketMode>("us");
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);
  const [approved, setApproved] = useState(false);

  // Subtle 3D tilt on desktop mockup
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 180, damping: 22 });
  const sy = useSpring(my, { stiffness: 180, damping: 22 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [2.5, -2.5]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-2.5, 2.5]);

  useEffect(() => {
    const t1 = setTimeout(() => setStage(2), 550);
    const t2 = setTimeout(() => setStage(3), 1150);
    const t3 = setTimeout(() => setStage(4), 1750);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [market]);

  function switchMarket(next: MarketMode) {
    setApproved(false);
    setStage(1);
    setMarket(next);
  }

  function handleReplay() {
    setApproved(false);
    setStage(1);
    setTimeout(() => setStage(2), 450);
    setTimeout(() => setStage(3), 950);
    setTimeout(() => setStage(4), 1450);
  }

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    mx.set(0);
    my.set(0);
  }

  const data = SCENARIOS[market];

  return (
    <motion.div
      style={{ rotateX, rotateY, transformPerspective: 1200 }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="rounded-3xl border bg-[var(--bg-elevated)] border-[var(--border-hairline)] overflow-hidden text-left"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
    >
      {/* Mockup Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-muted)]/60">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-medium text-[var(--text-muted)]">
            {data.invoiceId}
          </span>
          <span className="text-xs text-[var(--text-subtle)]">•</span>
          <span className="text-xs font-semibold text-[var(--text-ink)]">
            {data.client}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => switchMarket("us")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
              market === "us"
                ? "bg-[var(--text-ink)] text-[var(--bg-paper)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-ink)]"
            }`}
          >
            US ($ / W-9)
          </button>
          <button
            type="button"
            onClick={() => switchMarket("india")}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
              market === "india"
                ? "bg-[var(--text-ink)] text-[var(--bg-paper)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-ink)]"
            }`}
          >
            India (₹ / GST)
          </button>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        {/* Step 1: Inbound AP Reply */}
        <div className="p-4 rounded-2xl bg-[var(--bg-muted)]/55 border border-[var(--border-hairline)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Mail className="w-3.5 h-3.5" />
              {data.apSender}
            </span>
            <span className="font-mono tabular-money text-sm font-bold text-[var(--text-ink)]">
              {data.amount}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-ink)] leading-relaxed">
            {data.apMessage}
          </p>
        </div>

        {/* Step 2: Blocker Tag + Human Task */}
        <AnimatePresence>
          {stage >= 2 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-600/25">
                {data.blockerTag}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--accent-soft)] text-[var(--accent)]">
                <Lock className="w-3 h-3" />
                Ledger-locked: {data.amount}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Human Task Callout */}
        <AnimatePresence>
          {stage >= 2 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.08 }}
              className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-hairline)] text-xs text-[var(--text-muted)]"
            >
              <UserCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[var(--text-ink)]">Who to ask:</strong>{" "}
                {data.humanTask}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step 3: Draft Types Out */}
        <AnimatePresence>
          {stage >= 3 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="p-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-paper)] space-y-2.5"
            >
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Subject: {data.draftSubject}
              </p>
              <p className="text-xs sm:text-sm text-[var(--text-ink)] leading-relaxed">
                {data.draftBody}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {data.docChips.map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[11px] font-mono text-[var(--text-muted)]"
                  >
                    <FileText className="w-3 h-3 text-[var(--accent)]" />
                    {chip}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step 4: Human Approval Action */}
        <div className="flex items-center justify-between pt-1">
          {!approved ? (
            <button
              type="button"
              disabled={stage < 4}
              onClick={() => setApproved(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 disabled:opacity-45 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-ink)",
              }}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Approve &amp; send</span>
            </button>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Approved &amp; sent via your inbox</span>
            </motion.div>
          )}

          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-ink)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}

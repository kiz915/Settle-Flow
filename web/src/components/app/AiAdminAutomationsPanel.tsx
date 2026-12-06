"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bot, Play, Plus, Sparkles, Zap } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

interface RuleRow {
  id: string;
  name: string;
  trigger_provider: string;
  trigger_event: string;
  action_type: string;
  model_id: string;
  is_enabled: boolean;
  require_human_approval: boolean;
  created_at: string;
}

interface RunRow {
  id: string;
  rule_id: string | null;
  status: string;
  output_summary: string;
  ai_model: string | null;
  created_at: string;
}

const MODELS = [
  { id: "nvidia/nemotron-3.5-lightning-30b-a3b", label: "NVIDIA Nemotron 3.5 Lightning 30B" },
  { id: "mistralai/mistral-large-4-1t-a52b", label: "Mistral Large 4" },
  { id: "nvidia/nemotron-3-ultra-550b-a55b", label: "NVIDIA Nemotron 3 Ultra 550B" },
  { id: "nvidia/nemotron-3.5-super-vl-120b-a12b", label: "NVIDIA Nemotron 3.5 Super 120B" },
];

const PRESETS = [
  {
    label: "48h Escalation Playbook",
    mode: "brainstorm" as const,
    prompt:
      "Brainstorm a 3-step 48-hour escalation playbook for B2B invoices stuck on missing PO# or GST/W-9 documents without ever sounding aggressive.",
  },
  {
    label: "Simulate AP Missing PO Reply",
    mode: "simulate_reply" as const,
    prompt:
      "AP Reply: 'Hi, we cannot process INV-4103 because our procurement team never issued a PO number and we also need your updated W-9 before Friday.'",
  },
  {
    label: "Stripe + Zoho Sync Rule",
    mode: "automation_design" as const,
    prompt:
      "Design an automation connecting Zoho Books invoice creation, pre-send compliance check, Stripe payment link attachment, and human approval.",
  },
];

export function AiAdminAutomationsPanel({ orgId }: { orgId: string }) {
  const toast = useToast();
  const [rules, setRules] = useState<RuleRow[]>([]);
  const [runs, setRuns] = useState<RunRow[]>([]);

  // Rule builder form
  const [ruleName, setRuleName] = useState("");
  const [provider, setProvider] = useState("zoho_books");
  const [triggerEvent, setTriggerEvent] = useState("invoice.created");
  const [actionType, setActionType] = useState("pre_send_check");
  const [ruleModel, setRuleModel] = useState(MODELS[0].id);
  const [runningRuleId, setRunningRuleId] = useState<string | null>(null);

  // NVIDIA NIM Brainstorming Console
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [mode, setMode] = useState<"brainstorm" | "simulate_reply" | "automation_design">(
    "brainstorm"
  );
  const [prompt, setPrompt] = useState("");
  const [includeContext, setIncludeContext] = useState(true);
  const [streaming, setStreaming] = useState(false);
  const [streamOutput, setStreamOutput] = useState("");
  const [tokenCount, setTokenCount] = useState(0);

  const loadAutomations = useCallback(async () => {
    const res = await fetch(`/api/v1/organizations/${orgId}/automations`);
    if (!res.ok) return;
    const json = (await res.json()) as {
      data?: { rules: RuleRow[]; runs: RunRow[] };
    };
    setRules(json.data?.rules ?? []);
    setRuns(json.data?.runs ?? []);
  }, [orgId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/organizations/${orgId}/automations`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: { rules: RuleRow[]; runs: RunRow[] } } | null) => {
        if (!active || !json?.data) return;
        setRules(json.data.rules ?? []);
        setRuns(json.data.runs ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [orgId]);

  async function handleCreateRule(e: React.FormEvent) {
    e.preventDefault();
    if (!ruleName.trim()) return;
    const res = await fetch(`/api/v1/organizations/${orgId}/automations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: ruleName.trim(),
        trigger_provider: provider,
        trigger_event: triggerEvent.trim(),
        action_type: actionType,
        model_id: ruleModel,
        require_human_approval: true,
      }),
    });
    if (res.ok) {
      setRuleName("");
      toast.success("Automation rule created.");
      await loadAutomations();
    } else {
      const j = (await res.json()) as { error?: { message?: string } };
      toast.error(j.error?.message ?? "Failed to create rule.");
    }
  }

  async function handleToggleRule(rule: RuleRow) {
    await fetch(`/api/v1/organizations/${orgId}/automations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rule_id: rule.id, is_enabled: !rule.is_enabled }),
    });
    await loadAutomations();
  }

  async function handleTestRun(ruleId: string) {
    setRunningRuleId(ruleId);
    try {
      const res = await fetch(`/api/v1/organizations/${orgId}/automations`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rule_id: ruleId }),
      });
      if (res.ok) {
        toast.success("Automation test run completed.");
        await loadAutomations();
      } else {
        toast.error("Automation test run failed.");
      }
    } finally {
      setRunningRuleId(null);
    }
  }

  async function handleBrainstorm(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || streaming) return;

    setStreaming(true);
    setStreamOutput("");
    setTokenCount(0);

    try {
      const res = await fetch(`/api/v1/organizations/${orgId}/ai/brainstorm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: selectedModel,
          mode,
          prompt: prompt.trim(),
          include_org_context: includeContext,
        }),
      });

      if (!res.ok || !res.body) {
        const errJson = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        toast.error(errJson?.error?.message ?? "Failed to start NVIDIA NIM stream.");
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          try {
            const evt = JSON.parse(line.slice(5).trim()) as {
              token?: string;
              error?: string;
              done?: boolean;
            };
            if (evt.error) {
              toast.error(evt.error);
              setStreamOutput((prev) => prev + `\n[Error] ${evt.error}`);
            }
            if (evt.token) {
              setStreamOutput((prev) => prev + evt.token);
              setTokenCount((c) => c + 1);
            }
          } catch {
            // ignore partial lines
          }
        }
      }
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Partner Automations */}
      <div className="lg:col-span-5 space-y-5">
        <form
          onSubmit={handleCreateRule}
          className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-600" />
              Partner Automations
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#c5f542] text-zinc-950 font-mono text-[10px] font-bold">
              Human-Gated
            </span>
          </div>

          <input
            required
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
            placeholder="Rule name (e.g., Zoho Invoice Pre-Send Check)"
            className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-zinc-200"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200"
            >
              <option value="zoho_books">Zoho Books</option>
              <option value="quickbooks">QuickBooks</option>
              <option value="gmail">Gmail</option>
              <option value="outlook">Outlook</option>
              <option value="stripe">Stripe</option>
              <option value="manual">Manual Trigger</option>
            </select>
            <input
              required
              value={triggerEvent}
              onChange={(e) => setTriggerEvent(e.target.value)}
              placeholder="Event (e.g. reply.received)"
              className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200 font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200"
            >
              <option value="pre_send_check">Pre-Send PO/Tax Check</option>
              <option value="classify_and_draft">Classify AP Reply &amp; Draft</option>
              <option value="attach_payment_link">Attach Stripe Payment Link</option>
              <option value="reconcile_payment">Reconcile Stripe Payment</option>
            </select>
            <select
              value={ruleModel}
              onChange={(e) => setRuleModel(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-zinc-200"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-950 text-white font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Automation Rule
          </button>
        </form>

        <div className="rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3 text-xs">
          <h4 className="text-sm font-bold text-zinc-950">Active Rules &amp; Test Runs</h4>
          {rules.length === 0 ? (
            <p className="text-zinc-400">No automation rules yet. Create one above.</p>
          ) : (
            <div className="space-y-2">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded-2xl bg-slate-50 border border-zinc-200/70 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-zinc-950">{r.name}</p>
                      <p className="text-[11px] font-mono text-zinc-500">
                        {r.trigger_provider} • {r.trigger_event} → {r.action_type}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleRule(r)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer ${
                          r.is_enabled
                            ? "bg-[#c5f542] text-zinc-950"
                            : "bg-zinc-200 text-zinc-600"
                        }`}
                      >
                        {r.is_enabled ? "On" : "Off"}
                      </button>
                      <button
                        type="button"
                        disabled={runningRuleId === r.id}
                        onClick={() => void handleTestRun(r.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-950 text-white text-[10px] font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <Play className="w-2.5 h-2.5" />
                        {runningRuleId === r.id ? "Running..." : "Test"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {runs.length > 0 && (
            <div className="pt-3 border-t border-zinc-100 space-y-2">
              <p className="text-[11px] font-mono uppercase text-zinc-400">
                Recent Run Outputs
              </p>
              {runs.slice(0, 3).map((run) => (
                <div
                  key={run.id}
                  className="p-3 rounded-xl bg-white border border-zinc-200/70 space-y-1"
                >
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-violet-700 font-semibold">{run.status}</span>
                    <span className="text-zinc-400">{run.ai_model}</span>
                  </div>
                  <p className="text-zinc-700 whitespace-pre-wrap">{run.output_summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: NVIDIA NIM Real-Time Brainstorming Console */}
      <div className="lg:col-span-7 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] flex flex-col justify-between gap-4 text-xs">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
                <Bot className="w-4 h-4 text-emerald-600" />
                NVIDIA NIM Real-Time Brainstorming Lab
              </h3>
              <p className="text-[11px] text-zinc-500">
                Stream live test outputs using your org&apos;s AR context (read-only sandbox).
              </p>
            </div>
            <select
              aria-label="NVIDIA NIM model"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="px-3 py-1.5 rounded-full bg-slate-50 border border-zinc-200 font-semibold text-zinc-900"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "brainstorm", label: "Brainstorm" },
                { id: "simulate_reply", label: "Simulate AP Reply" },
                { id: "automation_design", label: "Automation Design" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3 py-1.5 rounded-full font-semibold cursor-pointer ${
                  mode === m.id
                    ? "bg-zinc-950 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setMode(p.mode);
                  setPrompt(p.prompt);
                }}
                className="px-3 py-1 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200/70 text-[11px] font-medium cursor-pointer"
              >
                + {p.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleBrainstorm} className="space-y-3">
            <textarea
              required
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask NVIDIA NIM to brainstorm an AR workflow, simulate an AP reply, or test a partner automation..."
              className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-zinc-200 text-zinc-950 focus:outline-none focus:border-zinc-950"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-zinc-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeContext}
                  onChange={(e) => setIncludeContext(e.target.checked)}
                />
                Include live org invoice &amp; blocker counts
              </label>

              <button
                type="submit"
                disabled={streaming || !prompt.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#c5f542]" />
                {streaming ? "Streaming live..." : "Generate Live Output"}
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-zinc-200/80 p-4 min-h-[220px] space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
            <span>MODEL: {selectedModel}</span>
            <span>{streaming ? "STREAMING" : `${tokenCount} CHUNKS`}</span>
          </div>
          <div className="text-xs text-zinc-800 whitespace-pre-wrap leading-relaxed">
            {streamOutput ||
              "Live NVIDIA NIM streaming output will appear here in real time."}
          </div>
        </div>
      </div>
    </div>
  );
}

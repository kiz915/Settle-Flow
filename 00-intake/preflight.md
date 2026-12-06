# Pre-Flight Check — B2B AR & Invoice-Chaser Copilot
Date: 2026-12-04

## 1. Dominant Solution Check
- **Existing players:** Paidnice, Bill360, BILL, Centime, Upflow.
- **Assessment:** Crowded at the "scheduled reminder email + payment portal" layer, **open** at the "conversational AI clerk that resolves actual AP inbox blockers" layer (e.g., chasing missing PO numbers, resending W-9s/COIs, routing to the right AP contact, and negotiating payment dates) for B2B agencies, IT MSPs, and staffing firms.

## 2. Precedent Failure Check
- **Adjacent failures:** ScaleFactor, Bench, Botkeeper (high VC burn + manual ops disguised as AI); Solid/Parker (BaaS/credit risk).
- **Guardrails for us:**
  1. Never hold funds, issue credit, or factor invoices (zero balance-sheet or BaaS dependency).
  2. Link directly to the customer's existing Stripe/QuickBooks/ACH payment URL.
  3. Keep infrastructure $0 until paying pilots cover API/hosting costs.

## 3. Regulatory / Legal Check
- **FDCPA:** Applies strictly to *consumer* debt, NOT B2B commercial invoices.
- **Guardrail:** Strictly B2B commercial invoices only (no personal-guarantee consumer collection), operating as an automated AR communication assistant on behalf of the vendor.

## Verdict
✅ **GO** — Proceed to Offer Design, Cold Outreach Script, and MVP PRD.

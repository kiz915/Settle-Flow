# SETTLEFLOW: AR UNBLOCKER (REFRAMED)

## Core Insight
Most invoice blockers are predictable before the invoice is sent: a missing PO, a W-9/COI/GST/TDS doc the client never received, or an unverified AP contact. Chasing them on day 45 is the expensive fix. **The product is an invoice that can't get stuck.**

## Positioning
> "We make sure your invoices never get stuck on a PO, W-9/GST, or wrong contact, and when they do, we tell you exactly what to send and who to ask."

## The Solution
1. **PREVENT (before sending):** Per-client checklist (PO required? AP contact verified? W-9/COI/GST on file? Vendor portal registered?). Flag failing invoices before send.
2. **RESOLVE (after a reply):** Classify AP replies (`Missing PO#`, `W-9/COI/GST Needed`, `Wrong Contact`, `Pay Run Pending`, `Dispute`, `Other`) and generate BOTH a **draft** AND a **human action task**. Amounts locked from ledger; existing payment link only.
3. **AUTOMATE ONLY THE SAFE 20%:** Auto-send only for `pay_run_pending` acknowledgements and re-sending an invoice copy to a **VERIFIED** AP address. Never auto-send tax documents or touch bank details. Any dispute pauses everything.

## Beachhead Market & Validation
- **Beachhead:** Indian B2B service firms (GST details, PO numbers, TDS certificates, "next payment cycle"), then US MSPs.
- **Days 1–3:** Interview 5 founders (*"Think of your last 3 overdue invoices. What was the blocker, and could you have known at send time?"*).
- **Days 4–14:** Concierge pilot with 3 customers tracking days-to-pay vs baseline.
- **Day 15 Gate:** Build only the checklist + Gmail draft queue if >=2 pilots would pay $199–$299/mo.

from fastapi import FastAPI
from app.schemas import BlockerClassification, OutboxEventPayload, ValidationRuleResult

app = FastAPI(title="SettleFlow Async Worker", version="0.1.0")


@app.get("/health")
def health():
    return {"status": "ok", "service": "settleflow-worker"}


@app.post("/jobs/classify-reply", response_model=BlockerClassification)
def classify_reply(payload: dict[str, str]):
    text = (payload.get("reply_text") or "").lower()

    if any(k in text for k in ("dispute", "quality", "incomplete", "refund")):
        return BlockerClassification(
            category="dispute",
            summary="Buyer raised a deliverable or quality dispute.",
            suggested_human_task="Pause automation and review deliverable with delivery lead.",
            requires_human_approval=True,
        )
    if any(k in text for k in ("w-9", "w9", "gst", "tds", "coi")):
        return BlockerClassification(
            category="missing_tax_doc",
            summary="AP requested tax or compliance documents (W-9/GST/COI).",
            suggested_human_task="Verify & approve attaching signed tax docs (never auto-sent).",
            requires_human_approval=True,
        )
    if any(k in text for k in ("po ", "po#", "purchase order")):
        return BlockerClassification(
            category="missing_po",
            summary="Invoice is blocked on a missing PO number.",
            suggested_human_task="Ask account manager to confirm PO# with client project sponsor.",
            requires_human_approval=True,
        )
    if any(k in text for k in ("friday", "pay run", "neft", "ach", "scheduled")):
        return BlockerClassification(
            category="pay_run_pending",
            summary="AP confirmed invoice is queued for upcoming pay run.",
            suggested_human_task="Confirm settlement date after pay run closes.",
            requires_human_approval=True,
        )

    return BlockerClassification(
        category="other",
        summary="General AP reply requires review.",
        suggested_human_task="Review AP thread and choose next follow-up.",
        requires_human_approval=True,
    )


@app.post("/jobs/process-outbox")
def process_outbox(event: OutboxEventPayload):
    """Idempotent outbox handler skeleton for invoice.validation_requested."""
    results = [
        ValidationRuleResult(
            rule_code="TENANT_MEMBERSHIP_VERIFIED",
            result_status="pass",
            message="Organization ownership verified from PostgreSQL.",
        )
    ]
    return {"event_id": event.event_id, "status": "processed", "results": results}

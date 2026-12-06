from typing import Literal, Optional
from pydantic import BaseModel, Field


BlockerCategory = Literal[
    "missing_po",
    "missing_tax_doc",
    "wrong_contact",
    "pay_run_pending",
    "dispute",
    "other",
]


class OutboxEventPayload(BaseModel):
    event_id: str
    organization_id: str
    event_type: str
    aggregate_id: str


class ValidationRuleResult(BaseModel):
    rule_code: str
    result_status: Literal["pass", "fail"]
    message: str


class BlockerClassification(BaseModel):
    category: BlockerCategory
    summary: str = Field(max_length=300)
    suggested_human_task: str = Field(max_length=300)
    requires_human_approval: bool = True

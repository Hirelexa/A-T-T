from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ...db_config import get_db
from ... import schemas
from ...crud import (
    ContactCRUD, PipelineStageCRUD, OpportunityCRUD,
    NoteCRUD, CRMTaskCRUD, ActivityLogCRUD,
)
from ...services import CRMService
from ...middleware.auth import get_current_user
from ...models import User

router = APIRouter()


# ─── Contacts ────────────────────────────────────────────
@router.post("/contacts", response_model=schemas.ContactResponse, status_code=201)
def create_contact(
    data: schemas.ContactCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return CRMService.create_contact(db, data)


@router.get("/contacts", response_model=List[schemas.ContactResponse])
def list_contacts(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    contacts = ContactCRUD.get_all(db, skip=skip, limit=limit)
    result = []
    for c in contacts:
        stats = ContactCRUD._booking_stats(db, c)
        row = schemas.ContactResponse.model_validate(c)
        row.trips_count = stats["trips_count"]
        row.total_booked = stats["total_booked"]
        row.last_booked_at = stats["last_booked_at"]
        result.append(row)
    return result


@router.get("/contacts/{contact_id}", response_model=schemas.ContactResponse)
def get_contact(
    contact_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    contact = ContactCRUD.get_by_id(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    stats = ContactCRUD._booking_stats(db, contact)
    row = schemas.ContactResponse.model_validate(contact)
    row.trips_count = stats["trips_count"]
    row.total_booked = stats["total_booked"]
    row.last_booked_at = stats["last_booked_at"]
    return row


@router.put("/contacts/{contact_id}", response_model=schemas.ContactResponse)
def update_contact(
    contact_id: str,
    data: schemas.ContactUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    contact = ContactCRUD.get_by_id(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    return ContactCRUD.update(db, contact, data.model_dump(exclude_none=True))


@router.delete("/contacts/{contact_id}", status_code=204)
def delete_contact(
    contact_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    contact = ContactCRUD.get_by_id(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    ContactCRUD.delete(db, contact)


# ─── Lead Convert ────────────────────────────────────────
@router.post("/contacts/{contact_id}/convert", response_model=schemas.ContactResponse)
def convert_lead(
    contact_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return CRMService.convert_lead(db, contact_id)


# ─── Notes ───────────────────────────────────────────────
@router.post("/contacts/{contact_id}/notes", response_model=schemas.NoteResponse, status_code=201)
def add_note(
    contact_id: str,
    data: schemas.NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return CRMService.add_note(db, contact_id, data.body, current_user.id)


@router.get("/contacts/{contact_id}/notes", response_model=List[schemas.NoteResponse])
def list_notes(
    contact_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return NoteCRUD.get_by_contact(db, contact_id)


# ─── CRM Tasks ───────────────────────────────────────────
@router.post("/contacts/{contact_id}/tasks", response_model=schemas.CRMTaskResponse, status_code=201)
def add_task(
    contact_id: str,
    data: schemas.CRMTaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return CRMService.add_task(db, contact_id, data)


@router.get("/contacts/{contact_id}/tasks", response_model=List[schemas.CRMTaskResponse])
def list_tasks(
    contact_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return CRMTaskCRUD.get_by_contact(db, contact_id)


# ─── Timeline ────────────────────────────────────────────
@router.get("/contacts/{contact_id}/timeline", response_model=List[schemas.ActivityLogResponse])
def get_timeline(
    contact_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return ActivityLogCRUD.get_by_contact(db, contact_id)


# ─── Pipeline Stages ─────────────────────────────────────
@router.post("/pipeline-stages", response_model=schemas.PipelineStageResponse, status_code=201)
def create_stage(
    data: schemas.PipelineStageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return PipelineStageCRUD.create(db, data)


@router.get("/pipeline-stages", response_model=List[schemas.PipelineStageResponse])
def list_stages(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return PipelineStageCRUD.get_all(db)


# ─── Opportunities ───────────────────────────────────────
def _enrich_opp(opp) -> schemas.OpportunityResponse:
    row = schemas.OpportunityResponse.model_validate(opp)
    row.email = opp.contact.email if opp.contact else None
    return row


@router.post("/opportunities", response_model=schemas.OpportunityResponse, status_code=201)
def create_opportunity(
    data: schemas.OpportunityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    opp = OpportunityCRUD.create(db, data)
    return _enrich_opp(opp)


@router.get("/opportunities", response_model=List[schemas.OpportunityResponse])
def list_opportunities(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    opps = OpportunityCRUD.get_all(db, skip=skip, limit=limit)
    return [_enrich_opp(o) for o in opps]


@router.put("/opportunities/{opp_id}", response_model=schemas.OpportunityResponse)
def update_opportunity(
    opp_id: str,
    data: schemas.OpportunityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    opp = OpportunityCRUD.get_by_id(db, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    opp = OpportunityCRUD.update(db, opp, data.model_dump(exclude_none=True))
    return _enrich_opp(opp)


@router.delete("/opportunities/{opp_id}", status_code=204)
def delete_opportunity(
    opp_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    opp = OpportunityCRUD.get_by_id(db, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    OpportunityCRUD.delete(db, opp)

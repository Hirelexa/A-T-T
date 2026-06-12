from sqlalchemy.orm import Session
from . import models, schemas
import uuid

# --- Contacts ---
def get_contacts(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Contact).offset(skip).limit(limit).all()

def create_contact(db: Session, contact: schemas.ContactCreate):
    db_contact = models.Contact(**contact.model_dump())
    db.add(db_contact)
    db.commit()
    db.refresh(db_contact)
    return db_contact

# --- Pipeline Stages ---
def get_pipeline_stages(db: Session):
    return db.query(models.PipelineStage).order_by(models.PipelineStage.order_index).all()

def create_pipeline_stage(db: Session, stage: schemas.PipelineStageCreate):
    db_stage = models.PipelineStage(**stage.model_dump())
    db.add(db_stage)
    db.commit()
    db.refresh(db_stage)
    return db_stage

# --- Opportunities ---
def get_opportunities(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Opportunity).offset(skip).limit(limit).all()

def create_opportunity(db: Session, opp: schemas.OpportunityCreate):
    db_opp = models.Opportunity(**opp.model_dump())
    db.add(db_opp)
    db.commit()
    db.refresh(db_opp)
    return db_opp

def update_opportunity_stage(db: Session, opp_id: str, stage_id: str):
    db_opp = db.query(models.Opportunity).filter(models.Opportunity.id == opp_id).first()
    if db_opp:
        db_opp.stage_id = stage_id
        db.commit()
        db.refresh(db_opp)
    return db_opp

# --- Trips ---
def get_trips(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Trip).offset(skip).limit(limit).all()

def create_trip(db: Session, trip: schemas.TripCreate):
    db_trip = models.Trip(**trip.model_dump())
    db.add(db_trip)
    db.commit()
    db.refresh(db_trip)
    return db_trip

def add_package_to_trip(db: Session, trip_id: str, package: schemas.TripPackageCreate):
    db_package = models.TripPackage(**package.model_dump(), trip_id=trip_id)
    db.add(db_package)
    db.commit()
    db.refresh(db_package)
    return db_package

def add_task_to_trip(db: Session, trip_id: str, task: schemas.ParticipantTaskCreate):
    db_task = models.ParticipantTask(**task.model_dump(), trip_id=trip_id)
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

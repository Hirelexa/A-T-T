from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime
from .models import ContactStatus, TripStatus, PackageType

# --- Contact Schemas ---
class ContactBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    status: Optional[ContactStatus] = ContactStatus.LEAD
    source: Optional[str] = None

class ContactCreate(ContactBase):
    pass

class ContactResponse(ContactBase):
    id: str
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True

# --- Pipeline Stage Schemas ---
class PipelineStageBase(BaseModel):
    name: str
    description: Optional[str] = None
    color_code: Optional[str] = None
    order_index: Optional[int] = 0

class PipelineStageCreate(PipelineStageBase):
    pass

class PipelineStageResponse(PipelineStageBase):
    id: str

    class Config:
        from_attributes = True

# --- Opportunity Schemas ---
class OpportunityBase(BaseModel):
    title: str
    contact_id: str
    stage_id: str
    source: Optional[str] = None
    value: Optional[float] = None

class OpportunityCreate(OpportunityBase):
    pass

class OpportunityResponse(OpportunityBase):
    id: str
    last_activity_at: datetime
    created_at: datetime
    updated_at: Optional[datetime]
    
    # We can include nested models if needed
    contact: Optional[ContactResponse] = None
    stage: Optional[PipelineStageResponse] = None

    class Config:
        from_attributes = True

# --- Trip Package & Tasks Schemas ---
class TripPackageBase(BaseModel):
    name: str
    price: float
    type: Optional[PackageType] = PackageType.SHARED
    min_pax: Optional[int] = None
    max_pax: Optional[int] = None
    description: Optional[str] = None

class TripPackageCreate(TripPackageBase):
    pass

class TripPackageResponse(TripPackageBase):
    id: str
    trip_id: str

    class Config:
        from_attributes = True

class ParticipantTaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    is_mandatory: Optional[bool] = False

class ParticipantTaskCreate(ParticipantTaskBase):
    pass

class ParticipantTaskResponse(ParticipantTaskBase):
    id: str
    trip_id: str

    class Config:
        from_attributes = True

# --- Trip Schemas ---
class TripBase(BaseModel):
    title: str
    destination: str
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[TripStatus] = TripStatus.DRAFT

class TripCreate(TripBase):
    pass

class TripResponse(TripBase):
    id: str
    created_at: datetime
    updated_at: Optional[datetime]
    packages: List[TripPackageResponse] = []
    tasks: List[ParticipantTaskResponse] = []

    class Config:
        from_attributes = True

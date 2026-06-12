from sqlalchemy import Column, String, Integer, Float, Boolean, ForeignKey, DateTime, Text, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
import enum

from .db_config import Base

# Utility for generating string UUIDs
def generate_uuid():
    return str(uuid.uuid4())

# ENUMS
class ContactStatus(str, enum.Enum):
    LEAD = "Lead"
    CUSTOMER = "Customer"

class TripStatus(str, enum.Enum):
    DRAFT = "Draft"
    PUBLISHED = "Published"
    ARCHIVED = "Archived"

class PackageType(str, enum.Enum):
    SHARED = "Shared"
    PRIVATE = "Private"

# MODELS
class Contact(Base):
    __tablename__ = "contacts"

    id = Column(String, primary_key=True, default=generate_uuid)
    first_name = Column(String, index=True)
    last_name = Column(String, index=True)
    email = Column(String, unique=True, index=True)
    phone = Column(String, nullable=True)
    status = Column(Enum(ContactStatus), default=ContactStatus.LEAD)
    source = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    opportunities = relationship("Opportunity", back_populates="contact")


class PipelineStage(Base):
    __tablename__ = "pipeline_stages"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, unique=True)
    description = Column(Text, nullable=True)
    color_code = Column(String, nullable=True)
    order_index = Column(Integer, default=0)

    opportunities = relationship("Opportunity", back_populates="stage")


class Opportunity(Base):
    __tablename__ = "opportunities"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String)
    contact_id = Column(String, ForeignKey("contacts.id"))
    stage_id = Column(String, ForeignKey("pipeline_stages.id"))
    source = Column(String, nullable=True)
    value = Column(Float, nullable=True)
    
    last_activity_at = Column(DateTime(timezone=True), server_default=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    contact = relationship("Contact", back_populates="opportunities")
    stage = relationship("PipelineStage", back_populates="opportunities")


class Trip(Base):
    __tablename__ = "trips"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String)
    destination = Column(String)
    start_date = Column(DateTime(timezone=True), nullable=True)
    end_date = Column(DateTime(timezone=True), nullable=True)
    status = Column(Enum(TripStatus), default=TripStatus.DRAFT)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    packages = relationship("TripPackage", back_populates="trip", cascade="all, delete")
    tasks = relationship("ParticipantTask", back_populates="trip", cascade="all, delete")


class TripPackage(Base):
    __tablename__ = "trip_packages"

    id = Column(String, primary_key=True, default=generate_uuid)
    trip_id = Column(String, ForeignKey("trips.id"))
    name = Column(String)
    price = Column(Float)
    type = Column(Enum(PackageType), default=PackageType.SHARED)
    min_pax = Column(Integer, nullable=True)
    max_pax = Column(Integer, nullable=True)
    description = Column(Text, nullable=True)

    trip = relationship("Trip", back_populates="packages")


class ParticipantTask(Base):
    __tablename__ = "participant_tasks"

    id = Column(String, primary_key=True, default=generate_uuid)
    trip_id = Column(String, ForeignKey("trips.id"))
    title = Column(String)
    description = Column(Text, nullable=True)
    is_mandatory = Column(Boolean, default=False)

    trip = relationship("Trip", back_populates="tasks")

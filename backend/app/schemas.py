from pydantic import BaseModel, EmailStr
from typing import List, Optional
from datetime import datetime
from .models import ContactStatus, TripStatus, PackageType, UserRole, BookingStatus, ItineraryDocStatus


# ════════════════════════════════════════
#  IDENTITY
# ════════════════════════════════════════
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    role: Optional[UserRole] = UserRole.CUSTOMER

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: Optional[str] = None
    role: UserRole
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# ════════════════════════════════════════
#  CRM
# ════════════════════════════════════════
class ContactBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    status: Optional[ContactStatus] = ContactStatus.LEAD
    source: Optional[str] = None

class ContactCreate(ContactBase):
    pass

class ContactUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    status: Optional[ContactStatus] = None
    source: Optional[str] = None

class ContactResponse(ContactBase):
    id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    trips_count: int = 0
    total_booked: float = 0.0
    last_booked_at: Optional[datetime] = None

    class Config:
        from_attributes = True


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


class OpportunityBase(BaseModel):
    title: str
    contact_id: str
    stage_id: str
    source: Optional[str] = None
    value: Optional[float] = None

class OpportunityCreate(OpportunityBase):
    pass

class OpportunityUpdate(BaseModel):
    title: Optional[str] = None
    stage_id: Optional[str] = None
    source: Optional[str] = None
    value: Optional[float] = None

class TripBriefResponse(BaseModel):
    id: str
    title: str
    destination: str
    cover_image: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[str] = None

    class Config:
        from_attributes = True


class OpportunityResponse(OpportunityBase):
    id: str
    last_activity_at: datetime
    created_at: datetime
    updated_at: Optional[datetime] = None
    contact: Optional[ContactResponse] = None
    stage: Optional[PipelineStageResponse] = None
    email: Optional[str] = None
    trips: List[TripBriefResponse] = []

    class Config:
        from_attributes = True


class NoteCreate(BaseModel):
    body: str

class NoteResponse(BaseModel):
    id: str
    contact_id: str
    body: str
    created_by: str
    created_at: datetime

    class Config:
        from_attributes = True


class CRMTaskCreate(BaseModel):
    title: str
    due_date: Optional[datetime] = None
    assigned_to: Optional[str] = None

class CRMTaskResponse(BaseModel):
    id: str
    contact_id: str
    title: str
    due_date: Optional[datetime] = None
    completed: bool
    assigned_to: Optional[str] = None

    class Config:
        from_attributes = True


class ActivityLogResponse(BaseModel):
    id: str
    contact_id: str
    type: str
    description: str
    created_at: datetime

    class Config:
        from_attributes = True


# ════════════════════════════════════════
#  CATALOGUE
# ════════════════════════════════════════
class DestinationCreate(BaseModel):
    name: str
    country: str
    region: Optional[str] = None
    description: Optional[str] = None
    cover_image: Optional[str] = None

class DestinationResponse(DestinationCreate):
    id: str

    class Config:
        from_attributes = True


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


class TripBase(BaseModel):
    title: str
    destination: str
    destination_id: Optional[str] = None
    description: Optional[str] = None
    duration_days: Optional[int] = None
    min_pax: Optional[int] = None
    max_pax: Optional[int] = None
    cover_image: Optional[str] = None
    includes: Optional[str] = None
    excludes: Optional[str] = None
    category: Optional[str] = None
    slug: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[TripStatus] = TripStatus.DRAFT
    trip_metadata: Optional[str] = None

class TripCreate(TripBase):
    pass

class TripUpdate(BaseModel):
    title: Optional[str] = None
    destination: Optional[str] = None
    destination_id: Optional[str] = None
    description: Optional[str] = None
    duration_days: Optional[int] = None
    min_pax: Optional[int] = None
    max_pax: Optional[int] = None
    cover_image: Optional[str] = None
    includes: Optional[str] = None
    excludes: Optional[str] = None
    category: Optional[str] = None
    slug: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[TripStatus] = None
    trip_metadata: Optional[str] = None

class TripResponse(TripBase):
    id: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    packages: List[TripPackageResponse] = []
    tasks: List[ParticipantTaskResponse] = []

    class Config:
        from_attributes = True


class TourCreate(BaseModel):
    trip_id: str
    departure_date: datetime
    return_date: datetime
    available_slots: int
    status: Optional[str] = "scheduled"
    guide_id: Optional[str] = None

class TourUpdate(BaseModel):
    departure_date: Optional[datetime] = None
    return_date: Optional[datetime] = None
    available_slots: Optional[int] = None
    status: Optional[str] = None
    guide_id: Optional[str] = None

class TourResponse(BaseModel):
    id: str
    trip_id: str
    departure_date: datetime
    return_date: datetime
    status: str
    available_slots: int
    booked_slots: int
    guide_id: Optional[str] = None

    class Config:
        from_attributes = True


class LibraryBlockCreate(BaseModel):
    name: str
    block_type: str = "custom"
    content: Optional[str] = None

class LibraryBlockUpdate(BaseModel):
    name: Optional[str] = None
    block_type: Optional[str] = None
    content: Optional[str] = None

class LibraryBlockResponse(BaseModel):
    id: str
    name: str
    block_type: str
    content: Optional[str] = None
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    owner_initial: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ItineraryDocCreate(BaseModel):
    name: str = "Untitled Itinerary"
    customer_name: Optional[str] = None
    status: ItineraryDocStatus = ItineraryDocStatus.DRAFT
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    category: str = "itinerary"

class ItineraryDocUpdate(BaseModel):
    name: Optional[str] = None
    customer_name: Optional[str] = None
    status: Optional[ItineraryDocStatus] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    category: Optional[str] = None

class ItineraryDocResponse(BaseModel):
    id: str
    name: str
    customer_name: Optional[str] = None
    status: str
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    owner_initial: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    category: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ItineraryCreate(BaseModel):
    day_number: int
    title: str
    description: Optional[str] = None
    overnight_city: Optional[str] = None

class ItineraryResponse(ItineraryCreate):
    id: str
    trip_id: str

    class Config:
        from_attributes = True


# ════════════════════════════════════════
#  COMMERCE
# ════════════════════════════════════════
class BookingCreate(BaseModel):
    tour_id: str
    total_price: float
    notes: Optional[str] = None
    discount_code: Optional[str] = None

class BookingStatusUpdate(BaseModel):
    status: BookingStatus

class BookingResponse(BaseModel):
    id: str
    tour_id: str
    customer_id: str
    status: BookingStatus
    total_price: float
    deposit_paid: float
    balance_due: float
    notes: Optional[str] = None
    discount_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class BookingParticipantCreate(BaseModel):
    first_name: str
    last_name: str
    passport_number: Optional[str] = None
    dob: Optional[datetime] = None
    nationality: Optional[str] = None

class BookingParticipantResponse(BookingParticipantCreate):
    id: str
    booking_id: str

    class Config:
        from_attributes = True


class PaymentResponse(BaseModel):
    id: str
    booking_id: str
    amount: float
    currency: str
    method: str
    status: str
    provider_ref: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class RefundResponse(BaseModel):
    id: str
    payment_id: str
    amount: float
    reason: Optional[str] = None
    status: str

    class Config:
        from_attributes = True


class InvoiceResponse(BaseModel):
    id: str
    booking_id: str
    number: str
    pdf_url: Optional[str] = None
    issued_at: datetime

    class Config:
        from_attributes = True


class DiscountCreate(BaseModel):
    code: str
    type: str
    value: float
    max_uses: Optional[int] = None
    expires_at: Optional[datetime] = None

class DiscountValidate(BaseModel):
    code: str

class DiscountResponse(BaseModel):
    id: str
    code: str
    type: str
    value: float
    max_uses: Optional[int] = None
    used_count: int
    expires_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class StripeIntentRequest(BaseModel):
    booking_id: str
    amount: float
    currency: str = "usd"

class StripeRefundRequest(BaseModel):
    payment_id: str
    amount: float
    reason: Optional[str] = None

class PayPalOrderRequest(BaseModel):
    booking_id: str
    amount: float
    currency: str = "USD"

class PayPalCaptureRequest(BaseModel):
    order_id: str


# ════════════════════════════════════════
#  OPERATIONS
# ════════════════════════════════════════
class GuideCreate(BaseModel):
    user_id: str
    bio: Optional[str] = None
    languages: Optional[str] = None
    specializations: Optional[str] = None

class GuideResponse(BaseModel):
    id: str
    user_id: str
    bio: Optional[str] = None
    languages: Optional[str] = None
    specializations: Optional[str] = None
    rating: float

    class Config:
        from_attributes = True


class AssignGuideRequest(BaseModel):
    guide_id: str

class AssignmentStatusUpdate(BaseModel):
    status: str

class GuideAssignmentResponse(BaseModel):
    id: str
    guide_id: str
    tour_id: str
    status: str
    confirmed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class SupplierCreate(BaseModel):
    name: str
    type: str
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    country: Optional[str] = None

class SupplierResponse(SupplierCreate):
    id: str

    class Config:
        from_attributes = True


class SupplierServiceCreate(BaseModel):
    name: str
    description: Optional[str] = None
    unit_price: float
    currency: str = "USD"

class SupplierServiceResponse(SupplierServiceCreate):
    id: str
    supplier_id: str

    class Config:
        from_attributes = True


# ════════════════════════════════════════
#  CONTENT
# ════════════════════════════════════════
class PageCreate(BaseModel):
    title: str
    slug: str
    body: str
    seo_title: Optional[str] = None
    seo_description: Optional[str] = None
    is_published: Optional[bool] = False

class PageUpdate(BaseModel):
    title: Optional[str] = None
    body: Optional[str] = None
    seo_title: Optional[str] = None
    seo_description: Optional[str] = None
    is_published: Optional[bool] = None

class PageResponse(PageCreate):
    id: str
    created_by: str
    created_at: datetime

    class Config:
        from_attributes = True


class BlogPostCreate(BaseModel):
    title: str
    slug: str
    body: str
    excerpt: Optional[str] = None
    cover_image: Optional[str] = None
    is_published: Optional[bool] = False
    tags: Optional[str] = None

class BlogPostUpdate(BaseModel):
    title: Optional[str] = None
    body: Optional[str] = None
    excerpt: Optional[str] = None
    cover_image: Optional[str] = None
    is_published: Optional[bool] = None
    tags: Optional[str] = None

class BlogPostResponse(BlogPostCreate):
    id: str
    author_id: str
    published_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ════════════════════════════════════════
#  AI
# ════════════════════════════════════════
class ChatRequest(BaseModel):
    message: str
    conversation_id: Optional[str] = None

class ChatResponse(BaseModel):
    conversation_id: str
    reply: str

class AIMessageResponse(BaseModel):
    id: str
    conversation_id: str
    role: str
    content: str
    created_at: datetime

    class Config:
        from_attributes = True

class AIConversationResponse(BaseModel):
    id: str
    user_id: str
    context: Optional[str] = None
    created_at: datetime
    messages: List[AIMessageResponse] = []

    class Config:
        from_attributes = True

class KnowledgeDocCreate(BaseModel):
    title: str
    content: str
    source: Optional[str] = None

class KnowledgeDocResponse(KnowledgeDocCreate):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True


# ════════════════════════════════════════
#  ANALYTICS
# ════════════════════════════════════════
class DashboardStats(BaseModel):
    total_bookings: int
    confirmed_bookings: int
    pending_bookings: int
    cancelled_bookings: int
    total_revenue: float
    total_contacts: int
    total_tours: int
    total_trips: int

class RevenueStats(BaseModel):
    period: str
    total: float
    stripe_total: float
    paypal_total: float
    payment_count: int

class BookingStats(BaseModel):
    total: int
    confirmed: int
    pending: int
    cancelled: int
    completed: int


# ════════════════════════════════════════
#  FILE UPLOAD
# ════════════════════════════════════════
class FileUploadResponse(BaseModel):
    filename: str
    url: str
    size: int

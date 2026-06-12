# Artchitectours — Backend Implementation Plan
> Platform: Travel Operating System | Stack: FastAPI + PostgreSQL + SQLAlchemy
> Principle: One file per layer, classes separate the domains inside each file.

---

## Current State (What Exists)

```
backend/app/
  app.py          ✅ FastAPI app with CORS
  db_config.py    ✅ PostgreSQL via SQLAlchemy
  models.py       ✅ Contact, PipelineStage, Opportunity, Trip, TripPackage, ParticipantTask
  schemas.py      ✅ Pydantic schemas for above models
  crud.py         ✅ Basic CRUD (flat, no service layer)
  routers/
    crm.py        ✅ Contacts, Pipeline Stages, Opportunities
    trips.py      ✅ Trips, Packages, Tasks
  services/       ⚠️  Empty
  utils/          ⚠️  Empty
```

**Missing entirely:** Auth, Bookings, Payments, Guides, Suppliers, CMS, Workers, Integrations

---

## Target Folder Structure

```
backend/app/
  app.py                   # FastAPI app setup, router registration
  db_config.py             # PostgreSQL engine + session
  config.py                # App settings via pydantic-settings

  models.py                # ALL database models in one file — split by class sections
  schemas.py               # ALL pydantic schemas in one file — split by class sections
  crud.py                  # ALL database CRUD — organized by class per domain
  services.py              # ALL business logic — one class per domain

  routers/
    v1/
      auth.py              # /api/v1/auth/*
      crm.py               # /api/v1/contacts, /opportunities, /pipeline
      trips.py             # /api/v1/trips/*
      tours.py             # /api/v1/tours/*
      bookings.py          # /api/v1/bookings/*
      payments.py          # /api/v1/payments/*
      guides.py            # /api/v1/guides/*
      suppliers.py         # /api/v1/suppliers/*
      portal.py            # /api/v1/portal/* (customer-facing)
      content.py           # /api/v1/cms/*
      ai.py                # /api/v1/ai/*

  integrations/
    stripe.py              # Stripe payment logic
    paypal.py              # PayPal payment logic
    brevo.py               # Brevo email sending
    openai.py              # OpenAI chat + embeddings

  workers/
    tasks.py               # ALL background tasks in one file — one class per domain

  middleware/
    auth.py                # JWT verification middleware

  utils/
    security.py            # password hashing, JWT encode/decode
    pagination.py          # shared pagination helpers
```

---

## How Single Files Are Organized Internally

Each file uses class sections to separate domains. Example pattern:

### models.py
```python
# ════════════════════════════════════════
#  IDENTITY
# ════════════════════════════════════════
class User(Base): ...
class Session(Base): ...

# ════════════════════════════════════════
#  CRM
# ════════════════════════════════════════
class Contact(Base): ...
class PipelineStage(Base): ...
class Opportunity(Base): ...
class Note(Base): ...
class CRMTask(Base): ...

# ════════════════════════════════════════
#  CATALOGUE
# ════════════════════════════════════════
class Destination(Base): ...
class Trip(Base): ...
class TripPackage(Base): ...
class ParticipantTask(Base): ...
class Tour(Base): ...
class Itinerary(Base): ...

# ════════════════════════════════════════
#  COMMERCE
# ════════════════════════════════════════
class Booking(Base): ...
class BookingParticipant(Base): ...
class Payment(Base): ...
class Refund(Base): ...
class Invoice(Base): ...
class Discount(Base): ...

# ════════════════════════════════════════
#  OPERATIONS
# ════════════════════════════════════════
class Guide(Base): ...
class GuideAssignment(Base): ...
class Supplier(Base): ...
class SupplierService(Base): ...

# ════════════════════════════════════════
#  CONTENT
# ════════════════════════════════════════
class Page(Base): ...
class BlogPost(Base): ...
class SEOMetadata(Base): ...
class Redirect(Base): ...

# ════════════════════════════════════════
#  AI
# ════════════════════════════════════════
class AIConversation(Base): ...
class AIMessage(Base): ...
class KnowledgeDoc(Base): ...
```

### services.py
```python
class AuthService:
    def register(...): ...
    def login(...): ...
    def refresh_token(...): ...

class CRMService:
    def create_contact(...): ...
    def convert_lead(...): ...
    def add_note(...): ...

class TripService:
    def create_trip(...): ...
    def publish_trip(...): ...

class BookingService:
    def create_booking(...): ...
    def confirm_booking(...): ...
    def cancel_booking(...): ...
    def calculate_price(...): ...

class PaymentService:
    def create_stripe_intent(...): ...
    def handle_stripe_webhook(...): ...
    def create_paypal_order(...): ...
    def capture_paypal_order(...): ...
    def calculate_refund(...): ...

class GuideService:
    def assign_guide(...): ...
    def accept_assignment(...): ...

class SupplierService:
    def create_supplier(...): ...
    def add_service(...): ...

class EmailService:
    def send_booking_confirmation(...): ...
    def send_payment_receipt(...): ...
    def send_invoice(...): ...
    def send_password_reset(...): ...

class AIService:
    def chat(...): ...
    def store_knowledge(...): ...
    def search_knowledge(...): ...
```

### crud.py
```python
class UserCRUD:
    def get_by_email(...): ...
    def create(...): ...

class ContactCRUD:
    def get_all(...): ...
    def get_by_id(...): ...
    def create(...): ...
    def update(...): ...
    def delete(...): ...

class TripCRUD:
    def get_all(...): ...
    def get_by_id(...): ...
    def create(...): ...

class BookingCRUD:
    def get_all(...): ...
    def get_by_customer(...): ...
    def create(...): ...
    def update_status(...): ...

class PaymentCRUD:
    def create(...): ...
    def get_by_booking(...): ...
    def update_status(...): ...
```

### workers/tasks.py
```python
class EmailTasks:
    async def send_booking_confirmation(ctx, booking_id): ...
    async def send_invoice(ctx, booking_id): ...
    async def send_reminder(ctx, tour_id): ...

class InvoiceTasks:
    async def generate_pdf(ctx, booking_id): ...

class WebhookTasks:
    async def process_stripe_event(ctx, event_data): ...
    async def process_paypal_event(ctx, event_data): ...
```

---

## Phase 1 — Foundation Restructure
**Goal:** Reorganize existing flat code into proper layered files.

### Steps
1. **Expand models.py** — add all domain model classes with section comments
2. **Expand schemas.py** — add matching Pydantic schemas for every model
3. **Refactor crud.py** — convert functions into classes per domain (`ContactCRUD`, `TripCRUD`, etc.)
4. **Create services.py** — move business logic out of routers into service classes
5. **Update routers** — routers call `services.py` classes, not `crud.py` directly
6. **Set up Alembic** — `alembic init alembic`, configure `env.py` to use `.env` DATABASE_URL

---

## Phase 2 — Identity & Authentication
**Goal:** Secure every endpoint. JWT-based. Role-based access control.

### Add to models.py — IDENTITY section
```python
class UserRole(str, enum.Enum):
    ADMIN = "admin"
    CUSTOMER = "customer"
    GUIDE = "guide"
    SUPPLIER = "supplier"

class User(Base):
    __tablename__ = "users"
    id            = Column(String, primary_key=True, default=generate_uuid)
    email         = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role          = Column(Enum(UserRole), default=UserRole.CUSTOMER)
    is_active     = Column(Boolean, default=True)
    created_at    = Column(DateTime(timezone=True), server_default=func.now())

class Session(Base):
    __tablename__ = "sessions"
    id            = Column(String, primary_key=True, default=generate_uuid)
    user_id       = Column(String, ForeignKey("users.id"))
    refresh_token = Column(String, unique=True)
    expires_at    = Column(DateTime(timezone=True))
```

### Add to schemas.py — IDENTITY section
```python
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    role: Optional[UserRole] = UserRole.CUSTOMER

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class UserResponse(BaseModel):
    id: str
    email: str
    role: UserRole
    is_active: bool
    class Config: from_attributes = True
```

### New router: routers/v1/auth.py
```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
GET  /api/v1/auth/me
```

### New packages
```
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
```

### .env additions
```env
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
```

---

## Phase 3 — CRM Complete
**Goal:** Full CRM on top of existing contacts/pipeline.

### Add to models.py — CRM section
```python
class Note(Base):
    __tablename__ = "notes"
    id          = Column(String, primary_key=True, default=generate_uuid)
    contact_id  = Column(String, ForeignKey("contacts.id"))
    body        = Column(Text)
    created_by  = Column(String, ForeignKey("users.id"))
    created_at  = Column(DateTime(timezone=True), server_default=func.now())

class CRMTask(Base):
    __tablename__ = "crm_tasks"
    id          = Column(String, primary_key=True, default=generate_uuid)
    contact_id  = Column(String, ForeignKey("contacts.id"))
    title       = Column(String)
    due_date    = Column(DateTime(timezone=True), nullable=True)
    completed   = Column(Boolean, default=False)
    assigned_to = Column(String, ForeignKey("users.id"), nullable=True)

class ActivityLog(Base):
    __tablename__ = "activity_logs"
    id          = Column(String, primary_key=True, default=generate_uuid)
    contact_id  = Column(String, ForeignKey("contacts.id"))
    type        = Column(String)   # email_sent, note_added, booking_created
    description = Column(Text)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
```

### Extended endpoints (routers/v1/crm.py)
```
GET    /api/v1/contacts/{id}
PUT    /api/v1/contacts/{id}
DELETE /api/v1/contacts/{id}
POST   /api/v1/contacts/{id}/notes
GET    /api/v1/contacts/{id}/notes
POST   /api/v1/contacts/{id}/tasks
GET    /api/v1/contacts/{id}/timeline
PUT    /api/v1/opportunities/{id}
DELETE /api/v1/opportunities/{id}
```

---

## Phase 4 — Catalogue (Trips & Tours)
**Goal:** Rich trip catalog. Tour = a dated departure of a Trip.

### Add to models.py — CATALOGUE section
```python
class Destination(Base):
    __tablename__ = "destinations"
    id           = Column(String, primary_key=True, default=generate_uuid)
    name         = Column(String)
    country      = Column(String)
    region       = Column(String, nullable=True)
    description  = Column(Text, nullable=True)
    cover_image  = Column(String, nullable=True)

# Extend existing Trip model with:
#   description, duration_days, min_pax, max_pax,
#   cover_image, includes, excludes, category, slug, destination_id

class Tour(Base):
    __tablename__ = "tours"
    id              = Column(String, primary_key=True, default=generate_uuid)
    trip_id         = Column(String, ForeignKey("trips.id"))
    departure_date  = Column(DateTime(timezone=True))
    return_date     = Column(DateTime(timezone=True))
    status          = Column(String, default="scheduled")   # scheduled | completed | cancelled
    available_slots = Column(Integer)
    booked_slots    = Column(Integer, default=0)
    guide_id        = Column(String, ForeignKey("guides.id"), nullable=True)

class Itinerary(Base):
    __tablename__ = "itineraries"
    id              = Column(String, primary_key=True, default=generate_uuid)
    trip_id         = Column(String, ForeignKey("trips.id"))
    day_number      = Column(Integer)
    title           = Column(String)
    description     = Column(Text, nullable=True)
    overnight_city  = Column(String, nullable=True)
```

### New endpoints
```
GET  /api/v1/trips/{id}
PUT  /api/v1/trips/{id}
DELETE /api/v1/trips/{id}
POST /api/v1/tours
GET  /api/v1/tours              # with filters: date, destination, status
GET  /api/v1/tours/{id}         # includes availability
GET  /api/v1/destinations
POST /api/v1/destinations
```

---

## Phase 5 — Commerce (Bookings & Payments)
**Goal:** Core revenue engine. Full booking lifecycle + Stripe + PayPal.

### Add to models.py — COMMERCE section
```python
class BookingStatus(str, enum.Enum):
    PENDING   = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    COMPLETED = "completed"

class Booking(Base):
    __tablename__ = "bookings"
    id           = Column(String, primary_key=True, default=generate_uuid)
    tour_id      = Column(String, ForeignKey("tours.id"))
    customer_id  = Column(String, ForeignKey("users.id"))
    status       = Column(Enum(BookingStatus), default=BookingStatus.PENDING)
    total_price  = Column(Float)
    deposit_paid = Column(Float, default=0)
    balance_due  = Column(Float)
    notes        = Column(Text, nullable=True)
    discount_id  = Column(String, ForeignKey("discounts.id"), nullable=True)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

class BookingParticipant(Base):
    __tablename__ = "booking_participants"
    id              = Column(String, primary_key=True, default=generate_uuid)
    booking_id      = Column(String, ForeignKey("bookings.id"))
    first_name      = Column(String)
    last_name       = Column(String)
    passport_number = Column(String, nullable=True)
    dob             = Column(DateTime(timezone=True), nullable=True)
    nationality     = Column(String, nullable=True)

class Payment(Base):
    __tablename__ = "payments"
    id           = Column(String, primary_key=True, default=generate_uuid)
    booking_id   = Column(String, ForeignKey("bookings.id"))
    amount       = Column(Float)
    currency     = Column(String, default="USD")
    method       = Column(String)   # stripe | paypal | bank_transfer
    status       = Column(String)   # pending | completed | failed | refunded
    provider_ref = Column(String, nullable=True)   # Stripe/PayPal transaction ID
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

class Refund(Base):
    __tablename__ = "refunds"
    id         = Column(String, primary_key=True, default=generate_uuid)
    payment_id = Column(String, ForeignKey("payments.id"))
    amount     = Column(Float)
    reason     = Column(Text, nullable=True)
    status     = Column(String, default="pending")

class Invoice(Base):
    __tablename__ = "invoices"
    id         = Column(String, primary_key=True, default=generate_uuid)
    booking_id = Column(String, ForeignKey("bookings.id"))
    number     = Column(String, unique=True)
    pdf_url    = Column(String, nullable=True)
    issued_at  = Column(DateTime(timezone=True), server_default=func.now())

class Discount(Base):
    __tablename__ = "discounts"
    id         = Column(String, primary_key=True, default=generate_uuid)
    code       = Column(String, unique=True)
    type       = Column(String)   # percent | fixed
    value      = Column(Float)
    max_uses   = Column(Integer, nullable=True)
    used_count = Column(Integer, default=0)
    expires_at = Column(DateTime(timezone=True), nullable=True)
```

### New endpoints
```
POST   /api/v1/bookings
GET    /api/v1/bookings                          # admin: all | customer: own
GET    /api/v1/bookings/{id}
PUT    /api/v1/bookings/{id}/status
DELETE /api/v1/bookings/{id}
POST   /api/v1/bookings/{id}/participants
GET    /api/v1/bookings/{id}/participants
POST   /api/v1/payments/stripe/create-intent
POST   /api/v1/payments/stripe/webhook
POST   /api/v1/payments/paypal/create-order
POST   /api/v1/payments/paypal/capture
POST   /api/v1/payments/paypal/webhook
GET    /api/v1/bookings/{id}/invoice
POST   /api/v1/discounts/validate
```

### New packages
```
stripe==7.0.0
paypal-server-sdk==0.5.1
```

### .env additions
```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_MODE=sandbox
```

---

## Phase 6 — Operations (Guides & Suppliers)
**Goal:** Guide assignments to tours. Supplier/vendor management.

### Add to models.py — OPERATIONS section
```python
class Guide(Base):
    __tablename__ = "guides"
    id               = Column(String, primary_key=True, default=generate_uuid)
    user_id          = Column(String, ForeignKey("users.id"))
    bio              = Column(Text, nullable=True)
    languages        = Column(String, nullable=True)   # JSON array stored as string
    specializations  = Column(String, nullable=True)
    rating           = Column(Float, default=0)

class GuideAssignment(Base):
    __tablename__ = "guide_assignments"
    id           = Column(String, primary_key=True, default=generate_uuid)
    guide_id     = Column(String, ForeignKey("guides.id"))
    tour_id      = Column(String, ForeignKey("tours.id"))
    status       = Column(String, default="pending")   # pending | accepted | rejected
    confirmed_at = Column(DateTime(timezone=True), nullable=True)

class Supplier(Base):
    __tablename__ = "suppliers"
    id            = Column(String, primary_key=True, default=generate_uuid)
    name          = Column(String)
    type          = Column(String)   # hotel | transport | activity | restaurant
    contact_email = Column(String, nullable=True)
    contact_phone = Column(String, nullable=True)
    country       = Column(String, nullable=True)

class SupplierService(Base):
    __tablename__ = "supplier_services"
    id          = Column(String, primary_key=True, default=generate_uuid)
    supplier_id = Column(String, ForeignKey("suppliers.id"))
    name        = Column(String)
    description = Column(Text, nullable=True)
    unit_price  = Column(Float)
    currency    = Column(String, default="USD")
```

### New endpoints
```
POST /api/v1/guides
GET  /api/v1/guides
GET  /api/v1/guides/{id}/assignments
PUT  /api/v1/guides/assignments/{id}           # accept | reject
POST /api/v1/tours/{id}/assign-guide
POST /api/v1/suppliers
GET  /api/v1/suppliers
POST /api/v1/suppliers/{id}/services
GET  /api/v1/suppliers/{id}/services
```

---

## Phase 7 — Customer Portal
**Goal:** Auth-protected customer-facing endpoints.

### New router: routers/v1/portal.py
```
GET  /api/v1/portal/bookings                   # my bookings only
GET  /api/v1/portal/bookings/{id}
POST /api/v1/portal/bookings/{id}/participants  # upload traveler info
GET  /api/v1/portal/invoices/{id}
GET  /api/v1/portal/profile
PUT  /api/v1/portal/profile
POST /api/v1/portal/payments                   # pay outstanding balance
```

---

## Phase 8 — Content / CMS
**Goal:** Power the public website: pages, blog, SEO.

### Add to models.py — CONTENT section
```python
class Page(Base):
    __tablename__ = "pages"
    id              = Column(String, primary_key=True, default=generate_uuid)
    title           = Column(String)
    slug            = Column(String, unique=True)
    body            = Column(Text)
    seo_title       = Column(String, nullable=True)
    seo_description = Column(String, nullable=True)
    is_published    = Column(Boolean, default=False)
    created_by      = Column(String, ForeignKey("users.id"))
    created_at      = Column(DateTime(timezone=True), server_default=func.now())

class BlogPost(Base):
    __tablename__ = "blog_posts"
    id           = Column(String, primary_key=True, default=generate_uuid)
    title        = Column(String)
    slug         = Column(String, unique=True)
    body         = Column(Text)
    excerpt      = Column(Text, nullable=True)
    cover_image  = Column(String, nullable=True)
    is_published = Column(Boolean, default=False)
    published_at = Column(DateTime(timezone=True), nullable=True)
    author_id    = Column(String, ForeignKey("users.id"))
    tags         = Column(String, nullable=True)   # comma-separated

class SEOMetadata(Base):
    __tablename__ = "seo_metadata"
    id             = Column(String, primary_key=True, default=generate_uuid)
    page_slug      = Column(String, unique=True)
    og_title       = Column(String, nullable=True)
    og_description = Column(String, nullable=True)
    og_image       = Column(String, nullable=True)

class Redirect(Base):
    __tablename__ = "redirects"
    id          = Column(String, primary_key=True, default=generate_uuid)
    from_path   = Column(String, unique=True)
    to_path     = Column(String)
    status_code = Column(Integer, default=301)
```

### New endpoints
```
POST /api/v1/cms/pages
GET  /api/v1/cms/pages
GET  /api/v1/cms/pages/{slug}
PUT  /api/v1/cms/pages/{slug}
POST /api/v1/cms/posts
GET  /api/v1/cms/posts
GET  /api/v1/cms/posts/{slug}
PUT  /api/v1/cms/posts/{slug}
```

---

## Phase 9 — Email Integration (Brevo)
**Goal:** All transactional emails sent via Brevo API.

### integrations/brevo.py
```python
class BrevoClient:
    def send_transactional(to, subject, template_id, params): ...
```

### services.py — EmailService class
```python
class EmailService:
    def send_booking_confirmation(booking_id): ...
    def send_payment_receipt(payment_id): ...
    def send_invoice(invoice_id): ...
    def send_booking_reminder(tour_id): ...
    def send_guide_assignment(assignment_id): ...
    def send_password_reset(user_id, token): ...
```

### .env additions
```env
BREVO_API_KEY=xkeysib-...
BREVO_FROM_EMAIL=hello@artchitectours.com
BREVO_FROM_NAME=Artchitectours
```

### New packages
```
sib-api-v3-sdk==7.6.0
```

---

## Phase 10 — Background Workers
**Goal:** Offload slow tasks (emails, PDF generation) out of the request cycle.

### workers/tasks.py
```python
class EmailTasks:
    async def send_booking_confirmation(ctx, booking_id: str): ...
    async def send_invoice(ctx, booking_id: str): ...
    async def send_reminder(ctx, tour_id: str): ...

class InvoiceTasks:
    async def generate_pdf(ctx, booking_id: str): ...

class WebhookTasks:
    async def process_stripe_event(ctx, payload: dict): ...
    async def process_paypal_event(ctx, payload: dict): ...
```

### .env additions
```env
REDIS_URL=redis://localhost:6379/0
```

### New packages
```
arq==0.25.0
redis==5.0.1
reportlab==4.1.0
```

---

## Phase 11 — AI Features
**Goal:** AI assistant for customers + internal knowledge search.

### Add to models.py — AI section
```python
class AIConversation(Base):
    __tablename__ = "ai_conversations"
    id         = Column(String, primary_key=True, default=generate_uuid)
    user_id    = Column(String, ForeignKey("users.id"))
    context    = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class AIMessage(Base):
    __tablename__ = "ai_messages"
    id              = Column(String, primary_key=True, default=generate_uuid)
    conversation_id = Column(String, ForeignKey("ai_conversations.id"))
    role            = Column(String)   # user | assistant
    content         = Column(Text)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())

class KnowledgeDoc(Base):
    __tablename__ = "knowledge_docs"
    id               = Column(String, primary_key=True, default=generate_uuid)
    title            = Column(String)
    content          = Column(Text)
    source           = Column(String, nullable=True)
    embedding_vector = Column(Text, nullable=True)   # JSON-serialized vector
    created_at       = Column(DateTime(timezone=True), server_default=func.now())
```

### New endpoints
```
POST /api/v1/ai/chat
GET  /api/v1/ai/conversations
GET  /api/v1/ai/conversations/{id}
POST /api/v1/ai/knowledge              # admin: add knowledge doc
```

### .env additions
```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o
```

### New packages
```
openai==1.12.0
```

---

## app.py — Router Registration
**Important:** Current `app.py` registers routers without `/v1` prefix. As each phase adds new routers under `routers/v1/`, register them like this:

```python
# app.py — final state after all phases
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers.v1 import auth, crm, trips, tours, bookings, payments, guides, suppliers, portal, content, ai

app = FastAPI(title="Artchitectours API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:3000")],  # locked down, not "*"
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,      prefix="/api/v1/auth",      tags=["Auth"])
app.include_router(crm.router,       prefix="/api/v1",           tags=["CRM"])
app.include_router(trips.router,     prefix="/api/v1/trips",     tags=["Trips"])
app.include_router(tours.router,     prefix="/api/v1/tours",     tags=["Tours"])
app.include_router(bookings.router,  prefix="/api/v1/bookings",  tags=["Bookings"])
app.include_router(payments.router,  prefix="/api/v1/payments",  tags=["Payments"])
app.include_router(guides.router,    prefix="/api/v1/guides",    tags=["Guides"])
app.include_router(suppliers.router, prefix="/api/v1/suppliers", tags=["Suppliers"])
app.include_router(portal.router,    prefix="/api/v1/portal",    tags=["Portal"])
app.include_router(content.router,   prefix="/api/v1/cms",       tags=["CMS"])
app.include_router(ai.router,        prefix="/api/v1/ai",        tags=["AI"])
```

> Note: CORS `allow_origins` is also updated from `["*"]` to use `FRONTEND_URL` from `.env` for security.

---

## Build Order

| # | Phase | Priority | Depends On |
|---|-------|----------|------------|
| 1 | Foundation Restructure | FIRST | nothing |
| 2 | Auth & Identity | CRITICAL | Phase 1 |
| 3 | CRM Complete | HIGH | Phase 2 |
| 4 | Catalogue (Trips/Tours) | HIGH | Phase 2 |
| 5 | Commerce (Bookings & Payments) | HIGH | Phase 4 |
| 6 | Operations (Guides/Suppliers) | MEDIUM | Phase 4 |
| 7 | Customer Portal | MEDIUM | Phase 5 |
| 8 | CMS / Content | MEDIUM | Phase 2 |
| 9 | Email (Brevo) | MEDIUM | Phase 5 |
| 10 | Background Workers | LOW | Phase 9 |
| 11 | AI Features | LOW | Phase 2 |

---

## .env — Full Final Reference

```env
# ─── Database ───────────────────────────────────────────
DB_HOST=localhost
DB_PORT=5432
DB_NAME=artchitectours
DB_USER=postgres
DB_PASSWORD=hirelexa
DB_SSL=false

# ─── Auth ───────────────────────────────────────────────
SECRET_KEY=your-super-secret-key-replace-this
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# ─── Stripe ─────────────────────────────────────────────
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# ─── PayPal ─────────────────────────────────────────────
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_MODE=sandbox

# ─── Brevo (Email) ──────────────────────────────────────
BREVO_API_KEY=xkeysib-...
BREVO_FROM_EMAIL=hello@artchitectours.com
BREVO_FROM_NAME=Artchitectours

# ─── OpenAI ─────────────────────────────────────────────
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o

# ─── Redis (Workers) ────────────────────────────────────
REDIS_URL=redis://localhost:6379/0

# ─── App ────────────────────────────────────────────────
APP_ENV=development
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
```

---

## requirements.txt — Final

```
fastapi==0.103.2
uvicorn==0.23.2
sqlalchemy==2.0.21
pydantic==2.4.2
pydantic-settings==2.0.3
python-dotenv==1.0.0
alembic==1.12.0
email-validator==2.1.0.post1
psycopg2-binary==2.9.9
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
stripe==7.0.0
paypal-server-sdk==0.5.1
sib-api-v3-sdk==7.6.0
openai==1.12.0
arq==0.25.0
redis==5.0.1
reportlab==4.1.0
httpx==0.26.0
python-multipart==0.0.7
```

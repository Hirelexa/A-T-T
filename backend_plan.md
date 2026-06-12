# FastAPI Backend Implementation Plan

Based on your request, we will structure the backend using **FastAPI** with **SQLAlchemy** (ORM) and **Pydantic** (Schemas). Below is the comprehensive plan showing exactly what will be included in each file.

## 📁 Directory Structure
```text
backend/
│
├── app/
│   ├── __init__.py
│   ├── app.py              # FastAPI application instance & CORS setup
│   ├── db_config.py        # Database connection/session setup (SQLAlchemy engine)
│   ├── models.py           # SQLAlchemy ORM models (Database Tables)
│   ├── schemas.py          # Pydantic request/response schemas (Data Validation)
│   ├── crud.py             # Database operations (Controllers/Queries)
│   ├── config.py           # Environment settings (Dotenv/Pydantic BaseSettings)
│   │
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── crm.py          # API Routes for Contacts & Opportunities
│   │   └── trips.py        # API Routes for Trips, Packages, Tasks
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   └── crm_service.py  # (Optional) Complex business logic
│   │
│   └── utils/
│       ├── __init__.py
│       └── helpers.py      # Helper functions (e.g., date parsing)
│
├── requirements.txt        # fastapi, uvicorn, sqlalchemy, pydantic, psycopg2/asyncpg
├── .env                    # DB_URL, secret keys
└── main.py                 # Entry point to run uvicorn server
```

---

## 📄 File Contents

### `app/models.py` (SQLAlchemy ORM Models)
This file defines the actual database tables and their relationships.
* **`Contact`**: `id`, `first_name`, `last_name`, `email`, `phone`, `status`, `source`, `created_at`
* **`PipelineStage`**: `id`, `name`, `description`, `color_code`, `order_index`
* **`Opportunity`**: `id`, `title`, `contact_id` (FK), `stage_id` (FK), `source`, `value`, `last_activity_at`, `created_at`
* **`Trip`**: `id`, `title`, `destination`, `start_date`, `end_date`, `status`
* **`TripPackage`**: `id`, `trip_id` (FK), `name`, `price`, `type`, `min_pax`, `max_pax`, `description`
* **`ParticipantTask`**: `id`, `trip_id` (FK), `title`, `description`, `is_mandatory`

### `app/schemas.py` (Pydantic Request/Response Data)
This file validates incoming request data (`In`) and formats outgoing responses (`Out`).
* **Contact Schemas**: 
  * `ContactCreate` (In: first_name, last_name, email)
  * `ContactResponse` (Out: id, first_name, email, created_at)
* **Opportunity Schemas**: 
  * `OpportunityCreate` (In: title, contact_id, stage_id)
  * `OpportunityResponse` (Out: includes nested Contact and Stage info)
* **Trip Schemas**: 
  * `TripCreate` (In: title, destination, dates)
  * `TripResponse` (Out: includes nested Packages and Tasks)
* **Package/Task Schemas**: `PackageCreate`, `TaskCreate`

### `app/crud.py` (Database Operations / Controllers)
This file contains the actual functions that query the database using SQLAlchemy sessions.
* **CRM Operations**:
  * `get_contacts(db: Session, skip: int, limit: int)`
  * `create_contact(db: Session, contact: schemas.ContactCreate)`
  * `get_opportunities(db: Session)`
  * `create_opportunity(db: Session, opp: schemas.OpportunityCreate)`
  * `update_opportunity_stage(db: Session, opp_id: UUID, stage_id: UUID)`
* **Trip Operations**:
  * `get_trips(db: Session)`
  * `create_trip(db: Session, trip: schemas.TripCreate)`
  * `add_package_to_trip(db: Session, trip_id: UUID, package: schemas.PackageCreate)`
  * `add_task_to_trip(db: Session, trip_id: UUID, task: schemas.TaskCreate)`

### `app/routers/crm.py` (CRM API Endpoints)
FastAPI `APIRouter` to map HTTP requests to CRUD functions for CRM.
* `GET /api/contacts` -> Calls `crud.get_contacts()`
* `POST /api/contacts` -> Calls `crud.create_contact()`
* `GET /api/opportunities` -> Calls `crud.get_opportunities()`
* `POST /api/opportunities` -> Calls `crud.create_opportunity()`
* `PUT /api/opportunities/{id}/stage` -> Calls `crud.update_opportunity_stage()`

### `app/routers/trips.py` (Trip API Endpoints)
FastAPI `APIRouter` for Trip Builder operations.
* `GET /api/trips` -> Calls `crud.get_trips()`
* `POST /api/trips` -> Calls `crud.create_trip()`
* `POST /api/trips/{trip_id}/packages` -> Calls `crud.add_package_to_trip()`
* `POST /api/trips/{trip_id}/tasks` -> Calls `crud.add_task_to_trip()`

### `app/db_config.py` (Database Setup)
* Uses SQLAlchemy `create_engine` and `sessionmaker`.
* Provides a `get_db()` dependency to inject database sessions into routers.

### `app/app.py` & `main.py` (Application Initialization)
* **`app.py`**: Initializes `FastAPI()`, adds CORS middleware (so your React frontend can talk to it), and includes routers (`app.include_router(crm.router)`).
* **`main.py`**: A simple script to run the server using `uvicorn app.app:app --reload`.

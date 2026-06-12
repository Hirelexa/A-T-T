from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ...db_config import get_db
from ... import schemas
from ...crud import BookingCRUD, InvoiceCRUD, UserCRUD
from ...services import BookingService, PaymentService
from ...middleware.auth import get_current_user
from ...models import User

router = APIRouter()


@router.get("/bookings", response_model=List[schemas.BookingResponse])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return BookingCRUD.get_by_customer(db, current_user.id)


@router.get("/bookings/{booking_id}", response_model=schemas.BookingResponse)
def get_my_booking(
    booking_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = BookingCRUD.get_by_id(db, booking_id)
    if not booking or booking.customer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    return booking


@router.post("/bookings/{booking_id}/participants", response_model=schemas.BookingParticipantResponse, status_code=201)
def add_participant(
    booking_id: str,
    data: schemas.BookingParticipantCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = BookingCRUD.get_by_id(db, booking_id)
    if not booking or booking.customer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    return BookingCRUD.add_participant(db, booking_id, data.model_dump())


@router.get("/invoices/{booking_id}", response_model=schemas.InvoiceResponse)
def get_invoice(
    booking_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = BookingCRUD.get_by_id(db, booking_id)
    if not booking or booking.customer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    invoice = InvoiceCRUD.get_by_booking(db, booking_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice


@router.get("/profile", response_model=schemas.UserResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/profile", response_model=schemas.UserResponse)
def update_profile(
    data: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return UserCRUD.update(db, current_user, data.model_dump(exclude_none=True))


@router.post("/payments")
def pay_balance(
    data: schemas.StripeIntentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    booking = BookingCRUD.get_by_id(db, data.booking_id)
    if not booking or booking.customer_id != current_user.id:
        raise HTTPException(status_code=404, detail="Booking not found")
    return PaymentService.create_stripe_intent(db, data.booking_id, data.amount, data.currency)

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from datetime import datetime

from ...db_config import get_db
from ... import schemas
from ...crud import DiscountCRUD
from ...services import PaymentService
from ...middleware.auth import get_current_user, require_admin
from ...models import User

router = APIRouter()


@router.post("/stripe/create-intent")
def stripe_create_intent(
    data: schemas.StripeIntentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return PaymentService.create_stripe_intent(db, data.booking_id, data.amount, data.currency)


@router.post("/stripe/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature", "")
    return PaymentService.handle_stripe_webhook(db, payload, sig_header)


@router.post("/paypal/create-order")
def paypal_create_order(
    data: schemas.PayPalOrderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return PaymentService.create_paypal_order(db, data.booking_id, data.amount, data.currency)


@router.post("/paypal/capture")
def paypal_capture(
    data: schemas.PayPalCaptureRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return PaymentService.capture_paypal_order(db, data.order_id)


@router.post("/paypal/webhook")
async def paypal_webhook(request: Request, db: Session = Depends(get_db)):
    payload = await request.json()
    return {"status": "received"}


# ─── Discounts ───────────────────────────────────────────
@router.post("/discounts", response_model=schemas.DiscountResponse, status_code=201)
def create_discount(
    data: schemas.DiscountCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    return DiscountCRUD.create(db, data.model_dump())


@router.post("/discounts/validate", response_model=schemas.DiscountResponse)
def validate_discount(
    data: schemas.DiscountValidate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    discount = DiscountCRUD.get_by_code(db, data.code)
    if not discount:
        raise HTTPException(status_code=404, detail="Discount code not found")
    if discount.expires_at:
        exp = discount.expires_at
        if exp.tzinfo is not None:
            exp = exp.replace(tzinfo=None)
        if exp < datetime.utcnow():
            raise HTTPException(status_code=400, detail="Discount code expired")
    if discount.max_uses and discount.used_count >= discount.max_uses:
        raise HTTPException(status_code=400, detail="Discount usage limit reached")
    return discount

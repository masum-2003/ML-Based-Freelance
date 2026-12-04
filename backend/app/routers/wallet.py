import logging
import uuid

from fastapi import APIRouter, HTTPException, Query, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse

from app.core.config import settings
from app.core.dependencies import CurrentUser, DbDep
from app.repositories.wallet_repo import WalletRepository
from app.schemas.wallet import DepositRequest, WalletOut, WalletTransactionOut, WithdrawRequest

logger = logging.getLogger("creative_hut.wallet")

router = APIRouter(prefix="/wallet", tags=["wallet"])


@router.get("/", response_model=WalletOut)
def get_wallet(current_user: CurrentUser, db: DbDep) -> WalletOut:
    wallet = WalletRepository.get_or_create(db, current_user.id)
    return WalletOut.model_validate(wallet)


@router.get("/transactions", response_model=list[WalletTransactionOut])
def get_transactions(current_user: CurrentUser, db: DbDep) -> list[WalletTransactionOut]:
    wallet = WalletRepository.get_or_create(db, current_user.id)
    txns = WalletRepository.get_transactions(db, wallet.id)
    return [WalletTransactionOut.model_validate(t) for t in txns]


@router.post("/deposit/init")
def initiate_deposit(payload: DepositRequest, current_user: CurrentUser, db: DbDep):
    """Initiate an SSLCommerz sandbox payment session for wallet deposit."""
    import httpx

    if current_user.role == "freelancer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Freelancers cannot deposit funds directly. Your wallet is credited when a buyer pays for your work.",
        )

    if payload.amount < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The minimum deposit amount is 10 BDT.",
        )

    tran_id = f"WALLET_{current_user.id}_{uuid.uuid4().hex[:12]}"

    post_body = {
        "store_id": settings.SSLCOMMERZ_STORE_ID,
        "store_passwd": settings.SSLCOMMERZ_STORE_PASSWD,
        "total_amount": str(payload.amount),
        "currency": "BDT",
        "tran_id": tran_id,
        "success_url": f"{settings.BACKEND_URL}/wallet/payment/success",
        "fail_url": f"{settings.BACKEND_URL}/wallet/payment/fail",
        "cancel_url": f"{settings.BACKEND_URL}/wallet/payment/cancel",
        "emi_option": "0",
        "cus_name": current_user.name,
        "cus_email": current_user.email,
        "cus_phone": current_user.phone_number or "01700000000",
        "cus_add1": "Dhaka",
        "cus_city": "Dhaka",
        "cus_country": "Bangladesh",
        "shipping_method": "NO",
        "num_of_item": "1",
        "product_name": "Wallet Deposit",
        "product_category": "Digital",
        "product_profile": "general",
        "value_a": str(current_user.id),
        "value_b": str(payload.amount),
    }

    try:
        resp = httpx.post(settings.SSLCOMMERZ_INIT_URL, data=post_body, timeout=30)
        data = resp.json()
    except httpx.TimeoutException:
        logger.error("SSLCommerz API timed out")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The payment service is taking too long to respond. Please try again in a moment.",
        )
    except Exception as exc:
        logger.error("SSLCommerz connection error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="We couldn't connect to the payment service right now. Please try again in a few moments.",
        )

    if data.get("status") != "SUCCESS":
        reason = data.get("failedreason", "Unknown error")
        logger.error("SSLCommerz session init failed: %s — full response: %s", reason, data)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"The payment service could not process your request: {reason}. Please try again later or contact support.",
        )

    return {"gateway_url": data["GatewayPageURL"], "tran_id": tran_id}


@router.post("/payment/success")
async def payment_success(request: Request, db: DbDep):
    """SSLCommerz IPN success callback — credits wallet and redirects user."""
    form = await request.form()
    user_id = int(form.get("value_a", 0))
    amount = float(form.get("value_b", 0))
    tran_id = form.get("tran_id", "")

    if user_id and amount > 0:
        wallet = WalletRepository.get_or_create(db, user_id)
        WalletRepository.update_balance(db, wallet, amount)
        WalletRepository.add_transaction(
            db, wallet.id, amount, "deposit", description="SSLCommerz deposit", reference_id=str(tran_id)
        )

    frontend_url = settings.ALLOWED_ORIGINS[0] if settings.ALLOWED_ORIGINS else "http://localhost:5173"
    role = _role_prefix(db, user_id)
    return RedirectResponse(url=f"{frontend_url}/{role}/wallet?deposit=success", status_code=303)


@router.post("/payment/fail")
async def payment_fail(request: Request, db: DbDep):
    form = await request.form()
    user_id = int(form.get("value_a", 0))
    frontend_url = settings.ALLOWED_ORIGINS[0] if settings.ALLOWED_ORIGINS else "http://localhost:5173"
    role = _role_prefix(db, user_id)
    return RedirectResponse(url=f"{frontend_url}/{role}/wallet?deposit=failed", status_code=303)


@router.post("/payment/cancel")
async def payment_cancel(request: Request, db: DbDep):
    form = await request.form()
    user_id = int(form.get("value_a", 0))
    frontend_url = settings.ALLOWED_ORIGINS[0] if settings.ALLOWED_ORIGINS else "http://localhost:5173"
    role = _role_prefix(db, user_id)
    return RedirectResponse(url=f"{frontend_url}/{role}/wallet?deposit=cancelled", status_code=303)


@router.post("/withdraw")
def request_withdrawal(payload: WithdrawRequest, current_user: CurrentUser, db: DbDep):
    wallet = WalletRepository.get_or_create(db, current_user.id)
    if wallet.balance < payload.amount:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You don't have enough balance in your wallet for this withdrawal. Please deposit funds first.")

    WalletRepository.update_balance(db, wallet, -payload.amount)
    WalletRepository.add_transaction(
        db,
        wallet.id,
        -payload.amount,
        "withdrawal",
        description=f"Withdrawal via {payload.method}",
    )
    return {"detail": "Withdrawal request submitted", "new_balance": wallet.balance}


def _role_prefix(db, user_id: int) -> str:
    from app.repositories.user_repo import UserRepository
    user = UserRepository.get_by_id(db, user_id)
    if user is None:
        return "buyer"
    return user.role

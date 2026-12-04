from sqlalchemy.orm import Session

from app.models.wallet import Wallet, WalletTransaction


class WalletRepository:
    @staticmethod
    def get_by_user(db: Session, user_id: int) -> Wallet | None:
        return db.query(Wallet).filter(Wallet.user_id == user_id).first()

    @staticmethod
    def create(db: Session, user_id: int) -> Wallet:
        wallet = Wallet(user_id=user_id, balance=0.0)
        db.add(wallet)
        db.commit()
        db.refresh(wallet)
        return wallet

    @staticmethod
    def get_or_create(db: Session, user_id: int) -> Wallet:
        wallet = WalletRepository.get_by_user(db, user_id)
        if wallet is None:
            wallet = WalletRepository.create(db, user_id)
        return wallet

    @staticmethod
    def update_balance(db: Session, wallet: Wallet, amount: float) -> Wallet:
        wallet.balance = round(wallet.balance + amount, 2)
        db.commit()
        db.refresh(wallet)
        return wallet

    @staticmethod
    def add_transaction(
        db: Session,
        wallet_id: int,
        amount: float,
        transaction_type: str,
        description: str | None = None,
        reference_id: str | None = None,
    ) -> WalletTransaction:
        txn = WalletTransaction(
            wallet_id=wallet_id,
            amount=amount,
            transaction_type=transaction_type,
            description=description,
            reference_id=reference_id,
        )
        db.add(txn)
        db.commit()
        db.refresh(txn)
        return txn

    @staticmethod
    def get_transactions(db: Session, wallet_id: int) -> list[WalletTransaction]:
        return (
            db.query(WalletTransaction)
            .filter(WalletTransaction.wallet_id == wallet_id)
            .order_by(WalletTransaction.created_at.desc())
            .all()
        )

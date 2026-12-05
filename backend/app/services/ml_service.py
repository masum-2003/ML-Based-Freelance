from functools import cached_property

from sqlalchemy.orm import Session

from app.ml.cache import model_cache
from app.ml.fraud import FraudDetector
from app.ml.matching import MatchingEngine
from app.ml.proposal_ranking import ProposalRanker
from app.ml.report_analysis import ReportAnalyzer
from app.ml.snapshot import Snapshot, load_snapshot


class MLModels:
    """All models trained from one consistent snapshot; each is built on first use."""

    def __init__(self, snap: Snapshot) -> None:
        self.snap = snap

    @cached_property
    def matcher(self) -> MatchingEngine:
        return MatchingEngine(self.snap)

    @cached_property
    def fraud(self) -> FraudDetector:
        return FraudDetector(self.snap)

    @cached_property
    def report_analyzer(self) -> ReportAnalyzer:
        return ReportAnalyzer(self.snap, self.fraud)

    @cached_property
    def ranker(self) -> ProposalRanker:
        return ProposalRanker(self.snap, self.matcher, self.fraud)


class MLService:
    @staticmethod
    def models(db: Session) -> MLModels:
        return model_cache.get("models", lambda: MLModels(load_snapshot(db)))

    @staticmethod
    def invalidate() -> None:
        """Retrain on the next request (call after writes that change training data)."""
        model_cache.invalidate()

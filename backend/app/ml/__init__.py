"""
Machine-learning features for CreativeHut.

- matching.py          Job & talent recommender (TF-IDF content model + success history)
- fraud.py             Scam / fake-profile detection (XGBoost + Isolation Forest)
- proposal_ranking.py  Proposal success-probability predictor (logistic regression)

All models are trained in-process from a snapshot of the database and cached
for a short time (see cache.py). The datasets are small, so training takes
milliseconds; synthetic "prior" samples keep the models sensible until enough
real outcomes (accepted/rejected proposals, admin fraud verdicts) accumulate.
"""

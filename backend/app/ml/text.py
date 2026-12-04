"""Text helpers shared by the ML models: skill parsing, tokenizing, scam patterns."""

import re

from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS

_TOKEN_RE = re.compile(r"[a-z0-9][a-z0-9+#]*")

# Common spellings that should be treated as the same skill
SKILL_ALIASES: dict[str, str] = {
    "js": "javascript",
    "reactjs": "react",
    "react.js": "react",
    "node": "node.js",
    "nodejs": "node.js",
    "ts": "typescript",
    "py": "python",
    "ui/ux": "ui ux design",
    "ux": "ux design",
    "ui": "ui design",
    "fb ads": "facebook ads",
    "seo writing": "seo content writing",
    "copy writing": "copywriting",
    "adobe illustrator": "illustrator",
    "adobe photoshop": "photoshop",
}

# PostJob sends short category codes; seed data uses full names
CATEGORY_ALIASES: dict[str, str] = {
    "web": "web development",
    "design": "graphic design",
    "writing": "content writing",
    "video": "video editing",
    "digital marketing": "marketing",
}


def normalize_category(category: str | None) -> str:
    cat = (category or "").strip().lower()
    return CATEGORY_ALIASES.get(cat, cat)


def parse_skills(raw: str | None) -> list[str]:
    """Split a comma/semicolon/pipe separated skill string into normalized skills."""
    if not raw:
        return []
    skills: list[str] = []
    for part in re.split(r"[,;|\n]", raw):
        part = part.split(":")[0]  # drop a "Name:Level" suffix from the My Skills page
        skill = " ".join(part.strip().lower().split())
        if not skill:
            continue
        skill = SKILL_ALIASES.get(skill, skill)
        if skill not in skills:
            skills.append(skill)
    return skills


def tokenize(text: str | None) -> set[str]:
    """Lower-cased content words (stop words removed)."""
    if not text:
        return set()
    text = text.lower().replace("node.js", "nodejs").replace("react.js", "react")
    return {t for t in _TOKEN_RE.findall(text) if t not in ENGLISH_STOP_WORDS and len(t) > 1}


def soft_skill_overlap(required: list[str], skills: list[str], profile_tokens: set[str]) -> tuple[float, list[str], list[str]]:
    """
    Fraction of required skills a freelancer covers.

    A skill counts fully when it is listed in the freelancer's skills or all of
    its words appear in their profile/gigs; half when only some words appear
    (still reported as missing). Returns (score 0–1, matched, missing).
    """
    if not required:
        return 0.0, [], []
    have = set(skills)
    have_tokens = profile_tokens | {t for s in skills for t in tokenize(s)}

    credit = 0.0
    matched: list[str] = []
    missing: list[str] = []
    for skill in required:
        words = tokenize(skill)
        if skill in have or (words and words <= have_tokens):
            credit += 1.0
            matched.append(skill)
        else:
            if words & have_tokens:
                credit += 0.5
            missing.append(skill)
    return credit / len(required), matched, missing


# ── Fraud signals ─────────────────────────────────────────────────────────────

CONTACT_PATTERNS = [
    re.compile(r"(?:\+?88)?01[3-9]\d{8}"),                      # Bangladeshi mobile numbers
    re.compile(r"\+\d[\d\s-]{8,}\d"),                            # international phone numbers
    re.compile(r"[\w.+-]+@[\w-]+\.[a-z]{2,}", re.IGNORECASE),    # email addresses
    re.compile(r"\b(?:whats\s?app|telegram|viber|imo|skype|wechat|signal app)\b", re.IGNORECASE),
    re.compile(r"\b(?:t\.me|wa\.me)/\S+", re.IGNORECASE),
]

SCAM_PHRASES = [
    "advance payment", "pay in advance", "pay first", "payment first", "send money first",
    "pay outside", "outside the platform", "outside creativehut", "off platform", "off-platform",
    "registration fee", "joining fee", "security deposit",
    "guaranteed income", "100% guaranteed", "guaranteed result", "double your money",
    "investment opportunity", "easy money", "earn from home", "quick money",
    "crypto", "bitcoin", "usdt", "binance", "western union", "gift card",
    "bkash me", "nagad me", "send to my bkash", "personal bkash",
    "limited time offer", "act now", "urgent payment",
]


def count_contact_leaks(text: str | None) -> int:
    """Number of distinct contact details in the text (overlapping pattern matches count once)."""
    if not text:
        return 0
    spans = sorted(m.span() for p in CONTACT_PATTERNS for m in p.finditer(text))
    count, last_end = 0, -1
    for start, end in spans:
        if start >= last_end:
            count += 1
        last_end = max(last_end, end)
    return count


def find_scam_phrases(text: str | None) -> list[str]:
    if not text:
        return []
    lowered = text.lower()
    return [phrase for phrase in SCAM_PHRASES if phrase in lowered]

"""Current date/time in the business timezone (Seychelles by default).

Kept in one place so "today" means the same thing everywhere, and so tests
can patch it.
"""

from datetime import date, datetime
from zoneinfo import ZoneInfo

from app.core.config import get_settings


def now_local() -> datetime:
    return datetime.now(ZoneInfo(get_settings().timezone))


def today_local() -> date:
    return now_local().date()

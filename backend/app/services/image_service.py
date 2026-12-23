"""Car photos uploaded by staff.

Photos are stored in the database (car_images table, bytea), because the free
hosting plan has no disk that survives a restart. They are served at
/api/uploads/cars/<name>; that path is what cars.image and bookings.car_image hold.
"""

import re
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, exists, func
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import ValidationFailed
from app.core.logging import get_logger
from app.db import models

logger = get_logger("images")

URL_PREFIX = "/api/uploads/cars/"
# Only names this service creates: <32 hex chars>.<ext>
FILENAME_PATTERN = re.compile(r"^[0-9a-f]{32}\.(jpg|png|webp)$")
MEDIA_TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}
ALLOWED_TEXT = "Use a JPG, PNG or WebP photo."


def detect_image_type(data: bytes) -> str | None:
    """Real file type from the first bytes. The client's filename and content type are ignored."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def is_uploaded(path: str) -> bool:
    return path.startswith(URL_PREFIX)


def _in_use():
    """SQL condition: some car or booking shows this photo."""
    url = func.concat(URL_PREFIX, models.CarImage.name)
    return exists().where(models.Car.image == url) | exists().where(models.Booking.car_image == url)


class ImageService:
    def __init__(self, db: Session, settings: Settings):
        self.db = db
        self.max_bytes = settings.max_image_upload_mb * 1024 * 1024
        self.max_mb = settings.max_image_upload_mb

    def save_car_image(self, data: bytes) -> str:
        if not data:
            raise ValidationFailed("The file is empty.", [{"field": "file", "message": "Empty file"}])
        if len(data) > self.max_bytes:
            raise ValidationFailed(
                f"The photo is larger than {self.max_mb} MB.", [{"field": "file", "message": "Too large"}]
            )
        ext = detect_image_type(data)
        if ext is None:
            raise ValidationFailed(ALLOWED_TEXT, [{"field": "file", "message": "Not a JPG, PNG or WebP image"}])

        name = f"{uuid.uuid4().hex}.{ext}"
        self.db.add(models.CarImage(name=name, content_type=MEDIA_TYPES[ext], data=data, size_bytes=len(data)))
        self.db.commit()
        logger.info("Saved car photo %s (%d KB)", name, len(data) // 1024)
        return URL_PREFIX + name

    def get(self, filename: str) -> models.CarImage | None:
        """The photo behind /api/uploads/cars/<filename>, or None. Strict name check first."""
        if not FILENAME_PATTERN.match(filename):
            return None
        return self.db.get(models.CarImage, filename)

    def require_exists(self, path: str) -> None:
        """A car may only point at a photo that was really uploaded."""
        if self.get(path.removeprefix(URL_PREFIX)) is None:
            raise ValidationFailed(
                "That photo was not found. Please upload it again.", [{"field": "image", "message": "Unknown photo"}]
            )

    def delete_if_unused(self, path: str) -> None:
        """Remove an uploaded photo once no car and no booking shows it.
        Runs in the caller's transaction (the caller commits)."""
        if not is_uploaded(path):
            return
        name = path.removeprefix(URL_PREFIX)
        result = self.db.execute(delete(models.CarImage).where(models.CarImage.name == name, ~_in_use()))
        if result.rowcount:
            logger.info("Deleted unused car photo %s", name)

    def purge_orphans(self, older_than: timedelta) -> int:
        """Photos uploaded but never saved on a car (form abandoned). The caller commits."""
        cutoff = datetime.now(timezone.utc) - older_than
        result = self.db.execute(
            delete(models.CarImage).where(models.CarImage.created_at < cutoff, ~_in_use())
        )
        return result.rowcount

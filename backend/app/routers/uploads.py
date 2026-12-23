from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.responses import Response

from app.core.exceptions import NotFound
from app.dependencies import get_image_service, require
from app.repositories.admins_repo import AdminRecord
from app.services.image_service import ImageService

router = APIRouter(tags=["uploads"])

ImagesDep = Annotated[ImageService, Depends(get_image_service)]


@router.post("/admin/uploads/car-image")
async def upload_car_image(
    images: ImagesDep,
    _: Annotated[AdminRecord, Depends(require("cars:write"))],
    file: Annotated[UploadFile, File(description="JPG, PNG or WebP photo")],
) -> dict:
    """Saves a car photo and returns its path, to put in the car's `image` field."""
    data = await file.read(images.max_bytes + 1)  # never read more than the limit
    return {"path": images.save_car_image(data)}


@router.get("/uploads/cars/{filename}", include_in_schema=False)
def get_car_image(filename: str, images: ImagesDep):
    """Public: uploaded car photos are shown on the website."""
    image = images.get(filename)
    if image is None:
        raise NotFound("Image not found.")
    # A name is never reused, so browsers may cache the photo for good.
    return Response(
        content=image.data,
        media_type=image.content_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"},
    )

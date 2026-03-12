import uuid
from fastapi import APIRouter, UploadFile, File, Form, HTTPException

router = APIRouter()


@router.post("")
async def analyze_image(
    image: UploadFile = File(...),
    image_id: str = Form(default=""),
):
    from app.main import pipeline

    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(400, "File must be an image")

    image_bytes = await image.read()
    if len(image_bytes) == 0:
        raise HTTPException(400, "Empty file")

    if not image_id:
        image_id = str(uuid.uuid4())

    result = pipeline.analyze(image_bytes, image_id)
    return result

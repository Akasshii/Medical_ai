from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
async def health():
    from app.main import pipeline

    return {
        "status": "ok",
        "models_loaded": pipeline is not None,
    }

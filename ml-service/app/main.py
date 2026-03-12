from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.config import Settings
from app.models.type_classifier import TypeClassifier
from app.models.chest_pathology import ChestPathologyDetector
from app.models.bone_pathology import BonePathologyDetector
from app.services.pipeline import AnalysisPipeline
from app.routers import analysis, health

pipeline: AnalysisPipeline | None = None

logger = logging.getLogger("ml-service")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Загрузка моделей при старте, освобождение при остановке."""
    global pipeline
    settings = Settings()

    logging.basicConfig(level=settings.log_level.upper())
    logger.info("Loading models...")

    type_clf = TypeClassifier(settings)
    logger.info("TypeClassifier loaded")

    chest_det = ChestPathologyDetector(settings)
    logger.info("ChestPathologyDetector loaded")

    bone_det = BonePathologyDetector(settings)
    logger.info("BonePathologyDetector loaded")

    pipeline = AnalysisPipeline(type_clf, chest_det, bone_det)
    logger.info("All models loaded, pipeline ready")

    yield

    del pipeline
    logger.info("Pipeline shutdown")


app = FastAPI(
    title="Medical AI ML Service",
    version="1.0.0",
    lifespan=lifespan,
)
app.include_router(health.router, tags=["health"])
app.include_router(analysis.router, prefix="/analyze", tags=["analysis"])

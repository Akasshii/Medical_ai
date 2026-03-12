import time
import io
import base64
import numpy as np
import cv2
from PIL import Image
from app.models.type_classifier import TypeClassifier
from app.models.chest_pathology import ChestPathologyDetector
from app.models.bone_pathology import BonePathologyDetector

# "No Finding" и "Support Devices" — не патологии, не создавать findings
_IGNORE_LABELS = {"No Finding", "Support Devices"}

_SEVERITY_MAP = {
    "Pneumonia": "high",
    "Pneumothorax": "high",
    "Fracture": "high",
    "Edema": "high",
    "Cardiomegaly": "medium",
    "Pleural Effusion": "medium",
    "Consolidation": "medium",
    "Lung Lesion": "medium",
    "Lung Opacity": "medium",
    "Atelectasis": "low",
    "Enlarged Cardiomediastinum": "low",
    "Pleural Other": "low",
}


class AnalysisPipeline:
    def __init__(
        self,
        type_clf: TypeClassifier,
        chest_det: ChestPathologyDetector,
        bone_det: BonePathologyDetector,
    ):
        self.type_classifier = type_clf
        self.chest_detector = chest_det
        self.bone_detector = bone_det

    def analyze(self, image_bytes: bytes, image_id: str) -> dict:
        start = time.time()

        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # 1. Классификация типа снимка
        image_type, type_conf = self.type_classifier.predict(image)

        result = {
            "image_id": image_id,
            "image_type": image_type,
            "type_confidence": round(type_conf, 4),
            "classifications": [],
            "overall_classification": "normal",
            "heatmap_base64": None,
            "bone_result": None,
            "findings": [],
            "processing_time_ms": 0,
            "model_versions": {
                "type_classifier": "v1.0",
                "chest_pathology": "v1.0",
                "bone_pathology": "v1.0",
            },
        }

        if image_type == "chest":
            self._analyze_chest(image, result)
        elif image_type == "bone":
            self._analyze_bone(image, result)

        result["processing_time_ms"] = int((time.time() - start) * 1000)
        return result

    def _analyze_chest(self, image: Image.Image, result: dict):
        classifications = self.chest_detector.predict(image)
        result["classifications"] = classifications

        # Патологии выше индивидуального порога (кроме No Finding / Support Devices)
        positive = [
            c for c in classifications
            if c["detected"] and c["label"] not in _IGNORE_LABELS
        ]
        result["overall_classification"] = "pathology" if positive else "normal"

        if positive:
            # Grad-CAM для топ-патологии
            top = max(positive, key=lambda c: c["confidence"])
            top_idx = next(
                i for i, (en, _) in enumerate(self.chest_detector.PATHOLOGIES)
                if en == top["label"]
            )
            heatmap = self.chest_detector.generate_gradcam(image, top_idx)
            heatmap_overlay = self._create_heatmap_overlay(image, heatmap)
            result["heatmap_base64"] = self._numpy_to_base64(heatmap_overlay)

            result["findings"] = self._generate_chest_findings(positive)

    def _analyze_bone(self, image: Image.Image, result: dict):
        bone_result = self.bone_detector.predict(image)
        result["bone_result"] = bone_result
        result["overall_classification"] = (
            "pathology" if bone_result["is_abnormal"] else "normal"
        )

        if bone_result["is_abnormal"]:
            heatmap = self.bone_detector.generate_gradcam(image)
            heatmap_overlay = self._create_heatmap_overlay(image, heatmap)
            result["heatmap_base64"] = self._numpy_to_base64(heatmap_overlay)

            result["findings"] = [{
                "type": "bone_abnormality",
                "typeRu": "Аномалия кости",
                "confidence": bone_result["pathology_confidence"],
                "severity": (
                    "high" if bone_result["pathology_confidence"] > 0.8 else "medium"
                ),
                "description": (
                    f"Обнаружена патология: {bone_result['body_part_ru']} "
                    f"(уверенность {bone_result['pathology_confidence']:.1%})"
                ),
            }]

    def _create_heatmap_overlay(
        self, image: Image.Image, heatmap: np.ndarray
    ) -> np.ndarray:
        """Наложить jet-colormap heatmap на изображение с alpha=0.4."""
        size = heatmap.shape[:2][::-1]  # (W, H)
        img_array = np.array(image.resize(size))
        heatmap_uint8 = (heatmap * 255).astype(np.uint8)
        heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
        heatmap_color = cv2.cvtColor(heatmap_color, cv2.COLOR_BGR2RGB)
        overlay = (img_array * 0.6 + heatmap_color * 0.4).astype(np.uint8)
        return overlay

    @staticmethod
    def _generate_chest_findings(positive_classifications: list[dict]) -> list[dict]:
        findings = []
        for cls in positive_classifications:
            findings.append({
                "type": cls["label"],
                "typeRu": cls["labelRu"],
                "confidence": cls["confidence"],
                "severity": _SEVERITY_MAP.get(cls["label"], "low"),
                "description": (
                    f"Обнаружены признаки: {cls['labelRu']} "
                    f"(уверенность {cls['confidence']:.1%})"
                ),
            })
        return sorted(findings, key=lambda f: f["confidence"], reverse=True)

    @staticmethod
    def _numpy_to_base64(img_array: np.ndarray) -> str:
        img = Image.fromarray(img_array)
        buffer = io.BytesIO()
        img.save(buffer, format="PNG")
        return base64.b64encode(buffer.getvalue()).decode("utf-8")

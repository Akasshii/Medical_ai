import json
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import models, transforms
from PIL import Image
from app.utils.gradcam import GradCAM


class BonePathologyModel(nn.Module):
    """Multi-task DenseNet169: body part (7 cls) + pathology (binary)."""

    def __init__(self, num_body_parts=7):
        super().__init__()
        backbone = models.densenet169(weights=None)
        self.features = backbone.features
        self.pool = nn.AdaptiveAvgPool2d(1)
        num_features = 1664
        self.body_part_head = nn.Sequential(
            nn.Linear(num_features, 512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, num_body_parts),
        )
        self.pathology_head = nn.Sequential(
            nn.Linear(num_features, 256),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(256, 1),
        )

    def forward(self, x):
        features = F.relu(self.features(x))
        pooled = self.pool(features).flatten(1)
        return self.body_part_head(pooled), self.pathology_head(pooled)


class BonePathologyDetector:
    BODY_PARTS = [
        ("elbow", "Локоть"),
        ("finger", "Палец"),
        ("forearm", "Предплечье"),
        ("hand", "Кисть"),
        ("humerus", "Плечевая кость"),
        ("shoulder", "Плечо"),
        ("wrist", "Запястье"),
    ]

    def __init__(self, settings):
        self.device = torch.device(settings.device)

        # Загрузить конфиг модели
        config_path = f"{settings.model_dir}/bone_config.json"
        with open(config_path) as f:
            self.config = json.load(f)
        self.threshold = self.config.get("pathology_threshold", 0.5)

        self.model = BonePathologyModel(num_body_parts=7)
        state_dict = torch.load(
            f"{settings.model_dir}/{settings.bone_pathology_path}",
            map_location=self.device,
        )
        self.model.load_state_dict(state_dict)
        self.model.to(self.device)
        self.model.eval()

        # Grad-CAM на последний dense block
        self.gradcam = GradCAM(self.model, target_layer=self.model.features.denseblock4)

        # Image size 512 (НЕ 320 как в PLAN.md)
        self.transform = transforms.Compose([
            transforms.Resize((512, 512)),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def predict(self, image: Image.Image) -> dict:
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        with torch.no_grad():
            body_part_out, pathology_out = self.model(tensor)
            body_part_probs = torch.softmax(body_part_out, dim=1)[0]
            pathology_prob = torch.sigmoid(pathology_out)[0, 0].item()

        bp_idx = body_part_probs.argmax().item()
        bp_en, bp_ru = self.BODY_PARTS[bp_idx]

        return {
            "body_part": bp_en,
            "body_part_ru": bp_ru,
            "body_part_confidence": round(body_part_probs[bp_idx].item(), 4),
            "pathology_confidence": round(pathology_prob, 4),
            "is_abnormal": pathology_prob > self.threshold,
        }

    def generate_gradcam(self, image: Image.Image) -> np.ndarray:
        """Grad-CAM от pathology head. Возвращает heatmap (H, W) [0, 1]."""
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        tensor.requires_grad_(False)

        self.model.eval()
        # Включаем градиенты для forward pass
        body_part_out, pathology_out = self.model(tensor)
        self.model.zero_grad()
        pathology_out[0, 0].backward()
        return self.gradcam.compute(input_shape=tensor.shape[2:])

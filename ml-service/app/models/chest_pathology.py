import json
import numpy as np
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image
from app.utils.gradcam import GradCAM


class ChestPathologyDetector:
    PATHOLOGIES = [
        ("Atelectasis", "Ателектаз"),
        ("Cardiomegaly", "Кардиомегалия"),
        ("Consolidation", "Консолидация"),
        ("Edema", "Отёк лёгких"),
        ("Enlarged Cardiomediastinum", "Расширение средостения"),
        ("Fracture", "Перелом"),
        ("Lung Lesion", "Образование в лёгком"),
        ("Lung Opacity", "Затемнение в лёгком"),
        ("No Finding", "Норма"),
        ("Pleural Effusion", "Плевральный выпот"),
        ("Pleural Other", "Другая патология плевры"),
        ("Pneumonia", "Пневмония"),
        ("Pneumothorax", "Пневмоторакс"),
        ("Support Devices", "Медицинские устройства"),
    ]

    def __init__(self, settings):
        self.device = torch.device(settings.device)

        # Загрузить индивидуальные пороги из JSON
        thresholds_path = f"{settings.model_dir}/optimal_thresholds.json"
        with open(thresholds_path) as f:
            self.thresholds = json.load(f)

        self.model = models.densenet121(weights=None)
        self.model.classifier = nn.Sequential(nn.Dropout(0.3), nn.Linear(1024, 14))
        state_dict = torch.load(
            f"{settings.model_dir}/{settings.chest_pathology_path}",
            map_location=self.device,
        )
        self.model.load_state_dict(state_dict)
        self.model.to(self.device)
        self.model.eval()

        # Grad-CAM на последний conv layer DenseNet121
        self.gradcam = GradCAM(self.model, target_layer=self.model.features.denseblock4)

        # Image size 512 (НЕ 224 как в PLAN.md)
        self.transform = transforms.Compose([
            transforms.Resize(548),
            transforms.CenterCrop(512),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def get_threshold(self, label: str) -> float:
        return self.thresholds.get(label, 0.5)

    def predict(self, image: Image.Image) -> list[dict]:
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        with torch.no_grad():
            output = self.model(tensor)
            probs = torch.sigmoid(output)[0]

        results = []
        for i, (en_name, ru_name) in enumerate(self.PATHOLOGIES):
            conf = probs[i].item()
            threshold = self.get_threshold(en_name)
            results.append({
                "label": en_name,
                "labelRu": ru_name,
                "confidence": round(conf, 4),
                "threshold": round(threshold, 4),
                "detected": conf > threshold,
            })
        return results

    def generate_gradcam(self, image: Image.Image, class_idx: int) -> np.ndarray:
        """Возвращает heatmap numpy array (H, W) в диапазоне [0, 1]."""
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        return self.gradcam(tensor, class_idx)

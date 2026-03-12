import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image


class TypeClassifier:
    CLASS_NAMES = ["chest", "bone"]

    def __init__(self, settings):
        self.device = torch.device(settings.device)
        self.model = models.resnet50(weights=None)
        self.model.fc = nn.Sequential(nn.Dropout(0.3), nn.Linear(2048, 2))
        state_dict = torch.load(
            f"{settings.model_dir}/{settings.type_classifier_path}",
            map_location=self.device,
        )
        self.model.load_state_dict(state_dict)
        self.model.to(self.device)
        self.model.eval()

        self.transform = transforms.Compose([
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        ])

    def predict(self, image: Image.Image) -> tuple[str, float]:
        tensor = self.transform(image).unsqueeze(0).to(self.device)
        with torch.no_grad():
            output = self.model(tensor)
            probs = torch.softmax(output, dim=1)[0]
        idx = probs.argmax().item()
        return self.CLASS_NAMES[idx], probs[idx].item()

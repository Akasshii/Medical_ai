import torch
import torch.nn.functional as F
import numpy as np


class GradCAM:
    """Grad-CAM: Visual Explanations from Deep Networks (Selvaraju et al. 2017)."""

    def __init__(self, model, target_layer):
        self.model = model
        self.gradients = None
        self.activations = None

        target_layer.register_forward_hook(self._save_activation)
        target_layer.register_full_backward_hook(self._save_gradient)

    def _save_activation(self, module, input, output):
        self.activations = output.detach()

    def _save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0].detach()

    def __call__(self, input_tensor: torch.Tensor, class_idx: int) -> np.ndarray:
        """
        Генерирует Grad-CAM heatmap для классификационной модели.
        Returns: numpy array (H, W) в диапазоне [0, 1].
        """
        self.model.eval()
        input_tensor.requires_grad_(True)
        output = self.model(input_tensor)

        self.model.zero_grad()
        target = output[0, class_idx]
        target.backward()

        return self._compute_cam(input_tensor.shape[2:])

    def compute(self, input_shape: tuple) -> np.ndarray:
        """
        Вычисляет heatmap после уже выполненного backward pass.
        Используется для bone_pathology (multi-task модель с ручным backward).
        """
        return self._compute_cam(input_shape)

    def _compute_cam(self, input_shape: tuple) -> np.ndarray:
        # Глобальное усреднение градиентов → веса для каждого канала
        weights = self.gradients.mean(dim=[2, 3], keepdim=True)  # (1, C, 1, 1)

        # Взвешенная сумма activation maps
        cam = (weights * self.activations).sum(dim=1, keepdim=True)  # (1, 1, H, W)
        cam = F.relu(cam)  # Только положительное влияние

        # Нормализация в [0, 1]
        cam = cam.squeeze()
        cam = cam - cam.min()
        if cam.max() > 0:
            cam = cam / cam.max()

        # Ресайз до размера входного изображения
        cam = F.interpolate(
            cam.unsqueeze(0).unsqueeze(0),
            size=input_shape,
            mode="bilinear",
            align_corners=False,
        ).squeeze().cpu().numpy()

        return cam

"""Хелперы для логирования в TensorBoard и сохранения артефактов обучения."""

import os
import json
import numpy as np
import matplotlib.pyplot as plt
from torch.utils.tensorboard import SummaryWriter
from datetime import datetime


def create_writer(experiment_name: str, base_dir: str = "/kaggle/working/training_artifacts") -> SummaryWriter:
    """Создать TensorBoard writer с уникальным run name."""
    log_dir = os.path.join(base_dir, experiment_name, "tensorboard_logs",
                           datetime.now().strftime("%Y%m%d_%H%M%S"))
    os.makedirs(log_dir, exist_ok=True)
    return SummaryWriter(log_dir=log_dir)


def log_training_step(writer: SummaryWriter, epoch: int,
                      train_loss: float, val_loss: float,
                      val_metrics: dict, lr: float):
    """Логировать метрики одной эпохи."""
    writer.add_scalars("Loss", {"train": train_loss, "val": val_loss}, epoch)
    for name, value in val_metrics.items():
        writer.add_scalar(f"Metrics/{name}", value, epoch)
    writer.add_scalar("LearningRate", lr, epoch)


def log_images(writer: SummaryWriter, tag: str, images: np.ndarray, step: int):
    """Логировать batch изображений (N, H, W, C) в TensorBoard."""
    import torch
    images_tensor = images.transpose(0, 3, 1, 2) / 255.0
    writer.add_images(tag, torch.from_numpy(images_tensor).float(), step)


def log_confusion_matrix(writer: SummaryWriter, cm: np.ndarray,
                         class_names: list, step: int):
    """Логировать confusion matrix как figure в TensorBoard."""
    fig = plot_confusion_matrix_figure(cm, class_names)
    writer.add_figure("ConfusionMatrix", fig, step)


def log_pr_curve(writer: SummaryWriter, tag: str,
                 y_true: np.ndarray, y_scores: np.ndarray, step: int):
    """Логировать Precision-Recall кривую."""
    import torch
    writer.add_pr_curve(tag, torch.from_numpy(y_true.astype(np.int32)),
                        torch.from_numpy(y_scores.astype(np.float32)), step)


def log_model_graph(writer: SummaryWriter, model, input_tensor):
    """Логировать граф модели."""
    writer.add_graph(model, input_tensor)


def log_hparams(writer: SummaryWriter, hparams: dict, metrics: dict):
    """Логировать гиперпараметры и финальные метрики."""
    writer.add_hparams(hparams, metrics)


def save_plot(fig: plt.Figure, experiment_name: str, filename: str,
              base_dir: str = "/kaggle/working/training_artifacts", dpi: int = 150):
    """Сохранить matplotlib figure как PNG."""
    plots_dir = os.path.join(base_dir, experiment_name, "plots")
    os.makedirs(plots_dir, exist_ok=True)
    path = os.path.join(plots_dir, filename)
    fig.savefig(path, dpi=dpi, bbox_inches='tight', facecolor='white')
    plt.close(fig)
    print(f"Saved: {path}")
    return path


def save_metrics(metrics: dict, experiment_name: str, filename: str,
                 base_dir: str = "/kaggle/working/training_artifacts"):
    """Сохранить словарь метрик как JSON."""
    metrics_dir = os.path.join(base_dir, experiment_name, "metrics")
    os.makedirs(metrics_dir, exist_ok=True)
    path = os.path.join(metrics_dir, filename)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(metrics, f, indent=2, ensure_ascii=False)
    print(f"Saved: {path}")
    return path


def save_model(model_state_dict, experiment_name: str, filename: str,
               base_dir: str = "/kaggle/working/training_artifacts"):
    """Сохранить веса модели."""
    import torch
    model_dir = os.path.join(base_dir, experiment_name, "model")
    os.makedirs(model_dir, exist_ok=True)
    path = os.path.join(model_dir, filename)
    torch.save(model_state_dict, path)
    print(f"Saved: {path}")
    return path


def plot_confusion_matrix_figure(cm, class_names):
    """Создать matplotlib figure с confusion matrix."""
    fig, ax = plt.subplots(figsize=(8, 6))
    im = ax.imshow(cm, interpolation='nearest', cmap=plt.cm.Blues)
    ax.figure.colorbar(im, ax=ax)
    ax.set(xticks=range(len(class_names)), yticks=range(len(class_names)),
           xticklabels=class_names, yticklabels=class_names,
           ylabel='True label', xlabel='Predicted label',
           title='Confusion Matrix')
    plt.setp(ax.get_xticklabels(), rotation=45, ha="right")
    thresh = cm.max() / 2.0
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            ax.text(j, i, format(cm[i, j], 'd'),
                    ha="center", va="center",
                    color="white" if cm[i, j] > thresh else "black")
    fig.tight_layout()
    return fig


def plot_roc_curve(fpr, tpr, auc_score, title="ROC Curve"):
    """Создать ROC-кривую."""
    fig, ax = plt.subplots(figsize=(8, 6))
    ax.plot(fpr, tpr, color='#1890ff', lw=2, label=f'AUC = {auc_score:.4f}')
    ax.plot([0, 1], [0, 1], 'k--', lw=1, alpha=0.5)
    ax.set_xlim([0.0, 1.0])
    ax.set_ylim([0.0, 1.05])
    ax.set_xlabel('False Positive Rate', fontsize=12)
    ax.set_ylabel('True Positive Rate', fontsize=12)
    ax.set_title(title, fontsize=14)
    ax.legend(loc="lower right", fontsize=12)
    ax.grid(True, alpha=0.3)
    fig.tight_layout()
    return fig


def plot_training_curves(train_losses, val_losses, val_metrics_dict, metric_name="Accuracy"):
    """Создать графики обучения: loss + метрика."""
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))

    epochs = range(1, len(train_losses) + 1)

    ax1.plot(epochs, train_losses, 'b-', label='Train Loss', linewidth=2)
    ax1.plot(epochs, val_losses, 'r-', label='Val Loss', linewidth=2)
    ax1.set_title('Training & Validation Loss', fontsize=14)
    ax1.set_xlabel('Epoch')
    ax1.set_ylabel('Loss')
    ax1.legend()
    ax1.grid(True, alpha=0.3)

    ax2.plot(epochs, val_metrics_dict, 'g-', linewidth=2)
    ax2.set_title(f'Validation {metric_name}', fontsize=14)
    ax2.set_xlabel('Epoch')
    ax2.set_ylabel(metric_name)
    ax2.grid(True, alpha=0.3)

    fig.tight_layout()
    return fig

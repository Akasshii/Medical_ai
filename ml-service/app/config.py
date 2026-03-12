from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_dir: str = "./model_weights"
    device: str = "cpu"
    type_classifier_path: str = "type_classifier.pth"
    chest_pathology_path: str = "chest_pathology.pth"
    bone_pathology_path: str = "bone_pathology.pth"
    log_level: str = "info"

    model_config = {"env_prefix": "ML_", "protected_namespaces": ()}

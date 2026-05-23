import json
from pathlib import Path
import torch
from fastapi import HTTPException
from app.config import settings
from app.models.cnn import CivicIssueCNN
from app.preprocessing.images import image_to_tensor, load_image


class ImageClassifier:
    def __init__(self, model_dir: Path):
        self.model_path = model_dir / "image_classifier.pt"
        self.classes_path = model_dir / "classes.json"
        self.model = None
        self.classes: list[str] = []
        self.metrics: dict = {}
        metrics_path = model_dir / "image_classifier_metrics.json"
        if metrics_path.exists():
            self.metrics = json.loads(metrics_path.read_text())
        if self.model_path.exists() and self.classes_path.exists():
            self.classes = json.loads(self.classes_path.read_text())
            self.model = CivicIssueCNN(num_classes=len(self.classes))
            state = torch.load(self.model_path, map_location="cpu")
            self.model.load_state_dict(state)
            self.model.eval()

    @property
    def ready(self) -> bool:
        return self.model is not None and bool(self.classes)

    def predict_path(self, path: str) -> dict:
        if not self.ready:
            raise HTTPException(status_code=503, detail="Image classifier is not trained. Run train_classifier.py with a local dataset.")
        image = load_image(path)
        tensor = image_to_tensor(image, settings.image_size)
        with torch.no_grad():
            logits = self.model(tensor)
            probs = torch.softmax(logits, dim=1).squeeze(0)
        best = int(torch.argmax(probs))
        return {
            "category": self.classes[best],
            "confidence": float(probs[best]),
            "probabilities": {label: float(probs[idx]) for idx, label in enumerate(self.classes)},
            "model_metrics": self.metrics,
        }

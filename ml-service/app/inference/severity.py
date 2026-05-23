from pathlib import Path
import joblib
import numpy as np
from scipy.sparse import hstack
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import MaxAbsScaler
from sklearn.pipeline import Pipeline

SEVERITY_CLASSES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]

KEYWORD_WEIGHTS = {
    "LOW": {"minor", "small", "slow", "side", "alley", "occasional"},
    "MEDIUM": {"overflowing", "blocked", "leaking", "unclean", "damaged", "unsafe"},
    "HIGH": {"main road", "school", "hospital", "traffic", "flooding", "accident", "dark", "sewage", "smell"},
    "CRITICAL": {"injury", "fatal", "electrocution", "collapse", "open drain", "major accident", "emergency", "fire", "contamination"},
}

CATEGORY_BASELINE = {
    "POTHOLE": 1.2,
    "GARBAGE": 0.7,
    "WATER_LEAKAGE": 1.1,
    "BROKEN_STREETLIGHT": 0.9,
    "DRAINAGE": 1.3,
    "OTHER": 0.6,
}


def keyword_score(text: str) -> dict[str, float]:
    value = text.lower()
    scores = {label: 0.0 for label in SEVERITY_CLASSES}
    for label, terms in KEYWORD_WEIGHTS.items():
        scores[label] = sum(1.0 for term in terms if term in value)
    return scores


def heuristic_severity(title: str, description: str, category: str, complaint_density: int, duplicate_confidence: float = 0.0) -> dict:
    text = f"{title} {description}"
    scores = keyword_score(text)
    base = CATEGORY_BASELINE.get(category, 0.6)
    density_boost = min(2.0, complaint_density / 4)
    duplicate_boost = 0.7 if duplicate_confidence >= 0.72 else 0.0
    risk = base + density_boost + duplicate_boost + (0.45 * scores["MEDIUM"]) + (0.8 * scores["HIGH"]) + (1.35 * scores["CRITICAL"]) - (0.2 * scores["LOW"])
    if risk >= 4.1:
        label = "CRITICAL"
    elif risk >= 2.8:
        label = "HIGH"
    elif risk >= 1.45:
        label = "MEDIUM"
    else:
        label = "LOW"
    confidence = float(np.clip(0.48 + abs(risk - {"LOW": 0.8, "MEDIUM": 1.8, "HIGH": 3.25, "CRITICAL": 4.75}[label]) / 5, 0.5, 0.93))
    return {
        "severity": label,
        "confidence": confidence,
        "risk_score": float(risk),
        "signals": {
            "keyword_scores": scores,
            "category_baseline": base,
            "nearby_density": complaint_density,
            "duplicate_confidence": duplicate_confidence,
        },
    }


class NumericRiskFeatures(BaseEstimator, TransformerMixin):
    def fit(self, rows, y=None):
        return self

    def transform(self, rows):
        features = []
        for row in rows:
            text, category, density = row
            scores = keyword_score(text)
            features.append(
                [
                    CATEGORY_BASELINE.get(category, 0.6),
                    float(density),
                    scores["LOW"],
                    scores["MEDIUM"],
                    scores["HIGH"],
                    scores["CRITICAL"],
                    len(text.split()),
                ]
            )
        return np.asarray(features, dtype=float)


class SeverityFeatureUnion(BaseEstimator, TransformerMixin):
    def __init__(self):
        self.text = TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)
        self.numeric = Pipeline([("features", NumericRiskFeatures()), ("scale", MaxAbsScaler())])

    def fit(self, rows, y=None):
        texts = [self._row_text(row) for row in rows]
        self.text.fit(texts, y)
        self.numeric.fit(rows, y)
        return self

    def transform(self, rows):
        texts = [self._row_text(row) for row in rows]
        return hstack([self.text.transform(texts), self.numeric.transform(rows)])

    @staticmethod
    def _row_text(row):
        text, category, density = row
        return f"{text} category_{category} density_bucket_{min(int(density), 10)}"


def train_seed_severity_model(output_dir: Path):
    samples = [
        ("small pothole side lane low traffic", "POTHOLE", 1, "LOW"),
        ("minor road edge crack no traffic impact", "POTHOLE", 0, "LOW"),
        ("garbage bag left beside bin residential street", "GARBAGE", 1, "LOW"),
        ("garbage bin overflowing near school", "GARBAGE", 4, "MEDIUM"),
        ("streetlight flickering in quiet lane", "BROKEN_STREETLIGHT", 2, "MEDIUM"),
        ("water leakage flooding main road", "WATER_LEAKAGE", 8, "HIGH"),
        ("open drainage causing sewage overflow hospital", "DRAINAGE", 10, "CRITICAL"),
        ("streetlight not working dark intersection", "BROKEN_STREETLIGHT", 5, "HIGH"),
        ("minor garbage pile residential alley", "GARBAGE", 2, "LOW"),
        ("large pothole multiple accidents highway", "POTHOLE", 9, "CRITICAL"),
        ("exposed electrical streetlight wire near children", "BROKEN_STREETLIGHT", 8, "CRITICAL"),
        ("water contamination suspected after pipe burst", "WATER_LEAKAGE", 9, "CRITICAL"),
        ("blocked drain water entering homes", "DRAINAGE", 7, "HIGH"),
        ("drain blocked mosquito smell", "DRAINAGE", 6, "HIGH"),
        ("water seepage on footpath", "WATER_LEAKAGE", 3, "MEDIUM"),
    ]
    rows = [(text, category, density) for text, category, density, _label in samples]
    labels = [label for *_rest, label in samples]
    model = Pipeline(
        [
            ("features", SeverityFeatureUnion()),
            ("clf", LogisticRegression(max_iter=500, class_weight="balanced")),
        ]
    )
    model.fit(rows, labels)
    output_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, output_dir / "severity_model.joblib")
    return model


class SeverityPredictor:
    def __init__(self, model_dir: Path):
        model_path = model_dir / "severity_model.joblib"
        if model_path.exists():
            self.model = joblib.load(model_path)
            if not self._is_current_model(self.model):
                self.model = train_seed_severity_model(model_dir)
        else:
            self.model = train_seed_severity_model(model_dir)

    @staticmethod
    def _is_current_model(model) -> bool:
        steps = getattr(model, "named_steps", {})
        return "features" in steps and isinstance(steps["features"], SeverityFeatureUnion)

    def predict(self, title: str, description: str, category: str, complaint_density: int, duplicate_confidence: float = 0.0) -> dict:
        text = f"{title} {description}"
        heuristic = heuristic_severity(title, description, category, complaint_density, duplicate_confidence)
        probabilities = self.model.predict_proba([(text, category, complaint_density)])[0]
        labels = list(self.model.classes_)
        model_best = int(np.argmax(probabilities))
        model_label = labels[model_best]
        model_confidence = float(probabilities[model_best])
        final_label = model_label
        final_confidence = model_confidence
        if heuristic["severity"] != model_label and heuristic["confidence"] >= 0.72:
            final_label = heuristic["severity"]
            final_confidence = float(np.clip((heuristic["confidence"] + model_confidence) / 2, 0.5, 0.95))
        return {
            "severity": final_label,
            "confidence": final_confidence,
            "model_severity": model_label,
            "heuristic_severity": heuristic["severity"],
            "risk_score": heuristic["risk_score"],
            "probabilities": {label: float(probabilities[idx]) for idx, label in enumerate(labels)},
            "signals": heuristic["signals"],
        }

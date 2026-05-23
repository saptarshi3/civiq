from fastapi import FastAPI
from pydantic import BaseModel, Field
from app.config import settings
from app.inference.classifier import ImageClassifier
from app.inference.duplicate import duplicate_scores
from app.inference.severity import SeverityPredictor

app = FastAPI(title="Civiq ML Service", version="1.0.0")
classifier = ImageClassifier(settings.model_dir)
severity = SeverityPredictor(settings.model_dir)


class CandidateComplaint(BaseModel):
    id: str
    title: str
    description: str
    category: str
    latitude: float
    longitude: float
    imageUrls: list[str] = Field(default_factory=list)


class AnalyzeComplaintRequest(BaseModel):
    title: str
    description: str
    category: str
    latitude: float
    longitude: float
    imageUrls: list[str] = Field(default_factory=list)
    candidates: list[CandidateComplaint] = Field(default_factory=list)


class ClassifyImageRequest(BaseModel):
    path: str


@app.get("/health")
def health():
    return {
        "ok": True,
        "service": "civiq-ml",
        "imageClassifierReady": classifier.ready,
        "modelDir": str(settings.model_dir),
    }


@app.post("/classify-image")
def classify_image(payload: ClassifyImageRequest):
    return classifier.predict_path(payload.path)


@app.post("/detect-duplicates")
def detect_duplicates(payload: AnalyzeComplaintRequest):
    source = payload.model_dump()
    candidates = [item.model_dump() for item in payload.candidates]
    return {"duplicates": duplicate_scores(source, candidates, settings.duplicate_geo_radius_m)}


@app.post("/predict-severity")
def predict_severity(payload: AnalyzeComplaintRequest):
    source = payload.model_dump()
    candidates = [item.model_dump() for item in payload.candidates]
    duplicates = duplicate_scores(source, candidates, settings.duplicate_geo_radius_m)
    duplicate_confidence = duplicates[0]["confidence"] if duplicates else 0.0
    return severity.predict(payload.title, payload.description, payload.category, len(payload.candidates), duplicate_confidence)


@app.post("/analyze-complaint")
def analyze_complaint(payload: AnalyzeComplaintRequest):
    source = payload.model_dump()
    candidates = [item.model_dump() for item in payload.candidates]
    duplicates = duplicate_scores(source, candidates, settings.duplicate_geo_radius_m)
    duplicate_confidence = duplicates[0]["confidence"] if duplicates else 0.0
    severity_result = severity.predict(payload.title, payload.description, payload.category, len(payload.candidates), duplicate_confidence)
    top_duplicate = duplicates[0] if duplicates and duplicates[0]["confidence"] >= 0.72 else None

    return {
        "available": True,
        "severity": severity_result["severity"],
        "duplicateConfidence": top_duplicate["confidence"] if top_duplicate else 0,
        "duplicateOfId": top_duplicate["id"] if top_duplicate else None,
        "imageCategory": None,
        "metadata": {
            "severity": severity_result,
            "duplicates": duplicates[:5],
            "imageClassifierReady": classifier.ready,
        },
    }

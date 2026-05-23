from difflib import SequenceMatcher
from math import atan2, cos, exp, radians, sin, sqrt
from typing import Iterable
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    earth_radius_m = 6_371_000
    d_lat = radians(lat2 - lat1)
    d_lon = radians(lon2 - lon1)
    a = sin(d_lat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(d_lon / 2) ** 2
    return 2 * earth_radius_m * atan2(sqrt(a), sqrt(1 - a))


TOKEN_SYNONYMS = {
    "pothole": {"hole", "crater", "road-damage", "roadbreak", "pit"},
    "garbage": {"trash", "waste", "rubbish", "dump", "litter"},
    "water": {"leak", "leakage", "pipe", "flood", "seepage"},
    "streetlight": {"lamp", "light", "pole", "dark"},
    "drainage": {"drain", "sewer", "sewage", "blocked", "overflow"},
}


def normalize_text(value: str) -> str:
    normalized = "".join(char.lower() if char.isalnum() else " " for char in value)
    return " ".join(normalized.split())


def expand_text(value: str) -> str:
    words = normalize_text(value).split()
    expanded: list[str] = []
    for word in words:
        expanded.append(word)
        for canonical, synonyms in TOKEN_SYNONYMS.items():
            if word == canonical or word in synonyms:
                expanded.append(canonical)
                expanded.extend(sorted(synonyms))
    return " ".join(expanded)


def text_similarity(source: str, candidates: Iterable[str]) -> list[float]:
    candidate_list = list(candidates)
    if not candidate_list:
        return []
    vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=1)
    matrix = vectorizer.fit_transform([expand_text(source), *[expand_text(item) for item in candidate_list]])
    tfidf = cosine_similarity(matrix[0:1], matrix[1:]).flatten().astype(float).tolist()
    fuzzy = [SequenceMatcher(None, normalize_text(source), normalize_text(candidate)).ratio() for candidate in candidate_list]
    return [float(np.clip((0.74 * t_score) + (0.26 * f_score), 0, 1)) for t_score, f_score in zip(tfidf, fuzzy)]


def geo_similarity(distance_m: float, radius_m: float) -> float:
    if distance_m <= 0:
        return 1.0
    return float(exp(-((distance_m / max(radius_m, 1.0)) ** 2)))


def category_similarity(source_category: str, candidate_category: str) -> float:
    if source_category == candidate_category:
        return 1.0
    related = [
        {"WATER_LEAKAGE", "DRAINAGE"},
        {"POTHOLE", "DRAINAGE"},
        {"GARBAGE", "DRAINAGE"},
    ]
    return 0.55 if any({source_category, candidate_category}.issubset(group) for group in related) else 0.08


def image_url_similarity(source_urls: list[str], candidate_urls: list[str]) -> float:
    if not source_urls or not candidate_urls:
        return 0.0
    source_names = {url.rstrip("/").split("/")[-1].split("?")[0] for url in source_urls}
    candidate_names = {url.rstrip("/").split("/")[-1].split("?")[0] for url in candidate_urls}
    if not source_names or not candidate_names:
        return 0.0
    overlap = len(source_names.intersection(candidate_names))
    return overlap / max(len(source_names.union(candidate_names)), 1)


def duplicate_scores(source: dict, candidates: list[dict], radius_m: float = 85.0) -> list[dict]:
    texts = [f"{item['title']} {item['description']} {item.get('category', '')}" for item in candidates]
    similarities = text_similarity(f"{source['title']} {source['description']} {source.get('category', '')}", texts)
    results: list[dict] = []
    for idx, candidate in enumerate(candidates):
        distance = haversine_m(source["latitude"], source["longitude"], candidate["latitude"], candidate["longitude"])
        geo_score = geo_similarity(distance, radius_m)
        text_score = similarities[idx] if idx < len(similarities) else 0.0
        category_score = category_similarity(source.get("category", ""), candidate.get("category", ""))
        image_score = image_url_similarity(source.get("imageUrls", []), candidate.get("imageUrls", []))
        raw_confidence = (0.52 * text_score) + (0.28 * geo_score) + (0.16 * category_score) + (0.04 * image_score)
        confidence = float(np.clip(raw_confidence, 0, 1))
        reason_codes = []
        if text_score >= 0.48:
            reason_codes.append("TEXT_MATCH")
        if geo_score >= 0.55:
            reason_codes.append("NEARBY_LOCATION")
        if category_score >= 0.9:
            reason_codes.append("SAME_CATEGORY")
        if image_score > 0:
            reason_codes.append("SHARED_IMAGE_REFERENCE")
        results.append(
            {
                "id": candidate["id"],
                "distance_m": distance,
                "text_similarity": text_score,
                "geo_score": geo_score,
                "category_score": category_score,
                "image_score": image_score,
                "confidence": confidence,
                "reason_codes": reason_codes,
            }
        )
    return sorted(results, key=lambda item: item["confidence"], reverse=True)

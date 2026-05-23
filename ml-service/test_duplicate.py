from app.inference.duplicate import duplicate_scores


def test_duplicate_scores_rank_near_similar_text():
    source = {"title": "large pothole on main road", "description": "deep pothole causing traffic", "category": "POTHOLE", "latitude": 22.57, "longitude": 88.36}
    candidates = [
        {"id": "near", "title": "pothole main road", "description": "deep road pothole", "category": "POTHOLE", "latitude": 22.5701, "longitude": 88.3601},
        {"id": "far", "title": "broken streetlight", "description": "lamp is off", "category": "BROKEN_STREETLIGHT", "latitude": 23.0, "longitude": 88.9},
    ]
    scores = duplicate_scores(source, candidates)
    assert scores[0]["id"] == "near"


def test_duplicate_scores_include_reason_codes():
    source = {"title": "garbage overflowing near school", "description": "trash and waste pile", "category": "GARBAGE", "latitude": 22.57, "longitude": 88.36}
    candidates = [
        {"id": "same", "title": "waste dump by school", "description": "garbage pile overflowing", "category": "GARBAGE", "latitude": 22.57005, "longitude": 88.36005},
    ]
    score = duplicate_scores(source, candidates)[0]
    assert score["confidence"] > 0.5
    assert "NEARBY_LOCATION" in score["reason_codes"]
    assert "SAME_CATEGORY" in score["reason_codes"]

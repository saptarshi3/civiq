from app.inference.severity import heuristic_severity


def test_critical_keywords_escalate_severity():
    result = heuristic_severity(
        "open drain near hospital",
        "sewage overflow with injury risk and contamination",
        "DRAINAGE",
        complaint_density=8,
        duplicate_confidence=0.8,
    )
    assert result["severity"] == "CRITICAL"


def test_minor_low_density_issue_stays_low():
    result = heuristic_severity(
        "small pothole on quiet side lane",
        "minor road edge damage with no traffic impact",
        "POTHOLE",
        complaint_density=0,
    )
    assert result["severity"] in {"LOW", "MEDIUM"}

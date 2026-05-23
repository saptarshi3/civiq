# Local Dataset Layout

Image classification training expects a folder-per-class layout:

```text
datasets/images/
  pothole/
  garbage/
  water_leakage/
  broken_streetlight/
  drainage/
```

Run:

```bash
python -m app.training.train_classifier --data-dir ml-service/datasets/images --output-dir ml-service/artifacts
```

No hosted inference API is used. The service only loads artifacts produced by local training.

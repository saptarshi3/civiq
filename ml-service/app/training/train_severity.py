import argparse
from pathlib import Path
from app.inference.severity import train_seed_severity_model


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    train_seed_severity_model(args.output_dir)
    print(f"severity_model.joblib written to {args.output_dir}")


if __name__ == "__main__":
    main()

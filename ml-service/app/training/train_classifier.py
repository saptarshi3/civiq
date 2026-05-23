import argparse
import json
from pathlib import Path
import torch
from torch import nn
from torch.utils.data import DataLoader, random_split
from torchvision import datasets, transforms
from app.models.cnn import CivicIssueCNN


def train(data_dir: Path, output_dir: Path, epochs: int, batch_size: int, lr: float, patience: int):
    train_transform = transforms.Compose(
        [
            transforms.Resize((144, 144)),
            transforms.RandomResizedCrop((128, 128), scale=(0.75, 1.0)),
            transforms.RandomHorizontalFlip(),
            transforms.RandomRotation(8),
            transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.14, hue=0.03),
            transforms.RandomAutocontrast(p=0.25),
            transforms.ToTensor(),
            transforms.Normalize(mean=(0.485, 0.456, 0.406), std=(0.229, 0.224, 0.225)),
        ]
    )
    eval_transform = transforms.Compose(
        [
            transforms.Resize((128, 128)),
            transforms.ToTensor(),
            transforms.Normalize(mean=(0.485, 0.456, 0.406), std=(0.229, 0.224, 0.225)),
        ]
    )
    dataset = datasets.ImageFolder(str(data_dir), transform=train_transform)
    if len(dataset.classes) < 2:
        raise ValueError("Dataset must contain at least two class folders.")

    validation_size = max(len(dataset.classes), int(len(dataset) * 0.18))
    train_size = len(dataset) - validation_size
    if train_size <= 0:
        raise ValueError("Dataset is too small for a validation split.")
    train_dataset, validation_dataset = random_split(dataset, [train_size, validation_size], generator=torch.Generator().manual_seed(42))
    validation_dataset.dataset = datasets.ImageFolder(str(data_dir), transform=eval_transform)

    train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True, num_workers=2)
    validation_loader = DataLoader(validation_dataset, batch_size=batch_size, shuffle=False, num_workers=2)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = CivicIssueCNN(num_classes=len(dataset.classes)).to(device)
    class_counts = torch.bincount(torch.tensor(dataset.targets), minlength=len(dataset.classes)).float()
    class_weights = (class_counts.sum() / class_counts.clamp_min(1)).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=max(epochs, 1))
    loss_fn = nn.CrossEntropyLoss(weight=class_weights, label_smoothing=0.05)

    best_accuracy = 0.0
    best_state = None
    stale_epochs = 0
    history = []
    for epoch in range(epochs):
        model.train()
        total_loss = 0.0
        correct = 0
        seen = 0
        for images, labels in train_loader:
            images = images.to(device)
            labels = labels.to(device)
            optimizer.zero_grad()
            logits = model(images)
            loss = loss_fn(logits, labels)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=5.0)
            optimizer.step()
            total_loss += float(loss)
            correct += int((torch.argmax(logits, dim=1) == labels).sum())
            seen += len(labels)
        scheduler.step()
        validation = evaluate(model, validation_loader, device, len(dataset.classes))
        row = {
            "epoch": epoch + 1,
            "train_loss": total_loss / max(1, len(train_loader)),
            "train_accuracy": correct / max(1, seen),
            **validation,
        }
        history.append(row)
        print(json.dumps(row))
        if validation["validation_accuracy"] > best_accuracy:
            best_accuracy = validation["validation_accuracy"]
            best_state = {key: value.detach().cpu() for key, value in model.state_dict().items()}
            stale_epochs = 0
        else:
            stale_epochs += 1
            if stale_epochs >= patience:
                break

    output_dir.mkdir(parents=True, exist_ok=True)
    if best_state:
        model.load_state_dict(best_state)
    torch.save(model.state_dict(), output_dir / "image_classifier.pt")
    (output_dir / "classes.json").write_text(json.dumps(dataset.classes, indent=2))
    (output_dir / "image_classifier_metrics.json").write_text(
        json.dumps(
            {
                "best_validation_accuracy": best_accuracy,
                "classes": dataset.classes,
                "class_counts": {label: int(class_counts[idx]) for idx, label in enumerate(dataset.classes)},
                "history": history,
            },
            indent=2,
        )
    )


def evaluate(model: nn.Module, loader: DataLoader, device: torch.device, num_classes: int) -> dict:
    model.eval()
    confusion = torch.zeros((num_classes, num_classes), dtype=torch.int64)
    correct = 0
    seen = 0
    with torch.no_grad():
        for images, labels in loader:
            images = images.to(device)
            labels = labels.to(device)
            predictions = torch.argmax(model(images), dim=1)
            correct += int((predictions == labels).sum())
            seen += len(labels)
            for truth, pred in zip(labels.cpu(), predictions.cpu()):
                confusion[int(truth), int(pred)] += 1
    per_class_recall = {}
    for idx in range(num_classes):
        row_total = int(confusion[idx].sum())
        per_class_recall[str(idx)] = float(confusion[idx, idx] / row_total) if row_total else 0.0
    return {
        "validation_accuracy": correct / max(1, seen),
        "per_class_recall": per_class_recall,
        "confusion_matrix": confusion.tolist(),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--epochs", type=int, default=12)
    parser.add_argument("--batch-size", type=int, default=24)
    parser.add_argument("--lr", type=float, default=3e-4)
    parser.add_argument("--patience", type=int, default=4)
    args = parser.parse_args()
    train(args.data_dir, args.output_dir, args.epochs, args.batch_size, args.lr, args.patience)


if __name__ == "__main__":
    main()

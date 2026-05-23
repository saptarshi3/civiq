from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_dir: Path = Path("ml-service/artifacts")
    image_size: int = 128
    duplicate_geo_radius_m: float = 85.0


settings = Settings()
settings.model_dir.mkdir(parents=True, exist_ok=True)

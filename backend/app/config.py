import os

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
db_path = os.path.join(backend_dir, "campus_issues.db").replace("\\", "/")

class Settings:
    PROJECT_NAME: str = "Campus Issue Reporting System"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "campus-issue-super-secret-jwt-key-2026-design-thinking")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{db_path}")
    UPLOAD_DIR: str = os.path.join(backend_dir, "uploads")

settings = Settings()
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

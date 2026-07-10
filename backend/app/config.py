from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    groq_api_key: str = ""
    database_url: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/crm_hcp"
    groq_model_primary: str = "llama-3.3-70b-versatile"
    groq_model_secondary: str = "llama3-8b-8192"

    class Config:
        env_file = ".env"


settings = Settings()

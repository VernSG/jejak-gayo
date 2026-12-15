"""Tes tidak boleh membaca .env lokal: model, kunci, dan sumber data harus nilai bawaan."""
from app.settings import Settings, settings

for name, value in Settings(_env_file=None):
    setattr(settings, name, value)

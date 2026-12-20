import os

from django.conf import settings
from django.core.exceptions import ValidationError

ALLOWED = {".pdf", ".jpg", ".jpeg", ".png"}


def validate_document(f):
    ext = os.path.splitext(f.name)[1].lower()
    if ext not in ALLOWED:
        raise ValidationError("Only PDF, JPG or PNG files are allowed.")
    if f.size > settings.MAX_UPLOAD_MB * 1024 * 1024:
        raise ValidationError(f"File is larger than {settings.MAX_UPLOAD_MB} MB.")

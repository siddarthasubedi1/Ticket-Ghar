from django.core.validators import RegexValidator

phone_validator = RegexValidator(
    r"^9[78]\d{8}$", "Enter a 10-digit Nepali mobile number starting with 97 or 98."
)

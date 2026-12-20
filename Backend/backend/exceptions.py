"""Consistent JSON errors: {"detail": ..., "code": ..., "errors": {...}}."""
from rest_framework.exceptions import ValidationError
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None
    data = response.data
    code = getattr(exc, "default_code", "error")
    detail = None
    if hasattr(exc, "get_codes"):
        codes = exc.get_codes()
        if isinstance(codes, str):
            code = codes
    if isinstance(exc, ValidationError):
        errors = data
        first = _first_message(data)
        specific = _first_code(exc.get_codes())
        generic = {"invalid", "required", "blank", "null", "max_length", "min_length", "does_not_exist", "unique"}
        response.data = {
            "detail": first,
            "code": specific if specific and specific not in generic else "validation_error",
            "errors": errors,
        }
        return response
    if isinstance(data, dict) and "detail" in data:
        detail = str(data["detail"])
    else:
        detail = _first_message(data)
    response.data = {"detail": detail, "code": code}
    return response


def _first_message(data):
    if isinstance(data, dict):
        for value in data.values():
            return _first_message(value)
    if isinstance(data, (list, tuple)) and data:
        return _first_message(data[0])
    return str(data)


def _first_code(codes):
    if isinstance(codes, dict):
        for value in codes.values():
            return _first_code(value)
    if isinstance(codes, (list, tuple)) and codes:
        return _first_code(codes[0])
    return codes if isinstance(codes, str) else None

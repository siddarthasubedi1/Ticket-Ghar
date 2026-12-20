import mimetypes

from django.http import FileResponse, Http404, HttpResponseForbidden
from django.shortcuts import get_object_or_404

from .models import ProviderDocument


def provider_document(request, pk):
    """Private documents: staff with the view permission only. Session login (Django admin) is used."""
    u = request.user
    if not (u.is_authenticated and u.is_active and u.is_staff and (u.is_superuser or u.has_perm("providers.view_providerdocument"))):
        return HttpResponseForbidden("Not allowed.")
    doc = get_object_or_404(ProviderDocument, pk=pk)
    try:
        handle = doc.file.open("rb")
    except FileNotFoundError:
        raise Http404
    response = FileResponse(handle, content_type=mimetypes.guess_type(doc.file.name)[0] or "application/octet-stream")
    response["Content-Disposition"] = f'inline; filename="{doc.file.name.rsplit("/", 1)[-1]}"'
    response["X-Content-Type-Options"] = "nosniff"
    response["Cache-Control"] = "private, no-store"
    return response

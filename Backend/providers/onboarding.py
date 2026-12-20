"""Owner onboarding helpers: invitations, emails, audit events."""
import hashlib
import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from .models import OnboardingEvent, ProviderInvitation

audit = logging.getLogger("audit")


def log_event(provider, actor, event, detail=""):
    OnboardingEvent.objects.create(provider=provider, actor=actor if getattr(actor, "pk", None) else None, event=event, detail=detail[:255])
    audit.info("provider=%s actor=%s event=%s %s", provider.pk, getattr(actor, "pk", None), event, detail)


def hash_token(raw):
    return hashlib.sha256(raw.encode()).hexdigest()


def create_invitation(provider, user, created_by):
    """Revoke older open invitations and return (invitation, raw_token). Only the hash is stored."""
    ProviderInvitation.objects.filter(provider=provider, user=user, used_at__isnull=True, revoked_at__isnull=True).update(
        revoked_at=timezone.now()
    )
    raw = secrets.token_urlsafe(32)
    inv = ProviderInvitation.objects.create(
        provider=provider, user=user, token_hash=hash_token(raw), created_by=created_by,
        expires_at=timezone.now() + timedelta(hours=settings.INVITATION_TTL_HOURS),
    )
    return inv, raw


def send_invitation_email(provider, user, raw):
    link = f"{settings.FRONTEND_BASE_URL}/accept-invite?token={raw}"
    return send_mail(
        f"Activate your {provider.name} account on TicketGhar",
        f"Hello {user.first_name},\n\nA company owner account has been created for {provider.name} on TicketGhar.\n\n"
        f"Set your password and activate the account here (valid for {settings.INVITATION_TTL_HOURS} hours, single use):\n"
        f"{link}\n\nLogin email: {user.email}\n\nIf you were not expecting this, please ignore this email.",
        settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False,
    )


def send_existing_user_email(provider, user):
    return send_mail(
        f"You have been added to {provider.name} on TicketGhar",
        f"Hello {user.first_name},\n\nYour existing TicketGhar account ({user.email}) has been assigned as the owner of "
        f"{provider.name}.\nLog in with your usual password: {settings.COMPANY_LOGIN_URL}",
        settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False,
    )

from django.db import models

from .validators import phone_validator
from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    PermissionsMixin,
)


class UserManager(BaseUserManager):

    def create_user(
        self,
        email,
        first_name,
        last_name,
        phone="",
        password=None,
        gender="O",
        terms_condition=False,
    ):

        if not email:
            raise ValueError("Email is required.")

        if not password:
            raise ValueError("Password is required.")

        email = self.normalize_email(email).lower()

        user = self.model(
            email=email,
            first_name=first_name,
            last_name=last_name,
            phone=phone,
            gender=gender,
            terms_condition=terms_condition,
        )

        user.set_password(password)
        user.save(using=self._db)

        return user

    def create_superuser(
        self,
        email,
        first_name,
        last_name,
        password=None,
        gender="O",
        terms_condition=True,
    ):

        user = self.create_user(
            email=email,
            first_name=first_name,
            last_name=last_name,
            password=password,
            gender=gender,
            terms_condition=terms_condition,
        )

        user.is_staff = True
        user.is_superuser = True
        user.is_active = True

        user.save(using=self._db)

        return user


class User(AbstractBaseUser, PermissionsMixin):

    class Gender(models.TextChoices):
        MALE = "M", "Male"
        FEMALE = "F", "Female"
        OTHER = "O", "Other"
        NOT_SPECIFIED = "N", "Prefer not to say"

    email = models.EmailField(unique=True, max_length=255)

    first_name = models.CharField(max_length=150)
    last_name = models.CharField(max_length=150)

    phone = models.CharField(
        max_length=10, blank=True, default="", validators=[phone_validator]
    )
    gender = models.CharField(
        max_length=10, choices=Gender.choices, default=Gender.OTHER
    )

    terms_condition = models.BooleanField(default=False)

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        SUSPENDED = "SUSPENDED", "Suspended"
        DEACTIVATED = "DEACTIVATED", "Deactivated"

    # status is the source of truth; is_active is kept in sync for Django/JWT.
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.ACTIVE)
    status_reason = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    # Company owner must change the temporary password.
    must_change_password = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"

    REQUIRED_FIELDS = [
        "first_name",
        "last_name",
    ]

    def save(self, *args, **kwargs):
        if self.status == self.Status.ACTIVE and not self.is_active:
            self.status = self.Status.DEACTIVATED
        elif self.status != self.Status.ACTIVE:
            self.is_active = False
        update_fields = kwargs.get("update_fields")
        if update_fields is not None:
            kwargs["update_fields"] = set(update_fields) | {"status", "is_active"}
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email


class PasswordResetToken(models.Model):
    """Single-use, expiring password reset token. Only a SHA-256 hash is stored."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="password_reset_tokens")
    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

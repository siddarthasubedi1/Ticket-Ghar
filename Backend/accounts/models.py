# from django.db import models
# from django.contrib.auth.models import BaseUserManager, AbstractBaseUser

# from Backend.backend.settings import MAILERS


# class UserManager(BaseUserManager):
#     def create_user(
#         self, email, first_name, last_name, terms_condition, gender, password=None
#     ):
#         """
#         Creates and saves a User with the given email, date of
#         birth and password.
#         """
#         if not email:
#             raise ValueError("Users must have an email address")

#         user = self.model(
#             email=self.normalize_email(email),
#             first_name=first_name,
#             last_name=last_name,
#             terms_condition=terms_condition,
#             gender=gender,
#         )

#         user.set_password(password)
#         user.save(using=self._db)
#         return user

#     def create_superuser(
#         self, email, first_name, last_name, terms_condition, gender, password=None
#     ):
#         """
#         Creates and saves a superuser with the given email, date of
#         birth and password.
#         """
#         user = self.create_user(
#             email=email,
#             first_name=first_name,
#             last_name=last_name,
#             terms_condition=terms_condition,
#             gender=gender,
#             password=password,
#         )
#         user.is_admin = True
#         user.save(using=self._db)
#         return user


# class User(AbstractBaseUser):
#     class Gender(models.TextChoices):
#         MALE = "M", "Male"
#         FEMALE = "F", "Female"
#         OTHER = "O", "Other"
#         PREFER_NOT_TO_SAY = "N", "Prefer not to say"

#     email = models.EmailField(
#         verbose_name="email address",
#         max_length=255,
#         unique=True,
#     )

#     first_name = models.CharField(max_length=255)
#     last_name = models.CharField(max_length=255)
#     gender = models.CharField(
#         max_length=10, default=Gender.OTHER, choices=Gender.choices
#     )
#     terms_condition = models.BooleanField()
#     is_active = models.BooleanField(default=True)
#     is_admin = models.BooleanField(default=False)
#     created_at = models.DateTimeField(auto_now_add=True)
#     updated_at = models.DateTimeField(auto_now=True)

#     objects = UserManager()

#     USERNAME_FIELD = "email"
#     REQUIRED_FIELDS = ["first_name", "last_name", "terms_condition", "gender"]

#     def __str__(self):
#         return self.email

#     def has_perm(self, perm, obj=None):
#         "Does the user have a specific permission?"
#         # Simplest possible answer: Yes, always
#         return True

#     def has_module_perms(self, app_label):
#         "Does the user have permissions to view the app `app_label`?"
#         # Simplest possible answer: Yes, always
#         return True

#     @property
#     def is_staff(self):
#         "Is the user a member of staff?"
#         # Simplest possible answer: All admins are staff
#         return self.is_admin


from django.db import models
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

    gender = models.CharField(
        max_length=10, choices=Gender.choices, default=Gender.OTHER
    )

    terms_condition = models.BooleanField(default=False)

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

    def __str__(self):
        return self.email

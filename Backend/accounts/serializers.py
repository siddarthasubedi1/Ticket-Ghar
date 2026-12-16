from rest_framework import serializers
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password

from .models import User


class UserRegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(write_only=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "phone",
            "gender",
            "terms_condition",
            "password",
            "password2",
        ]
        read_only_fields = ["id"]
        extra_kwargs = {
            "phone": {"required": False},
            "gender": {"required": False},
            "terms_condition": {"required": True},
        }

    def validate_email(self, value):
        value = value.strip().lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("This email is already registered.")

        return value

    def validate(self, attrs):
        if attrs.get("password") != attrs.get("password2"):
            raise serializers.ValidationError({"password2": "Passwords do not match."})

        if not attrs.get("terms_condition"):
            raise serializers.ValidationError(
                {"terms_condition": "You must accept the terms and conditions."}
            )

        return attrs

    def create(self, validated_data):
        validated_data.pop("password2")
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)


class UserLoginSerializer(serializers.Serializer):

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):

        email = attrs["email"].strip().lower()

        user = authenticate(
            request=self.context.get("request"), email=email, password=attrs["password"]
        )

        if user is None:
            raise serializers.ValidationError("Invalid email or password.")

        if not user.is_active:
            raise serializers.ValidationError("Your account is inactive.")

        attrs["user"] = user

        return attrs


class UserPasswordChangeSerializer(serializers.Serializer):

    old_password = serializers.CharField(write_only=True)

    password = serializers.CharField(write_only=True, validators=[validate_password])

    password2 = serializers.CharField(write_only=True)

    def validate(self, attrs):

        user = self.context["request"].user

        if not user.check_password(attrs["old_password"]):
            raise serializers.ValidationError(
                {"old_password": "Incorrect current password."}
            )

        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})

        if attrs["old_password"] == attrs["password"]:
            raise serializers.ValidationError(
                {"password": "New password must be different."}
            )

        return attrs

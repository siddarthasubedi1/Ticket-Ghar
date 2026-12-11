# from .models import User
# from rest_framework import serializers


# class UserRegisterSerializer(serializers.ModelSerializer):
#     password2 = serializers.CharField(
#         max_length=255, style={"input_type": "password"}, write_only=True
#     )

#     class Meta:
#         model = User
#         fields = [
#             "email",
#             "first_name",
#             "last_name",
#             "terms_condition",
#             "gender",
#             "password",
#             "password2",
#         ]

#         extra_kwatgs = {"password": {"write_only": True}}

#         def validate(self, attrs):
#             password = attrs.get("password")
#             password2 = attrs.get("password2")

#             if password != password2:
#                 raise serializers.ValidationError(
#                     {"password": "password must be same "}
#                 )
#             return attrs

#         def create(self, validated_data):
#             # data = validated_data
#             # print(data)
#             validated_data.pop("password2")  # Remove password2 from
#             return User.objects.create_user(**validated_data)


# class UserLoginSerializer(serializers.ModelSerializer):
#     email = serializers.EmailField(max_length=255)

#     class Meta:
#         model: User
#         fields = ["email", "password"]


# class UserPasswordChangeSerializer(serializers.Serializer):

#     password = serializers.CharField(
#         max_length=255, style={"input_type": "password"}, write_only=True
#     )
#     password2 = serializers.CharField(
#         max_length=255, style={"input_type": "password"}, write_only=True
#     )

#     class Meta:
#         fields = ["password", "password2"]

#     def validate(self, attrs):

#         password = attrs.get("password")
#         password2 = attrs.get("password2")

#         # fetch user form database using context

#         user = self.context.get("user")
#         if password != password2:
#             raise serializers.ValidationError({"password": "password doesnot match"})

#         user.set_password(password)
#         user.save()
#         return attrs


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
            "gender",
            "terms_condition",
            "password",
            "password2",
        ]

        read_only_fields = ["id"]

    def validate_email(self, value):

        value = value.strip().lower()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("This email is already registered.")

        return value

    def validate(self, attrs):

        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError({"password": "Passwords do not match."})

        if not attrs["terms_condition"]:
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

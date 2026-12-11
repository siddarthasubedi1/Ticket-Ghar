from rest_framework import serializers

from .models import ServiceProvider, ProviderMembership


class ServiceProviderSerializer(serializers.ModelSerializer):

    class Meta:
        model = ServiceProvider

        fields = [
            "id",
            "name",
            "provider_type",
            "registration_number",
            "email",
            "phone",
            "address",
            "description",
            "logo",
            "status",
            "created_at",
        ]

        read_only_fields = fields


class ProviderMembershipSerializer(serializers.ModelSerializer):

    provider_name = serializers.CharField(source="provider.name", read_only=True)

    class Meta:
        model = ProviderMembership

        fields = [
            "id",
            "provider",
            "provider_name",
            "role",
            "is_active",
            "joined_at",
        ]

        read_only_fields = fields

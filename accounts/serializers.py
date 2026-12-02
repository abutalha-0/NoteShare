"""Request and response shapes for the accounts API."""

from rest_framework import serializers


class EmailSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=320)


class CredentialsSerializer(EmailSerializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class TokenSerializer(serializers.Serializer):
    token = serializers.CharField(trim_whitespace=False)


class RefreshTokenSerializer(serializers.Serializer):
    refresh_token = serializers.CharField(trim_whitespace=False)


class OptionalRefreshTokenSerializer(serializers.Serializer):
    refresh_token = serializers.CharField(required=False, allow_blank=True, trim_whitespace=False)


class PasswordResetSerializer(TokenSerializer):
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class AccountSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)
    email = serializers.EmailField(read_only=True)
    status = serializers.CharField(read_only=True)


class CurrentAccountSerializer(AccountSerializer):
    roles = serializers.SerializerMethodField()

    def get_roles(self, user):
        return list(user.roles.values_list('role', flat=True))

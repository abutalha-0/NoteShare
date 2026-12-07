"""DRF endpoints for the account and JWT flows."""

from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from config.api import FieldnotesAPIView, json_object

from . import serializers, services
from .authentication import JWTAuthentication


def request_data(request, serializer_class):
    """Validate the JSON envelope before checking endpoint-specific fields."""
    data = json_object(request, max_bytes=16384, error_class=services.AuthError)
    serializer = serializer_class(data=data)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


class AccountAPIView(FieldnotesAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]


class RegisterView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.RegisterSerializer)
        user = services.register(data['email'], data['password'], data['display_name'])
        return Response(serializers.AccountSerializer(user).data, status=201)


class LoginView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.CredentialsSerializer)
        return Response(services.login(data['email'], data['password']))


class RefreshView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.RefreshTokenSerializer)
        return Response(services.rotate_refresh_token(data['refresh_token']))


class LogoutView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.OptionalRefreshTokenSerializer)
        services.revoke_refresh_token(data.get('refresh_token'))
        return Response({'message': 'Session revoked.'})


class MeView(AccountAPIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(serializers.CurrentAccountSerializer(request.user).data)

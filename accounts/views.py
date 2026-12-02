"""DRF endpoints for the account and JWT flows."""

from rest_framework.exceptions import APIException
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from . import serializers, services
from .authentication import JWTAuthentication


def request_data(request, serializer_class):
    """Validate the JSON envelope before checking endpoint-specific fields."""
    if len(request._request.body) > 16384:
        raise services.AuthError('Request body is too large.', 413)
    if not request._request.body:
        raise services.AuthError('A JSON object is required.')
    data = request.data
    if not isinstance(data, dict):
        raise services.AuthError('A JSON object is required.')
    serializer = serializer_class(data=data)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


def error_message(detail):
    """Reduce DRF field errors to the API's existing string error shape."""
    if isinstance(detail, dict):
        field, errors = next(iter(detail.items()))
        return f'{field}: {error_message(errors)}'
    if isinstance(detail, list):
        return error_message(detail[0]) if detail else 'Invalid request.'
    return str(detail)


class AccountAPIView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    parser_classes = [JSONParser]
    renderer_classes = [JSONRenderer]

    def handle_exception(self, exc):
        if isinstance(exc, services.AuthError):
            return Response({'error': str(exc)}, status=exc.status)
        response = super().handle_exception(exc)
        if response is not None and isinstance(exc, APIException):
            response.data = {'error': error_message(exc.detail)}
        return response

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response['Cache-Control'] = 'no-store'
        return response


class RegisterView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.CredentialsSerializer)
        user = services.register(data['email'], data['password'])
        return Response(serializers.AccountSerializer(user).data, status=201)


class VerifyEmailView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.TokenSerializer)
        user = services.verify_email(data['token'])
        return Response(serializers.AccountSerializer(user).data)


class ResendVerificationView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.EmailSerializer)
        services.resend_verification(data['email'])
        return Response({'message': 'If the account is pending verification, an email has been sent.'})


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


class RequestPasswordResetView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.EmailSerializer)
        services.request_password_reset(data['email'])
        return Response({'message': 'If the account exists, a reset email has been sent.'})


class ConfirmPasswordResetView(AccountAPIView):
    def post(self, request):
        data = request_data(request, serializers.PasswordResetSerializer)
        services.confirm_password_reset(data['token'], data['password'])
        return Response({'message': 'Password updated.'})


class MeView(AccountAPIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(serializers.CurrentAccountSerializer(request.user).data)

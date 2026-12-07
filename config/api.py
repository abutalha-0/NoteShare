"""Shared DRF transport rules for the v1 API."""

from rest_framework.exceptions import APIException
from rest_framework.parsers import JSONParser
from rest_framework.permissions import AllowAny
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.authentication import JWTAuthentication
from accounts.services import AuthError


def error_message(detail):
    if isinstance(detail, dict):
        field, errors = next(iter(detail.items()))
        return f'{field}: {error_message(errors)}'
    if isinstance(detail, list):
        return error_message(detail[0]) if detail else 'Invalid request.'
    return str(detail)


def json_object(request, *, max_bytes, error_class, empty_message='A JSON object is required.'):
    """Parse a bounded JSON object without changing service-level field validation."""
    if len(request._request.body) > max_bytes:
        raise error_class('Request body is too large.', 413)
    if not request._request.body:
        raise error_class(empty_message)
    data = request.data
    if not isinstance(data, dict):
        raise error_class(empty_message)
    return data


class FieldnotesAPIView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]
    parser_classes = [JSONParser]
    renderer_classes = [JSONRenderer]
    domain_errors = (AuthError,)

    def handle_exception(self, exc):
        if isinstance(exc, self.domain_errors):
            return Response({'error': str(exc)}, status=exc.status)
        response = super().handle_exception(exc)
        if response is not None and isinstance(exc, APIException):
            response.data = {'error': error_message(exc.detail)}
        return response

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response['Cache-Control'] = 'no-store'
        return response

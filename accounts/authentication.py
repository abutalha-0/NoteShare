"""Bearer authentication for DRF and other account API consumers."""

from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed

from .services import AuthError, authenticate_access_token


def authenticated_user(request):
    authorization = request.headers.get('Authorization', '')
    scheme, separator, token = authorization.partition(' ')
    if scheme.lower() != 'bearer' or not separator or not token.strip():
        raise AuthError('A Bearer access token is required.', 401)
    return authenticate_access_token(token.strip())


class JWTAuthentication(BaseAuthentication):
    """Authenticate this project's signed access tokens with DRF."""

    def authenticate(self, request):
        header = get_authorization_header(request)
        if not header:
            return None
        try:
            authorization = header.decode('utf-8')
        except UnicodeDecodeError as exc:
            raise AuthenticationFailed('Invalid access token.') from exc
        scheme, separator, token = authorization.partition(' ')
        if scheme.lower() != 'bearer' or not separator or not token.strip():
            raise AuthenticationFailed('A Bearer access token is required.')
        try:
            user = authenticate_access_token(token.strip())
        except AuthError as exc:
            raise AuthenticationFailed(str(exc)) from exc
        return user, token.strip()

    def authenticate_header(self, request):
        return 'Bearer'

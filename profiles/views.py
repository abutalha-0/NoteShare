"""DRF endpoints for own and public profiles."""

from django.http import FileResponse
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from config.api import FieldnotesAPIView, json_object

from . import serializers, services


class ProfileAPIView(FieldnotesAPIView):
    domain_errors = FieldnotesAPIView.domain_errors + (services.ProfileError,)


class MeView(ProfileAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(serializers.serialize(services.own_profile(request.user), owner=True))

    def patch(self, request):
        data = json_object(request, max_bytes=16384, error_class=services.ProfileError)
        return Response(serializers.serialize(services.update_profile(request.user, data), owner=True))


class PublicView(ProfileAPIView):
    def get(self, request, user_id):
        return Response(serializers.serialize(services.public_profile(user_id)))


class MyAvatarView(ProfileAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return FileResponse(services.avatar_file(services.own_profile(request.user)), content_type='image/webp')

    def post(self, request):
        profile = services.set_avatar(request.user, request.FILES.get('avatar'))
        return Response({'avatar_url': serializers.serialize(profile, owner=True)['avatar_url']})

    def delete(self, request):
        services.remove_avatar(request.user)
        return Response({'avatar_url': None})

    def get_parsers(self):
        return [MultiPartParser()]


class PublicAvatarView(ProfileAPIView):
    def get(self, request, user_id):
        profile = services.public_profile(user_id)
        if not profile.show_avatar:
            raise services.ProfileError('Avatar not found.', 404)
        return FileResponse(services.avatar_file(profile), content_type='image/webp')

"""DRF endpoints for public academic lookup and administrator changes."""

from rest_framework.response import Response

from config.api import FieldnotesAPIView, json_object

from . import serializers, services
from .permissions import IsAcademicAdmin


def include_inactive(request):
    value = request.query_params.get('include_inactive', 'false').lower()
    if value not in {'true', 'false'}:
        raise services.DirectoryError('include_inactive must be true or false.')
    return value == 'true'


def page_number(value, field, default, maximum=None):
    if value is None:
        return default
    try:
        number = int(value)
    except (TypeError, ValueError) as exc:
        raise services.DirectoryError(f'{field} must be an integer.') from exc
    if number < (1 if field == 'limit' else 0) or (maximum is not None and number > maximum):
        raise services.DirectoryError(f'{field} is outside the allowed range.')
    return number


class AcademicAPIView(FieldnotesAPIView):
    domain_errors = FieldnotesAPIView.domain_errors + (services.DirectoryError,)

    def get_permissions(self):
        restricted_read = self.request.query_params.get('include_inactive', 'false').lower() == 'true'
        if self.request.method in {'POST', 'PATCH'} or restricted_read:
            return [IsAcademicAdmin()]
        return super().get_permissions()


class CollectionView(AcademicAPIView):
    def get(self, request, resource):
        query = services.filter_queryset(resource, request.query_params, include_inactive(request))
        limit = page_number(request.query_params.get('limit'), 'limit', 50, 100)
        offset = page_number(request.query_params.get('offset'), 'offset', 0)
        return Response({
            'count': query.count(), 'limit': limit, 'offset': offset,
            'results': [serializers.serialize(resource, item) for item in query[offset:offset + limit]],
        })

    def post(self, request, resource):
        services.resource_model(resource)
        data = json_object(request, max_bytes=16384, error_class=services.DirectoryError)
        item = services.save_item(resource, data)
        return Response(serializers.serialize(resource, item), status=201)


class DetailView(AcademicAPIView):
    def get(self, request, resource, item_id):
        item = services.get_item(resource, item_id, include_inactive(request))
        return Response(serializers.serialize(resource, item))

    def patch(self, request, resource, item_id):
        services.resource_model(resource)
        item = services.get_item(resource, item_id, include_inactive=True)
        data = json_object(request, max_bytes=16384, error_class=services.DirectoryError)
        item = services.save_item(resource, data, item)
        return Response(serializers.serialize(resource, item))

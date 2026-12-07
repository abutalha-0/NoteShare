from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from config.api import FieldnotesAPIView

from . import services
from .models import Notification


class NotificationAPIView(FieldnotesAPIView):
    permission_classes = [IsAuthenticated]
    domain_errors = FieldnotesAPIView.domain_errors + (services.NotificationError,)


class InboxView(NotificationAPIView):
    def get(self, request):
        if set(request.query_params) - {'limit', 'offset', 'unread'}:
            raise services.NotificationError('Unknown query parameter.')
        try:
            limit, offset = int(request.query_params.get('limit', 30)), int(request.query_params.get('offset', 0))
        except ValueError as exc:
            raise services.NotificationError('Invalid pagination.') from exc
        if not 1 <= limit <= 100 or offset < 0:
            raise services.NotificationError('Invalid pagination.')
        unread = request.query_params.get('unread')
        if unread not in {None, 'true', 'false'}:
            raise services.NotificationError('unread must be true or false.')
        query = Notification.objects.filter(recipient=request.user)
        unread_count = query.filter(read_at__isnull=True).count()
        if unread is not None:
            query = query.filter(read_at__isnull=unread == 'true')
        return Response({'count': query.count(), 'unread_count': unread_count, 'limit': limit, 'offset': offset, 'results': [services.serialize(item, request.user) for item in query.order_by('-created_at', '-id')[offset:offset + limit]]})


class ReadView(NotificationAPIView):
    def post(self, request, notification_id):
        return Response(services.mark_read(request.user, notification_id))

"""DRF endpoints for independent discussions."""

from django.db.models import Count, Q
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from config.api import FieldnotesAPIView, json_object

from . import serializers, services
from .models import DiscussionStatus, DiscussionTopic


def page(request):
    try:
        limit = int(request.query_params.get('limit', '30'))
        offset = int(request.query_params.get('offset', '0'))
    except ValueError as exc:
        raise services.DiscussionError('limit and offset must be integers.') from exc
    if not 1 <= limit <= 100 or not 0 <= offset <= 1_000_000:
        raise services.DiscussionError('limit or offset is outside the allowed range.')
    return limit, offset


def enriched(query):
    return query.select_related('author', 'author__profile').annotate(
        reply_count=Count('replies', filter=Q(replies__deleted_at__isnull=True, replies__moderation_hidden_at__isnull=True), distinct=True),
    )


def listing(query, request):
    limit, offset = page(request)
    total = query.count()
    return Response({
        'count': total, 'limit': limit, 'offset': offset,
        'results': [serializers.topic(item) for item in enriched(query).order_by('-created_at', 'id')[offset:offset + limit]],
    })


class DiscussionAPIView(FieldnotesAPIView):
    domain_errors = FieldnotesAPIView.domain_errors + (services.DiscussionError,)


class CollectionView(DiscussionAPIView):
    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method == 'POST' else super().get_permissions()

    def get(self, request):
        allowed = {'q', 'author', 'status', 'limit', 'offset'}
        unknown = set(request.query_params) - allowed
        if unknown:
            raise services.DiscussionError('Unknown query parameter: ' + sorted(unknown)[0])
        query = services.visible_topics()
        if 'author' in request.query_params:
            query = query.filter(author_id=services.parse_uuid(request.query_params['author'], 'author'))
        if 'status' in request.query_params:
            status = request.query_params['status']
            if status not in DiscussionStatus.values:
                raise services.DiscussionError('status is invalid.')
            query = query.filter(status=status)
        search = request.query_params.get('q', '').strip()
        if len(search) > 100:
            raise services.DiscussionError('Search query is too long.')
        if search:
            query = query.filter(Q(title__icontains=search) | Q(description__icontains=search))
        return listing(query, request)

    def post(self, request):
        data = json_object(request, max_bytes=16384, error_class=services.DiscussionError)
        return Response(serializers.topic(services.create_topic(request.user, data)), status=201)


class MineView(DiscussionAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        unknown = set(request.query_params) - {'limit', 'offset'}
        if unknown:
            raise services.DiscussionError('Unknown query parameter: ' + sorted(unknown)[0])
        query = DiscussionTopic.objects.filter(author=request.user, deleted_at__isnull=True)
        return listing(query, request)


class TopicView(DiscussionAPIView):
    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method in {'PATCH', 'DELETE'} else super().get_permissions()

    def get(self, request, topic_id):
        return Response(serializers.topic(services.public_topic(topic_id)))

    def patch(self, request, topic_id):
        data = json_object(request, max_bytes=16384, error_class=services.DiscussionError)
        return Response(serializers.topic(services.update_topic(request.user, topic_id, data)))

    def delete(self, request, topic_id):
        return Response(services.delete_topic(request.user, topic_id))


class CloseView(DiscussionAPIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, topic_id):
        return Response(serializers.topic(services.close_topic(request.user, topic_id)))


class RepliesView(DiscussionAPIView):
    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method == 'POST' else super().get_permissions()

    def get(self, request, topic_id):
        unknown = set(request.query_params) - {'limit', 'offset'}
        if unknown:
            raise services.DiscussionError('Unknown query parameter: ' + sorted(unknown)[0])
        topic = services.public_topic(topic_id)
        query = services.visible_replies(topic)
        limit, offset = page(request)
        return Response({
            'count': query.count(), 'limit': limit, 'offset': offset,
            'results': [serializers.reply(item) for item in query[offset:offset + limit]],
        })

    def post(self, request, topic_id):
        data = json_object(request, max_bytes=16384, error_class=services.DiscussionError)
        return Response(serializers.reply(services.create_reply(request.user, topic_id, data)), status=201)


class ReplyView(DiscussionAPIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, topic_id, reply_id):
        data = json_object(request, max_bytes=16384, error_class=services.DiscussionError)
        return Response(serializers.reply(services.update_reply(request.user, topic_id, reply_id, data)))

    def delete(self, request, topic_id, reply_id):
        return Response(serializers.reply(services.delete_reply(request.user, topic_id, reply_id)))

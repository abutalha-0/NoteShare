"""Report submission and moderator review queue."""

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from config.api import FieldnotesAPIView, json_object

from . import services
from .models import CaseStatus, ModerationCase


class ModerationAPIView(FieldnotesAPIView):
    permission_classes = [IsAuthenticated]
    domain_errors = FieldnotesAPIView.domain_errors + (services.ModerationError,)


class ReportView(ModerationAPIView):
    def post(self, request):
        data = json_object(request, max_bytes=8192, error_class=services.ModerationError)
        report = services.submit_report(request.user, data)
        return Response({'id': str(report.id), 'case_id': str(report.case_id), 'reason': report.reason, 'created_at': report.created_at.isoformat()}, status=201)


class CaseListView(ModerationAPIView):
    def get(self, request):
        services.require_moderator(request.user)
        if set(request.query_params) - {'status', 'limit', 'offset'}:
            raise services.ModerationError('Unknown query parameter.')
        status = request.query_params.get('status')
        if status is not None and status not in CaseStatus.values:
            raise services.ModerationError('Invalid status.')
        try:
            limit, offset = int(request.query_params.get('limit', 30)), int(request.query_params.get('offset', 0))
        except ValueError as exc:
            raise services.ModerationError('Invalid pagination.') from exc
        if not 1 <= limit <= 100 or offset < 0:
            raise services.ModerationError('Invalid pagination.')
        query = ModerationCase.objects.all()
        if status:
            query = query.filter(status=status)
        return Response({'count': query.count(), 'results': [services.serialize_case(case) for case in query.order_by('-opened_at', 'id')[offset:offset + limit]], 'limit': limit, 'offset': offset})


class CaseView(ModerationAPIView):
    def get(self, request, case_id):
        services.require_moderator(request.user)
        case = ModerationCase.objects.filter(pk=services.identifier(case_id)).first()
        if case is None:
            raise services.ModerationError('Case not found.', 404)
        return Response(services.serialize_case(case, include_reports=True))


class ActionView(ModerationAPIView):
    def post(self, request, case_id):
        data = json_object(request, max_bytes=8192, error_class=services.ModerationError)
        return Response(services.apply_action(request.user, case_id, data))

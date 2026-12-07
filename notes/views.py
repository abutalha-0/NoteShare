"""DRF endpoints for notes, files, engagement, and comments."""

from django.http import FileResponse
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from config.api import FieldnotesAPIView, json_object

from . import comments, queries, serializers, services
from .models import Note, NotePdfAsset, SavedNote
from .validation import NoteError


def page(request):
    try:
        limit = int(request.query_params.get('limit', '30'))
        offset = int(request.query_params.get('offset', '0'))
    except ValueError as exc:
        raise NoteError('limit and offset must be integers.') from exc
    if not 1 <= limit <= 100 or offset < 0 or offset > 1_000_000:
        raise NoteError('limit or offset is outside the allowed range.')
    return limit, offset


def body(request):
    return json_object(request, max_bytes=65536, error_class=NoteError)


class NoteAPIView(FieldnotesAPIView):
    domain_errors = FieldnotesAPIView.domain_errors + (NoteError,)


class ExploreView(NoteAPIView):
    def get(self, request):
        query = queries.explore(request.query_params)
        limit, offset = page(request)
        total = query.count()
        notes = list(query[offset:offset + limit])
        liked, saved = queries.viewer_states(request.user if request.user.is_authenticated else None, notes)
        return Response({
            'count': total, 'limit': limit, 'offset': offset,
            'results': [serializers.card(note, note.id in liked, note.id in saved) for note in notes],
        })


class MyNotesView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        limit, offset = page(request)
        query = queries.enriched(Note.objects.filter(publisher=request.user, deleted_at__isnull=True)).order_by('-updated_at', 'id')
        total = query.count()
        notes = list(query[offset:offset + limit])
        liked, saved = queries.viewer_states(request.user, notes)
        return Response({
            'count': total, 'limit': limit, 'offset': offset,
            'results': [dict(serializers.card(note, note.id in liked, note.id in saved), status=note.status) for note in notes],
        })

    def post(self, request):
        note = services.create_note(request.user, body(request))
        return Response(serializers.detail(queries.note_for_read(note.id, request.user), request.user), status=201)


class SavedNotesView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        limit, offset = page(request)
        query = SavedNote.objects.filter(user=request.user).order_by('-created_at', 'note_id')
        total = query.count()
        rows = list(query[offset:offset + limit])
        notes = list(queries.enriched(queries.visible_notes().filter(pk__in=[row.note_id for row in rows])))
        by_id = {note.id: note for note in notes}
        liked, _ = queries.viewer_states(request.user, notes)
        results = [
            {'note_id': str(row.note_id), 'saved_at': row.created_at.isoformat(), 'available': row.note_id in by_id,
             'note': serializers.card(by_id[row.note_id], by_id[row.note_id].id in liked, True) if row.note_id in by_id else None}
            for row in rows
        ]
        return Response({'count': total, 'limit': limit, 'offset': offset, 'results': results})


class MyNoteView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, note_id):
        return Response(serializers.detail(queries.note_for_read(note_id, request.user), request.user))

    def patch(self, request, note_id):
        services.update_note(request.user, note_id, body(request))
        return self.get(request, note_id)

    def delete(self, request, note_id):
        services.delete_note(request.user, note_id)
        return Response({'deleted': True})


class ResourcesView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, note_id):
        data = body(request)
        if set(data) != {'resources'}:
            raise NoteError('A resources array is required.')
        services.replace_resources(request.user, note_id, data['resources'])
        return Response(serializers.detail(queries.note_for_read(note_id, request.user), request.user))


class MyPdfView(NoteAPIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def post(self, request, note_id):
        asset = services.upload_pdf(request.user, note_id, request.FILES.get('pdf'))
        return Response({'pdf': {'url': f'/api/v1/notes/{note_id}/pdf/', 'filename': asset.original_filename, 'page_count': asset.page_count}})

    def delete(self, request, note_id):
        services.remove_pdf(request.user, note_id)
        return Response({'pdf': None})


class PublishView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, note_id):
        services.publish_note(request.user, note_id)
        return Response(serializers.detail(queries.note_for_read(note_id, request.user), request.user))


class ArchiveView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, note_id):
        services.archive_note(request.user, note_id)
        return Response(serializers.detail(queries.note_for_read(note_id, request.user), request.user))


class NoteDetailView(NoteAPIView):
    def get(self, request, note_id):
        user = request.user if request.user.is_authenticated else None
        return Response(serializers.detail(queries.note_for_read(note_id, user), user))


class PdfView(NoteAPIView):
    def get(self, request, note_id):
        user = request.user if request.user.is_authenticated else None
        note = queries.note_for_read(note_id, user)
        asset = NotePdfAsset.objects.filter(note=note).first()
        if asset is None:
            raise NoteError('PDF not found.', 404)
        download = request.query_params.get('download', 'false').lower()
        if download not in {'true', 'false'}:
            raise NoteError('download must be true or false.')
        try:
            file = services.default_storage.open(asset.storage_key, 'rb')
        except OSError as exc:
            raise NoteError('PDF not found.', 404) from exc
        return FileResponse(file, content_type='application/pdf', as_attachment=download == 'true', filename=asset.original_filename)


class LikeView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, note_id):
        return Response(services.set_like(request.user, note_id, True))

    def delete(self, request, note_id):
        return Response(services.set_like(request.user, note_id, False))


class SaveView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, note_id):
        return Response(services.set_saved(request.user, note_id, True))

    def delete(self, request, note_id):
        return Response(services.set_saved(request.user, note_id, False))


class CommentCollectionView(NoteAPIView):
    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method == 'POST' else super().get_permissions()

    def get(self, request, note_id):
        query = comments.list_comments(note_id)
        limit, offset = page(request)
        return Response({
            'count': query.count(), 'limit': limit, 'offset': offset,
            'results': [serializers.comment(comment) for comment in query[offset:offset + limit]],
        })

    def post(self, request, note_id):
        return Response(serializers.comment(comments.create_comment(request.user, note_id, body(request))), status=201)


class CommentDetailView(NoteAPIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, note_id, comment_id):
        return Response(serializers.comment(comments.update_comment(request.user, note_id, comment_id, body(request))))

    def delete(self, request, note_id, comment_id):
        return Response(serializers.comment(comments.delete_comment(request.user, note_id, comment_id)))

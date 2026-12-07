from django.urls import path

from . import views

urlpatterns = [
    path('', views.ExploreView.as_view(), name='note_explore'),
    path('me/', views.MyNotesView.as_view(), name='my_notes'),
    path('me/saved/', views.SavedNotesView.as_view(), name='my_saved_notes'),
    path('me/<uuid:note_id>/', views.MyNoteView.as_view(), name='my_note'),
    path('me/<uuid:note_id>/resources/', views.ResourcesView.as_view(), name='my_note_resources'),
    path('me/<uuid:note_id>/pdf/', views.MyPdfView.as_view(), name='my_note_pdf'),
    path('me/<uuid:note_id>/publish/', views.PublishView.as_view(), name='my_note_publish'),
    path('me/<uuid:note_id>/archive/', views.ArchiveView.as_view(), name='my_note_archive'),
    path('<uuid:note_id>/', views.NoteDetailView.as_view(), name='note_detail'),
    path('<uuid:note_id>/pdf/', views.PdfView.as_view(), name='note_pdf'),
    path('<uuid:note_id>/like/', views.LikeView.as_view(), name='note_like'),
    path('<uuid:note_id>/save/', views.SaveView.as_view(), name='note_save'),
    path('<uuid:note_id>/comments/', views.CommentCollectionView.as_view(), name='note_comments'),
    path('<uuid:note_id>/comments/<uuid:comment_id>/', views.CommentDetailView.as_view(), name='note_comment'),
]

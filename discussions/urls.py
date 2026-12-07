from django.urls import path

from . import views

urlpatterns = [
    path('', views.CollectionView.as_view(), name='discussion_collection'),
    path('me/', views.MineView.as_view(), name='my_discussions'),
    path('<uuid:topic_id>/', views.TopicView.as_view(), name='discussion_detail'),
    path('<uuid:topic_id>/close/', views.CloseView.as_view(), name='discussion_close'),
    path('<uuid:topic_id>/replies/', views.RepliesView.as_view(), name='discussion_replies'),
    path('<uuid:topic_id>/replies/<uuid:reply_id>/', views.ReplyView.as_view(), name='discussion_reply'),
]

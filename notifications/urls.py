from django.urls import path

from . import views

urlpatterns = [
    path('', views.InboxView.as_view(), name='notifications_inbox'),
    path('<uuid:notification_id>/read/', views.ReadView.as_view(), name='notification_read'),
]

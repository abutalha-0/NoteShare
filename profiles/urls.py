from django.urls import path

from . import views

urlpatterns = [
    path('me/', views.MeView.as_view(), name='own_profile'),
    path('me/avatar/', views.MyAvatarView.as_view(), name='own_profile_avatar'),
    path('<uuid:user_id>/', views.PublicView.as_view(), name='public_profile'),
    path('<uuid:user_id>/avatar/', views.PublicAvatarView.as_view(), name='public_profile_avatar'),
]

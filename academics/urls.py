from django.urls import path

from . import views

urlpatterns = [
    path('<str:resource>/', views.CollectionView.as_view(), name='academic_collection'),
    path('<str:resource>/<uuid:item_id>/', views.DetailView.as_view(), name='academic_detail'),
]

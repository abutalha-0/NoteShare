from django.urls import path

from . import views

urlpatterns = [
    path('reports/', views.ReportView.as_view(), name='submit_report'),
    path('cases/', views.CaseListView.as_view(), name='moderation_cases'),
    path('cases/<uuid:case_id>/', views.CaseView.as_view(), name='moderation_case'),
    path('cases/<uuid:case_id>/actions/', views.ActionView.as_view(), name='moderation_action'),
]

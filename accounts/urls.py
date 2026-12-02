from django.urls import path

from . import views

urlpatterns = [
    path('register/', views.RegisterView.as_view(), name='register'),
    path('verify-email/', views.VerifyEmailView.as_view(), name='verify_email'),
    path('resend-verification/', views.ResendVerificationView.as_view(), name='resend_verification'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('refresh/', views.RefreshView.as_view(), name='refresh'),
    path('logout/', views.LogoutView.as_view(), name='logout'),
    path('password-reset/request/', views.RequestPasswordResetView.as_view(), name='request_password_reset'),
    path('password-reset/confirm/', views.ConfirmPasswordResetView.as_view(), name='confirm_password_reset'),
    path('me/', views.MeView.as_view(), name='me'),
]

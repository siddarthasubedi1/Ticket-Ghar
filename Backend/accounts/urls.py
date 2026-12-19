from django.urls import path

from .views import (
    UserRegistrationView,
    UserLoginView,
    UserProfileView,
    UserPasswordChangeView,
    UserLogoutView,
    AuthTokenRefreshView,
)

urlpatterns = [
    path("register/", UserRegistrationView.as_view(), name="register"),
    path("login/", UserLoginView.as_view(), name="login"),
    path("profile/", UserProfileView.as_view(), name="profile"),
    path("change-password/", UserPasswordChangeView.as_view(), name="change-password"),
    path("token/refresh/", AuthTokenRefreshView.as_view(), name="token-refresh"),
    path("logout/", UserLogoutView.as_view(), name="logout"),
]

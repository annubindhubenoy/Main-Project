from django.urls import path
from . import views

urlpatterns = [
    path('signup/', views.signup, name='signup'),
    path('login/', views.login, name='login'),
    path('me/', views.get_current_user, name='me'),
    path('update-profile/', views.update_profile, name='update_profile'),
    path('worker/verification/', views.worker_verification, name='worker_verification'),
    path('worker/profile/', views.worker_profile, name='worker_profile'),
    path('admin/verification-requests/', views.admin_verification_requests, name='admin_verification_requests'),
    path('user/dashboard/', views.user_dashboard, name='user_dashboard'),
    path('worker/dashboard/', views.worker_dashboard, name='worker_dashboard'),
    path('admin/dashboard/', views.admin_dashboard, name='admin_dashboard'),
    path('admin/users/', views.manage_users, name='manage_users'),
    path('admin/users/<int:user_id>/', views.manage_users, name='manage_user_detail'),
    path('admin/workers/', views.admin_workers, name='admin_workers'),
    path('admin/wages/', views.manage_wages, name='manage_wages'),
    path('wages/by-experience/', views.get_wage_by_experience, name='get_wage_by_experience'),
    path('workers/verified/', views.get_verified_workers, name='get_verified_workers'),
]

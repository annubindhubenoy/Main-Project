from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Service, Booking, Review, ExperienceWage, WorkerAvailability


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ['name', 'price']
    search_fields = ['name']


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ['service', 'user', 'worker', 'date', 'status', 'amount']
    list_filter = ['status', 'date']
    search_fields = ['user__name', 'worker__name', 'service__name']


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['user', 'worker', 'booking', 'rating', 'created_at']
    list_filter = ['rating']


@admin.register(ExperienceWage)
class ExperienceWageAdmin(admin.ModelAdmin):
    list_display = ['experience_level', 'minimum_wage', 'hourly_wage', 'daily_wage', 'updated_at']
    search_fields = ['experience_level']


@admin.register(WorkerAvailability)
class WorkerAvailabilityAdmin(admin.ModelAdmin):
    list_display = ['worker', 'date', 'time_slot', 'is_available', 'notes', 'updated_at']
    list_filter = ['is_available', 'time_slot', 'date']
    search_fields = ['worker__name', 'worker__email']
    ordering = ['-date', 'time_slot']


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['email', 'name', 'role', 'is_active', 'date_joined']
    list_filter = ['role', 'is_active', 'is_staff']
    search_fields = ['email', 'name']
    ordering = ['-date_joined']
    
    fieldsets = (
        (None, {'fields': ('email', 'password')}),
        ('Personal info', {'fields': ('name', 'phone')}),
        ('Permissions', {'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Important dates', {'fields': ('last_login', 'date_joined')}),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'name', 'phone', 'role', 'password1', 'password2'),
        }),
    )

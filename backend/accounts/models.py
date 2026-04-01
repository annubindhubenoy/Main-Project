from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class Service(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    
    def __str__(self):
        return self.name


class Booking(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    
    TIME_SLOT_CHOICES = [
        ('morning', 'Morning (6 AM - 12 PM)'),
        ('afternoon', 'Afternoon (12 PM - 4 PM)'),
        ('evening', 'Evening (4 PM - 9 PM)'),
        ('full_day', 'Full Day'),
    ]
    
    user = models.ForeignKey('User', on_delete=models.CASCADE, related_name='bookings')
    service = models.ForeignKey(Service, on_delete=models.CASCADE, related_name='bookings')
    worker = models.ForeignKey('User', on_delete=models.SET_NULL, null=True, blank=True, related_name='worker_bookings')
    date = models.DateField()
    time_slot = models.CharField(max_length=20, choices=TIME_SLOT_CHOICES, default='full_day')
    service_address = models.TextField(default='')
    service_description = models.TextField(blank=True, default='')
    work_hours = models.IntegerField(default=8)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.service.name} - {self.user.name} with {self.worker.name if self.worker else 'No worker'}"


class Review(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey('User', on_delete=models.CASCADE, related_name='reviews_given')
    worker = models.ForeignKey('User', on_delete=models.CASCADE, related_name='reviews_received')
    rating = models.IntegerField()
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Review by {self.user.name} for {self.worker.name}"


class ExperienceWage(models.Model):
    """Admin-defined wages for each experience level"""
    EXPERIENCE_CHOICES = [
        ('Fresher (1-6 Months)', 'Fresher (1-6 Months)'),
        ('Intermediate (6 Months - 2 Years)', 'Intermediate (6 Months - 2 Years)'),
        ('Experienced (2-5 Years)', 'Experienced (2-5 Years)'),
        ('Professional (5+ Years)', 'Professional (5+ Years)'),
    ]
    
    experience_level = models.CharField(max_length=100, choices=EXPERIENCE_CHOICES, unique=True)
    minimum_wage = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    hourly_wage = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    daily_wage = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.experience_level} - ₹{self.daily_wage}/day"


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'admin')
        return self.create_user(email, password, **extra_fields)


class WorkerAvailability(models.Model):
    """Worker availability calendar - tracks which days and time slots a worker is available"""
    TIME_SLOT_CHOICES = [
        ('morning', 'Morning (6 AM - 12 PM)'),
        ('afternoon', 'Afternoon (12 PM - 4 PM)'),
        ('evening', 'Evening (4 PM - 9 PM)'),
        ('full_day', 'Full Day'),
    ]
    
    worker = models.ForeignKey('User', on_delete=models.CASCADE, related_name='availability')
    date = models.DateField()
    time_slot = models.CharField(max_length=20, choices=TIME_SLOT_CHOICES, default='full_day')
    is_available = models.BooleanField(default=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['worker', 'date', 'time_slot']
        ordering = ['date', 'time_slot']
    
    def __str__(self):
        return f"{self.worker.name} - {self.date} - {self.get_time_slot_display()} - {'Available' if self.is_available else 'Unavailable'}"


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ('user', 'User'),
        ('worker', 'Worker'),
        ('admin', 'Admin'),
    ]
    
    VERIFICATION_STATUS_CHOICES = [
        ('not_submitted', 'Not Submitted'),
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
        ('reverification', 'Re-verification Required'),
    ]

    email = models.EmailField(unique=True)
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=20, blank=True)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='user')
    
    # Worker verification fields
    district = models.CharField(max_length=100, blank=True)
    job_role = models.CharField(max_length=100, blank=True)
    location = models.CharField(max_length=255, blank=True)
    location_lat = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    location_lng = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    experience = models.CharField(max_length=50, blank=True)
    wage = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_STATUS_CHOICES, default='not_submitted')
    rejection_reason = models.TextField(blank=True)
    
    # File uploads
    profile_picture = models.ImageField(upload_to='worker_profiles/', blank=True, null=True)
    identity_document = models.ImageField(upload_to='worker_documents/', blank=True, null=True)
    
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(null=True, blank=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['name']

    def __str__(self):
        return self.email

from django.core.management.base import BaseCommand
from accounts.models import User


class Command(BaseCommand):
    help = 'Create a permanent admin user'

    def handle(self, *args, **kwargs):
        admin_email = 'admin@homeservicehub.com'
        admin_password = 'admin123'
        admin_name = 'Admin'
        
        # Check if admin already exists
        if User.objects.filter(email=admin_email).exists():
            self.stdout.write(self.style.WARNING(f'Admin user {admin_email} already exists'))
            # Update password to ensure it's correct
            admin = User.objects.get(email=admin_email)
            admin.set_password(admin_password)
            admin.is_staff = True
            admin.is_superuser = True
            admin.role = 'admin'
            admin.save()
            self.stdout.write(self.style.SUCCESS(f'Admin password reset to: {admin_password}'))
        else:
            # Create new admin user
            admin = User.objects.create_superuser(
                email=admin_email,
                password=admin_password,
                name=admin_name,
                role='admin'
            )
            self.stdout.write(self.style.SUCCESS(f'Admin user created successfully!'))
            self.stdout.write(f'Email: {admin_email}')
            self.stdout.write(f'Password: {admin_password}')

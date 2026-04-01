import jwt
import datetime
from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.hashers import make_password
from django.db import models
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import User, Booking, Review, Service, ExperienceWage, WorkerAvailability
from django.db.models import Q


def generate_token(user):
    """Generate JWT token for user"""
    payload = {
        'user_id': user.id,
        'email': user.email,
        'role': user.role,
        'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=settings.JWT_EXPIRATION_HOURS),
        'iat': datetime.datetime.utcnow()
    }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token


def decode_token(token):
    """Decode and verify JWT token"""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


@api_view(['POST'])
def signup(request):
    """Register a new user"""
    data = request.data
    
    # Validate required fields
    required_fields = ['email', 'password', 'name']
    for field in required_fields:
        if not data.get(field):
            return Response(
                {'error': f'{field.capitalize()} is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    # Check if email already exists
    if User.objects.filter(email=data['email'].lower()).exists():
        return Response(
            {'error': 'Email already registered'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Validate role
    role = data.get('role', 'user')
    if role not in ['user', 'worker']:
        return Response(
            {'error': 'Invalid role. Must be "user" or "worker"'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create user
    try:
        user = User.objects.create(
            email=data['email'].lower(),
            name=data['name'],
            phone=data.get('phone', ''),
            role=role,
            password=make_password(data['password'])
        )
        
        # Generate token
        token = generate_token(user)
        
        return Response({
            'message': 'User registered successfully',
            'token': token,
            'user': {
                'id': user.id,
                'email': user.email,
                'name': user.name,
                'role': user.role,
                'phone': user.phone
            }
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
def login(request):
    """Login user and return JWT token"""
    data = request.data
    
    # Validate required fields
    email = data.get('email', '').lower().strip()
    password = data.get('password')
    
    if not email or not password:
        return Response(
            {'error': 'Email and password are required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Authenticate user
    try:
        user = User.objects.get(email=email)
        
        if not user.check_password(password):
            return Response(
                {'error': 'Invalid password'},
                status=status.HTTP_401_UNAUTHORIZED
            )
        
        # Generate token
        token = generate_token(user)
        
        # Build user response
        user_data = {
            'id': user.id,
            'email': user.email,
            'name': user.name,
            'role': user.role,
            'phone': user.phone
        }
        
        # Add verification status for workers
        if user.role == 'worker':
            user_data['verification_status'] = user.verification_status if user.verification_status else 'pending'
        
        return Response({
            'message': 'Login successful',
            'token': token,
            'user': user_data
        })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Email not found. Please check your email or sign up.'},
            status=status.HTTP_401_UNAUTHORIZED
        )


@api_view(['GET'])
def user_dashboard(request):
    """Get user dashboard data"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        user = User.objects.get(id=payload['user_id'])
        
        # Get user's bookings
        bookings = Booking.objects.filter(user=user).order_by('-date')
        
        # Calculate stats
        total_bookings = bookings.count()
        completed_bookings = bookings.filter(status='completed').count()
        upcoming_bookings = bookings.filter(status__in=['pending', 'confirmed']).count()
        reviews_given = Review.objects.filter(user=user).count()
        
        # Format recent bookings
        recent_bookings = []
        for booking in bookings[:5]:
            recent_bookings.append({
                'id': booking.id,
                'service': booking.service.name,
                'worker': booking.worker.name if booking.worker else 'Not assigned',
                'date': booking.date.strftime('%Y-%m-%d'),
                'status': booking.status.capitalize(),
                'amount': f"₹{booking.amount}"
            })
        
        return Response({
            'user': {
                'id': user.id,
                'name': user.name,
                'email': user.email,
                'role': user.role,
            },
            'stats': {
                'total_bookings': total_bookings,
                'completed': completed_bookings,
                'upcoming': upcoming_bookings,
                'reviews_given': reviews_given,
            },
            'recent_bookings': recent_bookings
        })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
def admin_dashboard(request):
    """Get admin dashboard data"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        admin = User.objects.get(id=payload['user_id'], role='admin')
        
        # Get stats
        total_users = User.objects.filter(role='user').count()
        total_workers = User.objects.filter(role='worker').count()
        total_bookings = Booking.objects.count()
        
        # Verification counts by status
        pending_count = User.objects.filter(role='worker', verification_status='pending').count()
        verified_count = User.objects.filter(role='worker', verification_status='verified').count()
        rejected_count = User.objects.filter(role='worker', verification_status='rejected').count()
        reverification_count = User.objects.filter(role='worker', verification_status='reverification').count()
        not_submitted_count = User.objects.filter(role='worker', verification_status='not_submitted').count()
        
        # Revenue calculations
        from django.db.models import Sum
        revenue_this_month = Booking.objects.filter(
            status='completed',
            date__month=datetime.datetime.now().month
        ).aggregate(Sum('amount'))['amount__sum'] or 0
        
        avg_booking_value = Booking.objects.filter(
            status='completed'
        ).aggregate(models.Avg('amount'))['amount__avg'] or 0
        
        # Get recent verification history (last 10 workers with their verification status)
        recent_workers = User.objects.filter(role='worker').order_by('-date_joined')[:10]
        verification_history = []
        for worker in recent_workers:
            status_display = worker.verification_status if worker.verification_status else 'not_submitted'
            status_label = status_display.replace('_', ' ').title()
            
            verification_history.append({
                'id': worker.id,
                'name': worker.name,
                'email': worker.email,
                'job_role': worker.job_role or 'Not specified',
                'district': worker.district or 'Not specified',
                'experience': worker.experience or 'Not specified',
                'status': status_label,
                'status_code': status_display,
                'date_joined': worker.date_joined.isoformat(),
            })
        
        return Response({
            'admin': {
                'id': admin.id,
                'name': admin.name,
                'email': admin.email,
                'role': admin.role,
            },
            'stats': {
                'total_users': total_users,
                'total_workers': total_workers,
                'pending_verifications': pending_count,
                'verified_workers': verified_count,
                'rejected_workers': rejected_count,
                'reverification_required': reverification_count,
                'not_submitted': not_submitted_count,
                'total_bookings': total_bookings,
            },
            'revenue': {
                'this_month': f"₹{revenue_this_month:,.0f}",
                'avg_booking_value': f"₹{avg_booking_value:.0f}",
                'worker_satisfaction': '4.6/5'
            },
            'verification_history': verification_history
        })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Admin not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['POST', 'GET'])
def worker_verification(request):
    """Submit or get worker verification details"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        worker = User.objects.get(id=payload['user_id'], role='worker')
        
        if request.method == 'GET':
            return Response({
                'district': worker.district,
                'job_role': worker.job_role,
                'location': worker.location,
                'location_lat': str(worker.location_lat) if worker.location_lat else None,
                'location_lng': str(worker.location_lng) if worker.location_lng else None,
                'experience': worker.experience,
                'verification_status': worker.verification_status,
                'rejection_reason': worker.rejection_reason,
                'profile_picture': worker.profile_picture.url if worker.profile_picture else None,
                'identity_document': worker.identity_document.url if worker.identity_document else None,
            })
        
        elif request.method == 'POST':
            data = request.data
            
            # Check if already pending or verified (prevent duplicate submissions)
            if worker.verification_status == 'pending':
                return Response(
                    {'error': 'Your verification is already pending review. Please wait for admin approval.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            if worker.verification_status == 'verified':
                return Response(
                    {'error': 'You are already verified.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Validate required fields
            required_fields = ['district', 'job_role', 'location', 'experience']
            missing_fields = [field for field in required_fields if not data.get(field)]
            if missing_fields:
                return Response(
                    {'error': f'Missing required fields: {", ".join(missing_fields)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            worker.district = data.get('district', worker.district)
            worker.job_role = data.get('job_role', worker.job_role)
            worker.location = data.get('location', worker.location)
            
            # Handle location coordinates - convert empty strings to None
            location_lat = data.get('location_lat', '')
            location_lng = data.get('location_lng', '')
            
            # Handle both string 'null' and empty values from FormData
            if location_lat and location_lat not in ['', 'null', 'undefined']:
                try:
                    worker.location_lat = float(location_lat)
                except (ValueError, TypeError):
                    worker.location_lat = None
            else:
                worker.location_lat = None
                
            if location_lng and location_lng not in ['', 'null', 'undefined']:
                try:
                    worker.location_lng = float(location_lng)
                except (ValueError, TypeError):
                    worker.location_lng = None
            else:
                worker.location_lng = None
            
            worker.experience = data.get('experience', worker.experience)
            
            # Handle file uploads
            if 'profile_picture' in request.FILES:
                worker.profile_picture = request.FILES['profile_picture']
            if 'identity_document' in request.FILES:
                worker.identity_document = request.FILES['identity_document']
            
            # Set status to pending for new submissions or re-submissions
            if worker.verification_status in ['not_submitted', 'rejected', 'reverification', '']:
                worker.verification_status = 'pending'
                worker.rejection_reason = ''
            
            try:
                worker.save()
            except Exception as e:
                return Response(
                    {'error': f'Failed to save verification: {str(e)}'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
            
            return Response({
                'message': 'Verification details submitted successfully',
                'verification_status': worker.verification_status,
            })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': f'Server error: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET', 'POST'])
def admin_verification_requests(request):
    """Admin: Get all verification requests and handle accept/reject"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        admin = User.objects.get(id=payload['user_id'], role='admin')
        
        if request.method == 'GET':
            status_filter = request.query_params.get('status', 'pending')
            workers = User.objects.filter(role='worker')
            
            if status_filter != 'all':
                workers = workers.filter(verification_status=status_filter)
            
            requests_data = []
            for worker in workers:
                requests_data.append({
                    'id': worker.id,
                    'name': worker.name,
                    'email': worker.email,
                    'phone': worker.phone,
                    'district': worker.district,
                    'job_role': worker.job_role,
                    'location': worker.location,
                    'experience': worker.experience,
                    'wage': str(worker.wage) if worker.wage else None,
                    'verification_status': worker.verification_status,
                    'rejection_reason': worker.rejection_reason,
                    'profile_picture': worker.profile_picture.url if worker.profile_picture else None,
                    'identity_document': worker.identity_document.url if worker.identity_document else None,
                    'date_joined': worker.date_joined.isoformat(),
                })
            
            return Response(requests_data)
        
        elif request.method == 'POST':
            data = request.data
            worker_id = data.get('worker_id')
            action = data.get('action')  # 'accept' or 'reject'
            reason = data.get('reason', '')
            
            try:
                worker = User.objects.get(id=worker_id, role='worker')
                
                if action == 'accept':
                    worker.verification_status = 'verified'
                    worker.verified_at = datetime.datetime.now()
                    worker.rejection_reason = ''
                    
                    # Set wage based on experience level if not already set
                    if not worker.wage and worker.experience:
                        try:
                            wage_config = ExperienceWage.objects.get(experience_level=worker.experience)
                            worker.wage = wage_config.daily_wage
                        except ExperienceWage.DoesNotExist:
                            pass
                    
                    message = 'Worker verified successfully'
                elif action == 'reject':
                    worker.verification_status = 'rejected'
                    worker.rejection_reason = reason
                    message = 'Worker rejected successfully'
                else:
                    return Response(
                        {'error': 'Invalid action'},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                
                worker.save()
                
                return Response({
                    'message': message,
                    'worker': {
                        'id': worker.id,
                        'name': worker.name,
                        'verification_status': worker.verification_status,
                    }
                })
                
            except User.DoesNotExist:
                return Response(
                    {'error': 'Worker not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Admin not found'},
            status=status.HTTP_403_FORBIDDEN
        )


@api_view(['GET', 'DELETE'])
def admin_workers(request):
    """Admin: Get all registered workers with their verification status or delete a worker"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        admin = User.objects.get(id=payload['user_id'], role='admin')
        
        if request.method == 'GET':
            # Get all workers
            workers = User.objects.filter(role='worker').order_by('-date_joined')
            
            workers_data = []
            for worker in workers:
                workers_data.append({
                    'id': worker.id,
                    'name': worker.name,
                    'email': worker.email,
                    'phone': worker.phone,
                    'district': worker.district,
                    'job_role': worker.job_role,
                    'location': worker.location,
                    'experience': worker.experience,
                    'wage': str(worker.wage) if worker.wage else None,
                    'verification_status': worker.verification_status,
                    'rejection_reason': worker.rejection_reason,
                    'profile_picture': worker.profile_picture.url if worker.profile_picture else None,
                    'identity_document': worker.identity_document.url if worker.identity_document else None,
                    'date_joined': worker.date_joined.isoformat(),
                    'is_active': worker.is_active,
                })
            
            return Response(workers_data)
        
        elif request.method == 'DELETE':
            # Delete a worker
            worker_id = request.query_params.get('worker_id')
            if not worker_id:
                return Response(
                    {'error': 'Worker ID is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            try:
                worker = User.objects.get(id=worker_id, role='worker')
                worker_name = worker.name
                worker.delete()
                return Response({
                    'message': f'Worker "{worker_name}" deleted successfully'
                })
            except User.DoesNotExist:
                return Response(
                    {'error': 'Worker not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Admin not found'},
            status=status.HTTP_403_FORBIDDEN
        )


@api_view(['GET', 'PUT', 'DELETE'])
def manage_users(request, user_id=None):
    """Manage users - List all users, update or delete a specific user"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        admin = User.objects.get(id=payload['user_id'], role='admin')
        
        if request.method == 'GET':
            # List all users or get specific user
            if user_id:
                try:
                    user = User.objects.get(id=user_id)
                    return Response({
                        'id': user.id,
                        'name': user.name,
                        'email': user.email,
                        'phone': user.phone,
                        'role': user.role,
                        'is_active': user.is_active,
                        'date_joined': user.date_joined.isoformat()
                    })
                except User.DoesNotExist:
                    return Response(
                        {'error': 'User not found'},
                        status=status.HTTP_404_NOT_FOUND
                    )
            else:
                # List only regular users (role='user')
                users = User.objects.filter(role='user').order_by('-date_joined')
                
                users_data = []
                for user in users:
                    users_data.append({
                        'id': user.id,
                        'name': user.name,
                        'email': user.email,
                        'phone': user.phone,
                        'role': user.role,
                        'is_active': user.is_active,
                        'date_joined': user.date_joined.isoformat()
                    })
                return Response(users_data)
        
        elif request.method == 'PUT':
            # Update user
            if not user_id:
                return Response(
                    {'error': 'User ID required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            try:
                user = User.objects.get(id=user_id)
                data = request.data
                
                if 'name' in data:
                    user.name = data['name']
                if 'email' in data:
                    user.email = data['email']
                if 'phone' in data:
                    user.phone = data['phone']
                if 'role' in data:
                    user.role = data['role']
                if 'is_active' in data:
                    user.is_active = data['is_active']
                
                user.save()
                
                return Response({
                    'message': 'User updated successfully',
                    'user': {
                        'id': user.id,
                        'name': user.name,
                        'email': user.email,
                        'phone': user.phone,
                        'role': user.role,
                        'is_active': user.is_active,
                        'date_joined': user.date_joined.isoformat()
                    }
                })
            except User.DoesNotExist:
                return Response(
                    {'error': 'User not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
        
        elif request.method == 'DELETE':
            # Delete user
            if not user_id:
                return Response(
                    {'error': 'User ID required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            try:
                user = User.objects.get(id=user_id)
                # Prevent admin from deleting themselves
                if user.id == admin.id:
                    return Response(
                        {'error': 'Cannot delete your own admin account'},
                        status=status.HTTP_403_FORBIDDEN
                    )
                user.delete()
                return Response({'message': 'User deleted successfully'})
            except User.DoesNotExist:
                return Response(
                    {'error': 'User not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Admin not found'},
            status=status.HTTP_403_FORBIDDEN
        )


@api_view(['GET'])
def worker_dashboard(request):
    """Get worker dashboard data"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        worker = User.objects.get(id=payload['user_id'], role='worker')
        
        # Get worker's bookings
        bookings = Booking.objects.filter(worker=worker).order_by('-date')
        
        # Calculate stats
        total_jobs = bookings.count()
        completed_jobs = bookings.filter(status='completed').count()
        this_month_jobs = bookings.filter(
            status='completed',
            date__month=datetime.datetime.now().month
        ).count()
        
        # Calculate average rating
        reviews = Review.objects.filter(worker=worker)
        avg_rating = reviews.aggregate(models.Avg('rating'))['rating__avg'] or 0
        
        # Calculate total earnings
        total_earned = bookings.filter(status='completed').aggregate(
            models.Sum('amount')
        )['amount__sum'] or 0
        
        # Format recent requests
        recent_requests = []
        for booking in bookings[:5]:
            recent_requests.append({
                'id': booking.id,
                'user': booking.user.name,
                'user_phone': booking.user.phone,
                'service': booking.service.name,
                'date': booking.date.strftime('%Y-%m-%d'),
                'time_slot': booking.get_time_slot_display(),
                'service_address': booking.service_address,
                'service_description': booking.service_description,
                'work_hours': booking.work_hours,
                'total_amount': str(booking.total_amount),
                'status': booking.status,
            })
        
        # Get verification status
        verification_status = worker.verification_status if worker.verification_status else 'pending'
        
        return Response({
            'worker': {
                'id': worker.id,
                'name': worker.name,
                'email': worker.email,
                'role': worker.role,
            },
            'verification_status': verification_status,
            'rejection_reason': worker.rejection_reason if verification_status in ['rejected', 'reverification'] else '',
            'verification': {
                'status': 'Verified' if verification_status == 'verified' else 'Pending',
                'experience': worker.experience if worker.experience else '2+ Years',
                'type': 'Professional'
            },
            'stats': {
                'total_jobs': total_jobs,
                'this_month': this_month_jobs,
                'avg_rating': round(avg_rating, 1) if avg_rating else 4.8,
                'total_earned': f"₹{total_earned}"
            },
            'monthly_goal': {
                'completed': this_month_jobs,
                'target': 10,
                'percentage': min(int((this_month_jobs / 10) * 100), 100)
            },
            'recent_requests': recent_requests
        })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
def get_current_user(request):
    """Get current authenticated user"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        user = User.objects.get(id=payload['user_id'])
        return Response({
            'id': user.id,
            'email': user.email,
            'name': user.name,
            'role': user.role,
            'phone': user.phone,
            'date_joined': user.date_joined.isoformat()
        })
    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['PUT'])
def update_profile(request):
    """Update user profile"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        user = User.objects.get(id=payload['user_id'])
        data = request.data
        
        # Update fields
        if 'name' in data:
            user.name = data['name']
        if 'phone' in data:
            user.phone = data['phone']
        
        user.save()
        
        return Response({
            'id': user.id,
            'email': user.email,
            'name': user.name,
            'role': user.role,
            'phone': user.phone,
            'date_joined': user.date_joined.isoformat()
        })
    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET', 'PUT'])
def worker_profile(request):
    """Get or update worker profile details"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        worker = User.objects.get(id=payload['user_id'], role='worker')
        
        if request.method == 'GET':
            return Response({
                'id': worker.id,
                'name': worker.name,
                'email': worker.email,
                'phone': worker.phone,
                'district': worker.district,
                'job_role': worker.job_role,
                'experience': worker.experience,
                'location': worker.location,
                'verification_status': worker.verification_status,
                'wage': str(worker.wage) if worker.wage else None,
            })
        
        elif request.method == 'PUT':
            data = request.data
            
            # Update basic profile fields
            if 'name' in data:
                worker.name = data['name']
            if 'phone' in data:
                worker.phone = data['phone']
            if 'district' in data:
                worker.district = data['district']
            if 'job_role' in data:
                worker.job_role = data['job_role']
            if 'experience' in data:
                worker.experience = data['experience']
                # Update wage based on new experience level
                if worker.experience:
                    try:
                        wage_config = ExperienceWage.objects.get(experience_level=worker.experience)
                        worker.wage = wage_config.daily_wage
                    except ExperienceWage.DoesNotExist:
                        pass
            
            worker.save()
            
            return Response({
                'message': 'Profile updated successfully',
                'id': worker.id,
                'name': worker.name,
                'email': worker.email,
                'phone': worker.phone,
                'district': worker.district,
                'job_role': worker.job_role,
                'experience': worker.experience,
                'wage': str(worker.wage) if worker.wage else None,
            })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET', 'POST'])
def manage_wages(request):
    """Admin: Get or update wages for experience levels"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        admin = User.objects.get(id=payload['user_id'], role='admin')
        
        if request.method == 'GET':
            wages = ExperienceWage.objects.all().order_by('daily_wage')
            return Response([{
                'id': w.id,
                'experience_level': w.experience_level,
                'minimum_wage': str(w.minimum_wage),
                'hourly_wage': str(w.hourly_wage),
                'daily_wage': str(w.daily_wage),
                'updated_at': w.updated_at.isoformat()
            } for w in wages])
        
        elif request.method == 'POST':
            data = request.data
            experience_level = data.get('experience_level')
            minimum_wage = data.get('minimum_wage', 0)
            hourly_wage = data.get('hourly_wage', 0)
            daily_wage = data.get('daily_wage', 0)
            
            if not experience_level:
                return Response(
                    {'error': 'Experience level is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Update or create wage
            wage, created = ExperienceWage.objects.update_or_create(
                experience_level=experience_level,
                defaults={
                    'minimum_wage': minimum_wage,
                    'hourly_wage': hourly_wage,
                    'daily_wage': daily_wage
                }
            )
            
            return Response({
                'message': 'Wage updated successfully',
                'experience_level': wage.experience_level,
                'minimum_wage': str(wage.minimum_wage),
                'hourly_wage': str(wage.hourly_wage),
                'daily_wage': str(wage.daily_wage)
            })
            
    except User.DoesNotExist:
        return Response(
            {'error': 'Admin access required'},
            status=status.HTTP_403_FORBIDDEN
        )


@api_view(['GET'])
def get_wage_by_experience(request):
    """Get wage for a specific experience level"""
    experience_level = request.query_params.get('experience')
    
    if not experience_level:
        return Response(
            {'error': 'Experience level is required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        wage = ExperienceWage.objects.get(experience_level=experience_level)
        return Response({
            'experience_level': wage.experience_level,
            'minimum_wage': str(wage.minimum_wage),
            'hourly_wage': str(wage.hourly_wage),
            'daily_wage': str(wage.daily_wage)
        })
    except ExperienceWage.DoesNotExist:
        return Response(
            {'error': 'Wage not set for this experience level'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
def get_verified_workers(request):
    """Get verified workers for users to book with optional filtering"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        # Verify user is authenticated (any role can view verified workers)
        user = User.objects.get(id=payload['user_id'])
        
        # Get filter parameters from query string
        job_role = request.query_params.get('job_role', '')
        district = request.query_params.get('district', '')
        location = request.query_params.get('location', '')
        
        # Build filter query
        filters = {
            'role': 'worker',
            'verification_status': 'verified'
        }
        
        # Apply job_role filter if provided
        if job_role:
            filters['job_role__iexact'] = job_role
        
        # Apply district filter if provided
        if district:
            filters['district__iexact'] = district
        
        # Get filtered verified workers
        verified_workers = User.objects.filter(**filters).values(
            'id', 'name', 'email', 'phone', 'district', 'job_role',
            'location', 'experience', 'wage', 'profile_picture'
        )
        
        # Format response
        workers_list = []
        for worker in verified_workers:
            # Apply location filter if provided (case-insensitive contains)
            if location and location.lower() not in (worker['location'] or '').lower():
                continue
            
            # Get wage details from ExperienceWage model based on experience level
            wage_details = {
                'minimum_wage': None,
                'hourly_wage': None,
                'daily_wage': None
            }
            if worker['experience']:
                try:
                    exp_wage = ExperienceWage.objects.get(experience_level=worker['experience'])
                    wage_details = {
                        'minimum_wage': str(exp_wage.minimum_wage),
                        'hourly_wage': str(exp_wage.hourly_wage),
                        'daily_wage': str(exp_wage.daily_wage)
                    }
                except ExperienceWage.DoesNotExist:
                    pass
                
            workers_list.append({
                'id': worker['id'],
                'name': worker['name'],
                'email': worker['email'],
                'phone': worker['phone'],
                'district': worker['district'] or '',
                'job_role': worker['job_role'] or '',
                'location': worker['location'] or '',
                'experience': worker['experience'] or '',
                'wage': str(worker['wage']) if worker['wage'] else None,
                'minimum_wage': wage_details['minimum_wage'],
                'hourly_wage': wage_details['hourly_wage'],
                'daily_wage': wage_details['daily_wage'],
                'profile_picture': f"/media/{worker['profile_picture']}" if worker['profile_picture'] else None,
                'verification_status': 'verified'
            })
        
        return Response(workers_list)
        
    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET', 'POST'])
def worker_availability(request):
    """Get or update worker availability calendar with time slots"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        worker = User.objects.get(id=payload['user_id'], role='worker')
        
        if request.method == 'GET':
            # Get year and month from query params (default to current month)
            year = request.query_params.get('year')
            month = request.query_params.get('month')
            
            if not year or not month:
                now = datetime.datetime.now()
                year = now.year
                month = now.month
            else:
                year = int(year)
                month = int(month)
            
            # Get all availability records for the month
            availabilities = WorkerAvailability.objects.filter(
                worker=worker,
                date__year=year,
                date__month=month
            )
            
            # Format availability data by date and time slots
            availability_by_date = {}
            for avail in availabilities:
                date_str = avail.date.strftime('%Y-%m-%d')
                if date_str not in availability_by_date:
                    availability_by_date[date_str] = {
                        'morning': None,
                        'afternoon': None,
                        'evening': None,
                        'full_day': None
                    }
                
                availability_by_date[date_str][avail.time_slot] = {
                    'id': avail.id,
                    'is_available': avail.is_available,
                    'notes': avail.notes,
                    'time_slot': avail.time_slot
                }
            
            # Convert to list format
            availability_data = []
            for date_str, slots in availability_by_date.items():
                availability_data.append({
                    'date': date_str,
                    'slots': slots
                })
            
            return Response({
                'year': year,
                'month': month,
                'availability': availability_data
            })
        
        elif request.method == 'POST':
            data = request.data
            availability_updates = data.get('availability', [])
            
            if not availability_updates:
                return Response(
                    {'error': 'Availability data is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            updated_count = 0
            for update in availability_updates:
                date_str = update.get('date')
                time_slot = update.get('time_slot', 'full_day')
                is_available = update.get('is_available', True)
                notes = update.get('notes', '')
                
                if not date_str:
                    continue
                
                try:
                    date = datetime.datetime.strptime(date_str, '%Y-%m-%d').date()
                    
                    # Update or create availability record
                    availability, created = WorkerAvailability.objects.update_or_create(
                        worker=worker,
                        date=date,
                        time_slot=time_slot,
                        defaults={
                            'is_available': is_available,
                            'notes': notes
                        }
                    )
                    updated_count += 1
                    
                except ValueError:
                    continue
            
            return Response({
                'message': f'Availability updated successfully',
                'updated_count': updated_count
            })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': f'Server error: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
def get_worker_details(request, worker_id):
    """Get detailed worker information for booking page"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        worker = User.objects.get(id=worker_id, role='worker')
        
        # Get wage details
        wage_details = {
            'minimum_wage': None,
            'hourly_wage': None,
            'daily_wage': None
        }
        if worker.experience:
            try:
                exp_wage = ExperienceWage.objects.get(experience_level=worker.experience)
                wage_details = {
                    'minimum_wage': str(exp_wage.minimum_wage),
                    'hourly_wage': str(exp_wage.hourly_wage),
                    'daily_wage': str(exp_wage.daily_wage)
                }
            except ExperienceWage.DoesNotExist:
                pass
        
        return Response({
            'id': worker.id,
            'name': worker.name,
            'email': worker.email,
            'phone': worker.phone,
            'district': worker.district or '',
            'job_role': worker.job_role or '',
            'location': worker.location or '',
            'experience': worker.experience or '',
            'wage': str(worker.wage) if worker.wage else None,
            'hourly_wage': wage_details['hourly_wage'],
            'daily_wage': wage_details['daily_wage'],
            'profile_picture': f"/media/{worker.profile_picture}" if worker.profile_picture else None,
            'verification_status': worker.verification_status,
        })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
def get_worker_availability_for_booking(request, worker_id):
    """Get worker availability for a specific month (for booking calendar)"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        # Get year and month from query params (default to current month)
        year = request.query_params.get('year')
        month = request.query_params.get('month')
        
        if not year or not month:
            now = datetime.datetime.now()
            year = now.year
            month = now.month
        else:
            year = int(year)
            month = int(month)
        
        # Get worker's availability for the month
        availabilities = WorkerAvailability.objects.filter(
            worker_id=worker_id,
            date__year=year,
            date__month=month,
            is_available=True
        )
        
        # Format available dates with time slots
        available_dates = {}
        for avail in availabilities:
            date_str = avail.date.strftime('%Y-%m-%d')
            if date_str not in available_dates:
                available_dates[date_str] = []
            available_dates[date_str].append(avail.time_slot)
        
        return Response({
            'year': year,
            'month': month,
            'available_dates': available_dates
        })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['POST'])
def create_booking(request, worker_id):
    """Create a new booking with a worker"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        user = User.objects.get(id=payload['user_id'])
        worker = User.objects.get(id=worker_id, role='worker')
        
        data = request.data
        
        # Validate required fields
        required_fields = ['date', 'time_slot', 'service_address', 'work_hours']
        missing_fields = [field for field in required_fields if not data.get(field)]
        if missing_fields:
            return Response(
                {'error': f'Missing required fields: {", ".join(missing_fields)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate worker availability
        booking_date = datetime.datetime.strptime(data['date'], '%Y-%m-%d').date()
        time_slot = data.get('time_slot', 'full_day')
        
        availability_exists = WorkerAvailability.objects.filter(
            worker=worker,
            date=booking_date,
            time_slot=time_slot,
            is_available=True
        ).exists()
        
        if not availability_exists:
            # Check if worker has full_day availability
            availability_exists = WorkerAvailability.objects.filter(
                worker=worker,
                date=booking_date,
                time_slot='full_day',
                is_available=True
            ).exists()
        
        if not availability_exists:
            return Response(
                {'error': 'Worker is not available on the selected date/time slot'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Get or create service
        service_name = data.get('service', worker.job_role or 'General Service')
        service, created = Service.objects.get_or_create(
            name=service_name,
            defaults={'description': f'{service_name} service', 'price': worker.wage or 0}
        )
        
        # Calculate total amount based on work hours and worker's hourly wage
        work_hours = int(data['work_hours'])
        hourly_wage = float(worker.wage or 0) / 8  # Assuming 8 hours per day
        total_amount = hourly_wage * work_hours
        
        # Create booking
        booking = Booking.objects.create(
            user=user,
            worker=worker,
            service=service,
            date=booking_date,
            time_slot=time_slot,
            service_address=data['service_address'],
            service_description=data.get('service_description', ''),
            work_hours=work_hours,
            total_amount=total_amount,
            amount=total_amount,
            status='pending'
        )
        
        return Response({
            'message': 'Booking request sent successfully',
            'booking': {
                'id': booking.id,
                'worker_name': worker.name,
                'service': service.name,
                'date': booking.date.strftime('%Y-%m-%d'),
                'time_slot': booking.get_time_slot_display(),
                'service_address': booking.service_address,
                'work_hours': booking.work_hours,
                'total_amount': str(booking.total_amount),
                'status': booking.status
            }
        }, status=status.HTTP_201_CREATED)
        
    except User.DoesNotExist as e:
        return Response(
            {'error': 'User or worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    except ValueError as e:
        return Response(
            {'error': f'Invalid data format: {str(e)}'},
            status=status.HTTP_400_BAD_REQUEST
        )
    except Exception as e:
        return Response(
            {'error': f'Server error: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
def get_user_bookings(request):
    """Get all bookings for the authenticated user"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        user = User.objects.get(id=payload['user_id'])
        
        # Get all bookings for this user
        bookings = Booking.objects.filter(user=user).order_by('-created_at')
        
        bookings_data = []
        for booking in bookings:
            bookings_data.append({
                'id': booking.id,
                'worker': {
                    'id': booking.worker.id if booking.worker else None,
                    'name': booking.worker.name if booking.worker else 'Not assigned',
                },
                'service': booking.service.name,
                'date': booking.date.strftime('%Y-%m-%d'),
                'time_slot': booking.get_time_slot_display(),
                'service_address': booking.service_address,
                'service_description': booking.service_description,
                'work_hours': booking.work_hours,
                'total_amount': str(booking.total_amount),
                'status': booking.status,
                'created_at': booking.created_at.isoformat()
            })
        
        return Response(bookings_data)
        
    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
def get_worker_bookings(request):
    """Get all booking requests for the authenticated worker"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        worker = User.objects.get(id=payload['user_id'], role='worker')
        
        # Get all bookings for this worker
        bookings = Booking.objects.filter(worker=worker).order_by('-created_at')
        
        bookings_data = []
        for booking in bookings:
            bookings_data.append({
                'id': booking.id,
                'user': {
                    'id': booking.user.id,
                    'name': booking.user.name,
                    'phone': booking.user.phone,
                },
                'service': booking.service.name,
                'date': booking.date.strftime('%Y-%m-%d'),
                'time_slot': booking.get_time_slot_display(),
                'service_address': booking.service_address,
                'service_description': booking.service_description,
                'work_hours': booking.work_hours,
                'total_amount': str(booking.total_amount),
                'status': booking.status,
                'created_at': booking.created_at.isoformat()
            })
        
        return Response(bookings_data)
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['PUT'])
def update_booking_status(request, booking_id):
    """Update booking status (for workers to accept/reject bookings)"""
    auth_header = request.headers.get('Authorization')
    
    if not auth_header or not auth_header.startswith('Bearer '):
        return Response(
            {'error': 'Authentication required'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    token = auth_header.split(' ')[1]
    payload = decode_token(token)
    
    if not payload:
        return Response(
            {'error': 'Invalid or expired token'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    try:
        worker = User.objects.get(id=payload['user_id'], role='worker')
        booking = Booking.objects.get(id=booking_id, worker=worker)
        
        data = request.data
        action = data.get('action')  # 'accept' or 'reject'
        
        if action == 'accept':
            booking.status = 'confirmed'
            message = 'Booking accepted successfully'
        elif action == 'reject':
            booking.status = 'cancelled'
            message = 'Booking rejected successfully'
        else:
            return Response(
                {'error': 'Invalid action. Must be "accept" or "reject"'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        booking.save()
        
        return Response({
            'message': message,
            'booking': {
                'id': booking.id,
                'status': booking.status
            }
        })
        
    except Booking.DoesNotExist:
        return Response(
            {'error': 'Booking not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    except User.DoesNotExist:
        return Response(
            {'error': 'Worker not found'},
            status=status.HTTP_404_NOT_FOUND
        )

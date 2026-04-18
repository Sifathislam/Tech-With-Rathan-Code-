from rest_framework import serializers
from.models import User, UserProfile
import uuid
from .utils import send_verification_email
from dj_rest_auth.registration.serializers import SocialLoginSerializer
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from courses.models import StudentProgress, CourseCertificate
from orders.models import UserSubscription
from django.db.models import Q
from django.utils import timezone as django_timezone
from live_course.models import LiveClassEnrollment
class GoogleLoginSerializer(SocialLoginSerializer):
    id_token = serializers.CharField(required=True, write_only=True)

    def validate(self, attrs):
        attrs['access_token'] = attrs.get('id_token')
        attrs['provider'] = 'google'

        try:
            return super().validate(attrs)
        except serializers.ValidationError as e:
            # Replace the default "Tech With Rathan" message
            if "Tech With Rathan" in str(e):
                raise serializers.ValidationError(
                    "This Google account is not linked to your account. Please log in with your email and password."
                )
            # Re-raise other errors normally
            raise
    

class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(write_only=True)
    class Meta:
        model = User
        fields = ('id', 'email', 'password', 'full_name')
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        full_name = validated_data.pop('full_name')
        first_name, *middle_last_names = full_name.split()
        last_name = ' '.join(middle_last_names)  # Join remaining parts as last name
        email = validated_data['email']
        username = email.split('@')[0] + str(uuid.uuid4())[:4]
        user = User(
            email=email,
            username=username,
            first_name=first_name,
            last_name=last_name
        )
        user.set_password(validated_data['password'])
        user.save()

        # Send verification email
        mail_subject = 'Please activate your account'
        email_template = 'emails/account_verification_email.html'
        send_verification_email(user, mail_subject, email_template)

        return user
    

class UserDataSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    class Meta:
        model = User
        fields = ('id', 'email', 'first_name', 'last_name', 'full_name') 

    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}"

class UserProfileSerializer(serializers.ModelSerializer):
    user = UserDataSerializer(read_only=True)
    class Meta:
        model = UserProfile
        fields = '__all__'



class UserDetailsSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    email = serializers.EmailField(source='user.email')  # Get email from the related user
    user_id = serializers.IntegerField(source='user.id', read_only=True)  # Get user ID from the related user
    username = serializers.CharField(source='user.username', read_only=True)  # Get user ID from the related user
    phone_number = serializers.CharField(source='user.phone_number', read_only=True)  # Get user ID from the related user
    total_completed_lessons = serializers.SerializerMethodField(read_only=True)
    total_certificates = serializers.SerializerMethodField(read_only=True)
    is_subscriber = serializers.SerializerMethodField()
    is_live_class_enrollment = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile  # Base model is still UserProfile
        fields = ['user_id','username','phone_number','full_name', 'email',  
                  'profile_picture','about_me', 'cover_photo', 'address_line_1', 
                  'address_line_2', 'country', 'state', 'city', 'pin_code','total_completed_lessons', 'total_certificates','is_subscriber','is_live_class_enrollment']

    def get_full_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}"
    def get_total_completed_lessons(self, obj):
        try:
            if not obj.user:
                return 0
            return StudentProgress.objects.filter(
                student=obj.user,
                completed=True
            ).count()
        except Exception as e:
            # Log the error if needed
            # logger.error(f"Error fetching completed lessons: {e}")
            return 0
    
    def get_total_certificates(self, obj):
        try:
            if not obj.user:
                return 0
            return CourseCertificate.objects.filter(
                student=obj.user
            ).count()
        except Exception as e:
            # Log the error if needed
            # logger.error(f"Error fetching certificates: {e}")
            return 0
    def get_is_subscriber(self, obj):
        try:
            if not obj.user:
                return False
            
            now = django_timezone.now()
            
            # Check if user has an active subscription
            has_active_subscription = UserSubscription.objects.filter(
                Q(user=obj.user) &
                Q(start_date__isnull=False) &
                Q(start_date__lte=now) &
                (
                    Q(end_date__isnull=True) |
                    Q(end_date__gt=now)
                )
            ).exists()
            
            return has_active_subscription
        except Exception as e:
            # Log the error if needed
            # logger.error(f"Error checking subscription status: {e}")
            return False
    def get_is_live_class_enrollment(self, obj):
        try:
            if not obj.user:
                return False

            now = django_timezone.now()

            # Check if the user has any active/completed live class enrollments
            return LiveClassEnrollment.objects.filter(
                user=obj.user,
                live_class__active=True,
                batch__enrollment_end_date__gte=now,
                batch__active=True,
                status='completed'
            ).exists()
        except Exception:
            return False
        
class UserProfileUpdateSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(required=False)
    phone_number = serializers.CharField(source='user.phone_number', required=False)  # Update phone in User model
    
    class Meta:
        model = UserProfile
        fields = [
            'full_name', 'phone_number', 'profile_picture', 'about_me', 'cover_photo',
            'address_line_1', 'address_line_2', 'country', 'state', 'city', 'pin_code'
        ]
    
    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})

        # Handle full_name and split into first_name and last_name
        full_name = validated_data.pop('full_name', None)
        if full_name:
            name_parts = full_name.split(' ', 1)  # Split into two parts
            instance.user.first_name = name_parts[0]  # First name
            instance.user.last_name = name_parts[1] if len(name_parts) > 1 else ''  # Last name (if exists)

        # Update User model phone number
        if 'phone_number' in user_data:
            instance.user.phone_number = user_data['phone_number']

        instance.user.save()

        # Update UserProfile model fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        # Handle profile picture update
        if 'profile_picture' in self.context['request'].FILES:
            instance.profile_picture = self.context['request'].FILES['profile_picture']
        instance.save()
        instance.full_name = f"{instance.user.first_name} {instance.user.last_name}".strip()
        return instance

from rest_framework import serializers
from .models import Course, Category, Lesson, CourseSection, StudentProgress, Coupon, ContactMessage, CountryWiseCoursePrice,CourseCertificate,StudentReviews
from instructors.serializers import InstructorSerializer
from orders.models import Enrollment, UserSubscription
from users.models import UserIPAddress
from django.db.models import Q
from django.utils import timezone 
from django.conf import settings

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ('category_name','slug')


class LessonSerializer(serializers.ModelSerializer):
    uuid = serializers.CharField(read_only=True)
    section_uuid = serializers.CharField(source='course_section.uuid', read_only=True)
    completed_status = serializers.SerializerMethodField()
    global_order = serializers.SerializerMethodField()
    
    class Meta:
        model = Lesson
        fields = '__all__'  # Include all fields for lessons (adjust as needed)
    def get_completed_status(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return StudentProgress.objects.filter(
                student=request.user,
                lesson=obj,
                completed=True
            ).exists()
        return False
    def get_global_order(self, obj):
        mapping = self.context.get('lesson_id_to_global_number')
        if mapping is None:
            return None
        return mapping.get(obj.id)
    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get('request')

        if request and data.get("lesson_content"):
            data['lesson_content'] = data['lesson_content'].replace(
                '/media/', f'{request.build_absolute_uri(settings.MEDIA_URL)}'
            )
        return data

class CourseSectionSerializer(serializers.ModelSerializer):
    uuid = serializers.CharField(read_only=True)
    lessons = LessonSerializer(many=True, read_only=True)
    total_section_video_playback = serializers.SerializerMethodField()
    total_lessons = serializers.SerializerMethodField()
    completed_lessons = serializers.SerializerMethodField()
    class Meta:
        model = CourseSection
        fields = '__all__'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if 'lessons' in self.fields and self.context:
            self.fields['lessons'].context.update(self.context)
            
    def get_total_lessons(self, obj):
        return obj.lessons.count()
    
    def get_completed_lessons(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return StudentProgress.objects.filter(
                student=request.user,
                lesson__in=obj.lessons.all(),
                completed=True
            ).count()
        return 0
    
    def get_total_section_video_playback(self, obj):
        # Get all lessons with valid video_playback_time
        video_lessons = obj.lessons.exclude(video_playback_time__isnull=True).exclude(video_playback_time="")

        total_seconds = 0
        for lesson in video_lessons:
            try:
                total_seconds += Lesson.convert_to_seconds(lesson.video_playback_time)
            except ValueError:
                continue  # Skip invalid time formats
        
        # Convert total seconds to minutes and hours
        total_minutes = round(total_seconds / 60)  # Round to nearest minute
        hours = total_minutes // 60
        minutes = total_minutes % 60

        # Format output based on time length
        if hours > 0:
            return f"{hours}hr {minutes}min" if minutes > 0 else f"{hours}hr"
        return f"{total_minutes}min"
        
class CourseSerializer(serializers.ModelSerializer):
    updated_at = serializers.DateTimeField(format="%m/%Y")
    category = CategorySerializer()
    sections = CourseSectionSerializer(many=True, read_only=True)  # Nested sections serializer
    instructor = InstructorSerializer()
    total_video_duration = serializers.SerializerMethodField()
    total_lessons = serializers.SerializerMethodField()
    completed_total_lessons = serializers.SerializerMethodField()
    student_progress = serializers.SerializerMethodField()
    course_status = serializers.SerializerMethodField()
    country_price = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = '__all__'

    def get_course_image(self, obj):
        request = self.context.get('request')
        if obj.course_image and hasattr(obj.course_image, 'url'):
            return request.build_absolute_uri(obj.course_image.url) if request else obj.course_image.url
        return None

    def get_total_video_duration(self, obj):
        return obj.formatted_total_video_duration()
    def get_student_progress(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.calculate_progress(request.user)
    def get_total_lessons(self, obj):
        return Lesson.objects.filter(course_section__course=obj).count()
    
    def get_completed_total_lessons(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return StudentProgress.objects.filter(
                student=request.user,
                lesson__course_section__course=obj,
                completed=True
            ).count()
    def get_course_status(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return 'not enrolled'
        now = timezone.now()
         # Fetch the latest active or lifetime subscription
        subscription = UserSubscription.objects.filter(
            Q(user=request.user) &
            Q(start_date__isnull=False) &      # Must have started
            Q(start_date__lte=now) &           # Already started
            (
                Q(end_date__isnull=True) |     # Lifetime subscription
                Q(end_date__gt=now)            # Not expired
            )
        ).select_related('plan').order_by('-created_at').first()

        # Check enrollment
        enrollment = Enrollment.objects.filter(user=request.user, course=obj).first()

        # Determine course status
        if subscription or enrollment:
            return 'enrolled'
        return 'not enrolled'

    def get_country_price(self, obj):
        """Return country-specific price if available, otherwise fall back to default"""
        request = self.context.get("request")
        if not request:
            return None

        ip = request.query_params.get("ip", None)
        if not ip or ip in ["None", "undefined"]:
            return None
        ip_obj = None
        if ip:
            ip_obj = UserIPAddress.objects.filter(ip_address=ip).order_by('-created_at').first()
        if ip_obj and ip_obj.country_code:
            price_obj = CountryWiseCoursePrice.objects.filter(
                course=obj, country_code=ip_obj.country_code
            ).first()


            if price_obj:
                return {
                    "country": ip_obj.country_code,
                    "currency": price_obj.currency,
                    "amount": str(price_obj.amount),
                    "regular_amount": str(price_obj.regular_amount) if price_obj.regular_amount else None,
                    'symbol': ip_obj.currency.get('native') if ip_obj.currency else ''
                }

        # fallback → default course price
        return {
            "currency": obj.currency_code,
            "amount": str(obj.sale_price if obj.sale_price else obj.regular_price),
            "regular_amount": str(obj.regular_price),
            'symbol':'$'
        }

class ApplyCouponSerializer(serializers.Serializer):
    coupon_code = serializers.CharField()
    def validate(self, data):  
        coupon_code = data.get('coupon_code')

        try:
            coupon = Coupon.objects.get(code__iexact=coupon_code)
        except Coupon.DoesNotExist:
            raise serializers.ValidationError({"errors": "Invalid coupon code. Please check and try again."})
        
        if not coupon.is_valid():
            raise serializers.ValidationError({"errors": "Coupon is expired or no longer valid."})
        
        
        data['coupon'] = coupon
        return data
    

class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['name', 'email', 'role', 'specify', 'message']

    def validate(self, data):
        if data['role'] == 'other' and not data.get('specify'):
            raise serializers.ValidationError({'specify': 'This field is required for "Other" role.'})
        return data
    

class CourseCertificateSerializer(serializers.ModelSerializer):
    course_title = serializers.CharField(source='course.title', read_only=True)
    course_image = serializers.SerializerMethodField()

    class Meta:
        model = CourseCertificate
        fields = ['id', 'course', 'course_title', 'course_image', 'validate_number', 'certificate_pdf', 'issued_at']

    def get_course_image(self, obj):
        request = self.context.get('request')
        if obj.course.course_image:
            return request.build_absolute_uri(obj.course.course_image.url)
        return None
    

class StudentReviewsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentReviews
        fields = '__all__'
from rest_framework import serializers
from .models import (
    LiveClass,
    LiveClassCountryWisePrice,
    Batch,
    Addon,
    AddonCountryWisePrice,
    LiveClassCoupon,
    LiveClassOrder,
    LiveClassEnrollment,
    Curriculum,
    PromiseOption,
    PromiseStep,
    StudentLiveClassLesson,
    RecordedClass,
    LessonResource,
    Assignment,
    AssignmentSubmission,
    StudentReview
)
from users.models import UserIPAddress
from django.utils import timezone
from datetime import datetime, time

class BatchSerializer(serializers.ModelSerializer):
    class Meta:
        model = Batch
        fields = ["id","name","batch_type","start_date","end_date","enrollment_start_date","enrollment_end_date","schedule_info","active",]


class AddonSerializer(serializers.ModelSerializer):
    country_price = serializers.SerializerMethodField()

    class Meta:
        model = Addon
        fields = ["id", "title", "description", "active", "country_price","type"]

    def get_country_price(self, obj):
        """Return country-specific addon price with fallback to USD."""
        request = self.context.get("request")
        if not request:
            return None

        ip = request.query_params.get("ip", None)
        country_code = None
        price_obj = None

        #  Try getting country from IP
        if ip and ip not in ["None", "undefined"]:
            ip_obj = UserIPAddress.objects.filter(ip_address=ip).order_by("-created_at").first()
            if ip_obj and ip_obj.country_code:
                country_code = ip_obj.country_code
                price_obj = AddonCountryWisePrice.objects.filter(
                    addon=obj, country_code=country_code
                ).first()

        #  Fallback to "US"
        if not price_obj:
            price_obj = AddonCountryWisePrice.objects.filter(
                addon=obj, country_code="US"
            ).first()
            country_code = "US" if price_obj else None

        # If no price found → return None
        if not price_obj:
            return None

        return {
            "country": country_code,
            "currency": price_obj.currency,
            "amount": str(price_obj.amount),
            "regular_amount": str(price_obj.regular_amount)
            if price_obj.regular_amount
            else None,
            "symbol": "₹" if country_code == "IN" else "$",

        }


class LiveClassSerializer(serializers.ModelSerializer):
    batches = BatchSerializer(many=True, read_only=True)
    country_price = serializers.SerializerMethodField()
    addons = serializers.SerializerMethodField()

    class Meta:
        model = LiveClass
        fields = ["id","title","description","duration_weeks","weekday","weekend","active","is_recorded_class","is_enrollment_open","created_at","updated_at","batches","country_price","addons"]

    def get_country_price(self, obj):
        """Return country-specific live class price with fallback to USD."""
        request = self.context.get("request")
        if not request:
            return None

        ip = request.query_params.get("ip", None)
        country_code = None
        price_obj = None
        

        # Try getting country from IP
        if ip and ip not in ["None", "undefined"]:
            ip_obj = UserIPAddress.objects.filter(ip_address=ip).order_by("-created_at").first()
            if ip_obj and ip_obj.country_code:
                country_code = ip_obj.country_code
                price_obj = LiveClassCountryWisePrice.objects.filter(
                    live_class=obj, country_code=country_code
                ).first()

        # Fallback to "US"
        if not price_obj:
            price_obj = LiveClassCountryWisePrice.objects.filter(
                live_class=obj, country_code="US"
            ).first()
            country_code = "US" if price_obj else None

        # If still not found → return None
        if not price_obj:
            return None

        return {
            "country": country_code,
            "currency": price_obj.currency,
            "weekday_amount": str(price_obj.weekday_amount),
            "weekend_amount": str(price_obj.weekend_amount),
            "weekday_regular_amount": str(price_obj.weekday_regular_amount)
            if price_obj.weekday_regular_amount
            else None,
            "weekend_regular_amount": str(price_obj.weekend_regular_amount)
            if price_obj.weekend_regular_amount
            else None,
            "symbol": "₹" if country_code == "IN" else "$",
        }

    def get_addons(self, obj):
        """Return all active addons with country-specific prices."""
        request = self.context.get("request")
        addons = Addon.objects.filter(active=True)
        return AddonSerializer(addons, many=True, context={"request": request}).data
    

class ApplyLiveClassCouponSerializer(serializers.Serializer):
    coupon_code = serializers.CharField()
    def validate(self, data):  
        coupon_code = data.get('coupon_code')

        try:
            coupon = LiveClassCoupon.objects.get(code__iexact=coupon_code)
        except LiveClassCoupon.DoesNotExist:
            raise serializers.ValidationError({"errors": "Invalid coupon code. Please check and try again."})
        
        if not coupon.is_valid():
            raise serializers.ValidationError({"errors": "Coupon is expired or no longer valid."})
        
        
        data['coupon'] = coupon
        return data
    
    
    
    # Add these serializers to your existing serializers.py file

class EnrolledClassSerializer(serializers.ModelSerializer):
    """Serializer for user's enrolled live classes"""
    title = serializers.CharField(source='live_class.title')
    instructor = serializers.SerializerMethodField()
    batch = serializers.CharField(source='batch.name')
    batch_id = serializers.CharField(source="batch.id")
    start_date = serializers.SerializerMethodField()
    end_date = serializers.SerializerMethodField()
    schedule = serializers.CharField(source='batch.schedule_info')
    status = serializers.SerializerMethodField()
    
    class Meta:
        model = LiveClassEnrollment
        fields = ['id', 'title', 'instructor', 'batch','batch_id', 'start_date', 'end_date', 'schedule', 'status']
    
    def get_instructor(self, obj):
        # You can add an instructor field to LiveClass model or
        # customize this based on your requirements
        return "Rathan Kumar"
    
    def get_start_date(self, obj):
        """Format: Nov 1, 2025"""
        if obj.batch and obj.batch.start_date:
            return obj.batch.start_date.strftime('%b %d, %Y')
        return None
    
    def get_end_date(self, obj):
        """Format: Dec 31, 2025"""
        if obj.batch and obj.batch.end_date:
            return obj.batch.end_date.strftime('%b %d, %Y')
        return None
    
    def get_status(self, obj):
        """Return lowercase status for frontend compatibility"""
        return obj.status.lower()


class OrderHistorySerializer(serializers.ModelSerializer):
    """Serializer for live class order history"""
    class_title = serializers.CharField(source='live_class.title')
    batch = serializers.CharField(source='batch.name')
    payment_method = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()
    amount = serializers.SerializerMethodField()
    date = serializers.SerializerMethodField()
    addons = serializers.SerializerMethodField()
    transaction_id = serializers.SerializerMethodField()
    
    class Meta:
        model = LiveClassOrder
        fields = [
            'id', 
            'class_title', 
            'batch', 
            'payment_method', 
            'status', 
            'amount', 
            'date', 
            'addons',
            'transaction_id'
        ]
    
    def get_payment_method(self, obj):
        """Get the latest payment method for this order"""
        payment = obj.payments.order_by('-created_at').first()
        if payment:
            return payment.get_payment_method_display()
        return "N/A"
    
    def get_status(self, obj):
        """Get the latest payment status"""
        payment = obj.payments.order_by('-created_at').first()
        if payment:
            return payment.status.lower()
        return "pending"
    
    def get_amount(self, obj):
        """Format amount with currency symbol"""
        payment = obj.payments.order_by('-created_at').first()
        
        # Determine currency symbol
        symbol = "$"
        if payment and payment.price_info:
            currency = payment.price_info.get('currency', 'USD')
            if currency == 'INR':
                symbol = "₹"
            
        return f"{symbol}{obj.total}"
    
    def get_date(self, obj):
        """Format date as: Oct 8, 2025"""
        if obj.created_at:
            return obj.created_at.strftime('%b %d, %Y')
        return None
    
    def get_addons(self, obj):
        """Get all addon titles for this order"""
        return list(obj.addons.values_list('title', flat=True))
    
    def get_transaction_id(self, obj):
        """Get transaction ID from the latest payment"""
        payment = obj.payments.order_by('-created_at').first()
        if payment and payment.transaction_id:
            return payment.transaction_id
        # Generate a fallback transaction ID
        return f"TXN-ORD-{obj.id:06d}"
    
    
class LiveClassCurriculumSerializer(serializers.ModelSerializer):
    class Meta:
        model = Curriculum
        fields = ['id', 'live_class', 'title', 'curriculum_info', 'week_number']
        
        
class PromiseOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromiseOption
        fields = ('id', 'text', 'order')


class PromiseStepSerializer(serializers.ModelSerializer):
    options = PromiseOptionSerializer(many=True, read_only=True)

    class Meta:
        model = PromiseStep
        fields = ('id', 'heading', 'description', 'options')

class RecordedClassSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecordedClass
        fields = ['id', 'class_name', 'video_url', 'duration_minutes', 'is_available', 'uploaded_at']


class LessonResourceSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    
    class Meta:
        model = LessonResource
        fields = ['id', 'title', 'file', 'file_url', 'resource_type','url', 'uploaded_at']
    
    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return None
        
class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.username', read_only=True)
    submission_file_url = serializers.SerializerMethodField()

    class Meta:
        model = AssignmentSubmission
        fields = [
            'id',
            'student_name',
            'submission_file_url',
            'submission_text',
            'submitted_at',
            'is_late',
            'marks_obtained',
            'feedback',
        ]

    def get_submission_file_url(self, obj):
        request = self.context.get('request')
        if obj.submission_file and hasattr(obj.submission_file, 'url'):
            return request.build_absolute_uri(obj.submission_file.url) if request else obj.submission_file.url
        return None


class AssignmentSerializer(serializers.ModelSerializer):
    attachment_url = serializers.SerializerMethodField()
    is_overdue = serializers.SerializerMethodField()
    submissions = AssignmentSubmissionSerializer(many=True, read_only=True)

    class Meta:
        model = Assignment
        fields = [
            'id',
            'name',
            'details',
            'due_date',
            'total_marks',
            'attachment_url',
            'is_mandatory',
            'is_overdue',
            'created_at',
            'updated_at',
            'submissions',
        ]

    def get_attachment_url(self, obj):
        request = self.context.get('request')
        if obj.attachment and hasattr(obj.attachment, 'url'):
            return request.build_absolute_uri(obj.attachment.url) if request else obj.attachment.url
        return None

    def get_is_overdue(self, obj):
        return obj.is_overdue()       
        
class StudentLiveClassLessonSerializer(serializers.ModelSerializer):
    week_number = serializers.CharField(source='student_live_class.week_number', read_only=True)
    week_title = serializers.CharField(source='student_live_class.title', read_only=True)
    batch_name = serializers.CharField(source='student_live_class.batch.name', read_only=True)
    batch_type = serializers.CharField(source='student_live_class.batch.batch_type', read_only=True)
    live_class_title = serializers.CharField(source='student_live_class.batch.live_class.title', read_only=True)
    class_date = serializers.SerializerMethodField()
    class_status = serializers.SerializerMethodField()
    duration_minutes = serializers.SerializerMethodField()
    recorded_class = RecordedClassSerializer(read_only=True)
    resources = LessonResourceSerializer(many=True, read_only=True)
    has_recording = serializers.SerializerMethodField()
    
    class Meta:
        model = StudentLiveClassLesson
        fields = [
            'id',
            'title',
            'slug',
            'class_start_time',
            'class_end_time',
            'class_link',
            'active_class',
            'class_date',
            'class_status',
            'duration_minutes',
            'week_number',
            'week_title',
            'batch_name',
            'batch_type',
            'live_class_title',
            'recorded_class',  # Include recorded class data
            'has_recording',   # Boolean flag
            'resources'
        ]
    
    def get_class_date(self, obj):
        """Return date in YYYY-MM-DD format"""
        return obj.class_start_time.date().isoformat()
    def get_has_recording(self, obj):
        return hasattr(obj, 'recorded_class') and obj.recorded_class is not None
    
    def get_class_status(self, obj):
        """Determine if class is upcoming, live, or completed"""
        now = timezone.now()
        start_time = obj.class_start_time
        
        # Combine date and time for end time
        end_datetime = timezone.make_aware(
            datetime.combine(start_time.date(), obj.class_end_time)
        )
        
        if now < start_time:
            return 'upcoming'
        elif start_time <= now <= end_datetime:
            return 'live'
        else:
            return 'completed'
    
    def get_duration_minutes(self, obj):
        """Calculate duration in minutes"""
        start_time = obj.class_start_time.time()
        end_time = obj.class_end_time
        
        # Convert to datetime for calculation
        start_datetime = datetime.combine(datetime.today(), start_time)
        end_datetime = datetime.combine(datetime.today(), end_time)
        
        duration = end_datetime - start_datetime
        return int(duration.total_seconds() / 60)


class BatchInfoSerializer(serializers.ModelSerializer):
    live_class_title = serializers.CharField(source='live_class.title', read_only=True)
    live_class_description = serializers.CharField(source='live_class.description', read_only=True)
    is_recorded_class = serializers.CharField(source='live_class.is_recorded_class', read_only=True)
    user_addons = serializers.SerializerMethodField()
    
    class Meta:
        model = Batch
        fields = [
            'id',
            'name',
            'batch_type',
            'start_date',
            'end_date',
            'schedule_info',
            'live_class_title',
            'live_class_description',
            'user_addons',
            'is_recorded_class'
        ]
    def get_user_addons(self, obj):
            request = self.context.get('request')
            if not request or not request.user:
                return []
            
            # Get user's enrollment for this batch
            enrollment = LiveClassEnrollment.objects.filter(
                user=request.user,
                batch=obj,
                status='completed'
            ).first()
            
            if enrollment:
                # Get addons from enrollment
                addons = enrollment.addons.filter(active=True)
                return AddonSerializer(addons, many=True).data
            
            return []
        
        
class StudentReviewSerializer(serializers.ModelSerializer):
    photo_url = serializers.SerializerMethodField()

    class Meta:
        model = StudentReview
        fields = ["id","full_name","city","country","feedback","photo_url","linkedin_url","created_at",]

    def get_photo_url(self, obj):
        request = self.context.get("request")
        if obj.photo:
            return request.build_absolute_uri(obj.photo.url) if request else obj.photo.url
        return None
from django.db import models
from django.contrib.auth import get_user_model
from django.utils import timezone
from django_ckeditor_5.fields import CKEditor5Field
from django.core.validators import MinValueValidator, MaxValueValidator
import uuid
from django.utils.text import slugify


User = get_user_model()
# Create your models here.


class LiveClass(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    duration_weeks = models.CharField(max_length=50)
    weekday = models.BooleanField(default=False)
    weekend = models.BooleanField(default=False)
    active = models.BooleanField(default=True)
    is_recorded_class = models.BooleanField(default=False)
    is_enrollment_open = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(blank=True, null=True)  

    def __str__(self):
        return self.title
    
class LiveClassCountryWisePrice(models.Model):
    live_class = models.ForeignKey(LiveClass, on_delete=models.CASCADE, null=True, blank=True)
    country_code = models.CharField(max_length=20)
    currency = models.CharField(max_length=10)  # e.g. 'INR', 'USD', 'EUR'
    weekday_amount = models.DecimalField(max_digits=10, decimal_places=2)
    weekend_amount = models.DecimalField(max_digits=10, decimal_places=2)
    weekday_regular_amount = models.DecimalField(max_digits=10, decimal_places=2,blank=True, null=True)
    weekend_regular_amount = models.DecimalField(max_digits=10, decimal_places=2,blank=True, null=True)

class BatchType(models.TextChoices):
    WEEKEND = "weekend", "Weekend"
    WEEKDAY = "weekday", "Weekday" 
class Batch(models.Model):
    live_class = models.ForeignKey(LiveClass, on_delete=models.CASCADE, related_name="batches")
    name = models.CharField(max_length=100)
    batch_type = models.CharField(max_length=20,choices=BatchType.choices)
    start_date = models.DateField()
    end_date = models.DateField()
    enrollment_start_date = models.DateField()
    enrollment_end_date = models.DateField() 
    schedule_info = models.CharField(max_length=255, blank=True)
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.live_class.title} - {self.name}"

class AddonTypes(models.TextChoices):
    WHATSAPP_MENTORSHIP = "whatsapp_mentorship", "1-on-1 WhatsApp Mentorship"
    DJANGO_QA_PDF = "django_qa_pdf", "Curated Django Interview Questions & Answers (PDF)"


class Addon(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    type = models.CharField(max_length=50,choices=AddonTypes.choices,null=True,blank=True,default=None,)
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title
    
class AddonCountryWisePrice(models.Model):
    addon = models.ForeignKey(Addon, on_delete=models.CASCADE, null=True, blank=True)
    country_code = models.CharField(max_length=20)
    currency = models.CharField(max_length=10)  # e.g. 'INR', 'USD', 'EUR'
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    regular_amount = models.DecimalField(max_digits=10, decimal_places=2,blank=True, null=True)

class PromiseStep(models.Model):
    heading = models.CharField(max_length=255)
    description = CKEditor5Field('Live Class PromiseStep Description', config_name='extends')

    def __str__(self):
        return self.heading
class PromiseOption(models.Model):
    step = models.ForeignKey(PromiseStep, on_delete=models.CASCADE, related_name='options')
    text = models.CharField(max_length=255)
    order = models.PositiveIntegerField(default=0)

    def __str__(self):
        return self.text

class LiveClassOrder(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="live_orders")
    order_number = models.CharField(max_length=150, null=True,blank=True)
    live_class = models.ForeignKey(LiveClass, on_delete=models.CASCADE)
    batch = models.ForeignKey(Batch, on_delete=models.CASCADE)
    addons = models.ManyToManyField(Addon, blank=True)  
    promise_option = models.ForeignKey(PromiseOption,on_delete=models.SET_NULL,blank=True,null=True,related_name='orders')
    total = models.DecimalField(max_digits=8, decimal_places=2)
    is_paid = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(blank=True, null=True) 

    def __str__(self):
        return f"Order #{self.id} - {self.user.username}"




class PaymentMethod(models.TextChoices):
    STRIPE = "stripe", "Stripe"
    RAZORPAY = "razorpay", "Razorpay"
    OTHER = "other", "Other"

class PaymentStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    SUCCESS = "success", "Success"
    FAILED = "failed", "Failed"
    REFUNDED = "refunded", "Refunded"

class Payment(models.Model):
    order = models.ForeignKey(LiveClassOrder, on_delete=models.CASCADE, related_name="payments")
    payment_method = models.CharField(max_length=50, choices=PaymentMethod)
    transaction_id = models.CharField(max_length=255, blank=True, null=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    price_info = models.JSONField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return f"Payment {self.id} - {self.status}"


class EnrollmentStatus(models.TextChoices):
    PENDING = "pending", "Pending"
    CANCELLED = "cancelled", "Cancelled"
    COMPLETED = "completed", "Completed"
    FAILED = "failed", "Failed"

class LiveClassEnrollment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="live_enrollments")
    live_class = models.ForeignKey(LiveClass, on_delete=models.PROTECT)
    batch = models.ForeignKey(Batch, on_delete=models.PROTECT,related_name='live_class_enrollments')
    addons = models.ManyToManyField(Addon, blank=True)
    order = models.OneToOneField(LiveClassOrder, on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=20, choices=EnrollmentStatus.choices, default=EnrollmentStatus.PENDING)
    enrolled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.live_class.title} ({self.status})"
    
    

class LiveClassCoupon(models.Model):
    name = models.CharField(max_length=150)
    code = models.CharField(max_length=100, unique=True)
    expiry_date = models.DateTimeField(null=True, blank=True)
    discount_percentage = models.PositiveIntegerField()
    expire_code = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_valid(self):
        """Return True if coupon is active and not expired."""
        if self.expire_code:
            return False
        if self.expiry_date and self.expiry_date < timezone.now():
            return False
        return True

    def __str__(self):
        return f"{self.name} ({self.code})"


class Curriculum(models.Model):
    live_class = models.ForeignKey(LiveClass, on_delete=models.PROTECT)
    title = models.CharField(max_length=250)
    curriculum_info = CKEditor5Field('Live Class Curriculum', config_name='extends')
    week_number = models.CharField(max_length=50)
    
   
# Cariculm , student prograss , lecture and assgiment model.

class StudentLiveClass(models.Model):
    batch = models.ForeignKey(Batch,on_delete=models.CASCADE)
    title  = models.CharField(max_length=200)    
    week_number = models.CharField(max_length=50)
    
    def __str__(self):
        return self.title
    
class StudentLiveClassLesson(models.Model):
    student_live_class = models.ForeignKey(StudentLiveClass,on_delete=models.CASCADE)
    title =models.CharField(max_length=200)
    slug = models.SlugField(max_length=450,unique=True, blank=True)
    class_start_time = models.DateTimeField(auto_now=False, auto_now_add=False)
    class_end_time = models.TimeField(auto_now=False, auto_now_add=False)
    class_link = models.CharField(max_length=200, null=True, blank=True)
    active_class = models.BooleanField(default=False)
    
    def __str__(self):
        return f"{self.title}--> Batch({self.student_live_class.batch.name})"

    def save(self, *args, **kwargs):
            # Generate unique slug if not provided
            if not self.slug:
                base_slug = slugify(self.title)
                unique_id = uuid.uuid4().hex[:6]  # short unique string (6 chars)
                self.slug = f"{base_slug}-{unique_id}"
            super().save(*args, **kwargs)

class RecordedClass(models.Model):
    student_live_class_lesson = models.OneToOneField(StudentLiveClassLesson, on_delete=models.CASCADE,related_name='recorded_class')
    class_name = models.CharField(max_length=200)
    video_url = models.URLField(max_length=500)
    duration_minutes = models.PositiveIntegerField()
    is_available = models.BooleanField(default=False)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.class_name} - {self.student_live_class_lesson.student_live_class.batch.name}"


class LessonResource(models.Model):
    student_live_class_lesson = models.ForeignKey(StudentLiveClassLesson, on_delete=models.CASCADE, related_name='resources')
    title = models.CharField(max_length=200)
    file = models.FileField(upload_to='lesson_resources/',blank=True, null=True)
    url = models.URLField(max_length=400, blank=True, null=True)
    resource_type = models.CharField(max_length=50, choices=[('pdf', 'PDF'), ('doc', 'Document'), ('code', 'Code'),('url', 'Url'), ('other', 'Other')])
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.title} - {self.student_live_class_lesson.title}"


class Assignment(models.Model):
    student_live_class_lesson = models.ForeignKey(StudentLiveClassLesson,on_delete=models.CASCADE,related_name='assignments')
    name = models.CharField(max_length=200)
    details = CKEditor5Field('Assignment Details', config_name='extends')
    due_date = models.DateTimeField()
    total_marks = models.PositiveIntegerField(default=100)
    attachment = models.FileField(upload_to='assignments/files/', blank=True, null=True)
    is_mandatory = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['due_date']
    
    def __str__(self):
        return f"{self.name} - {self.student_live_class_lesson.title}"
    
    def is_overdue(self):
        return timezone.now() > self.due_date


class AssignmentSubmission(models.Model):
    assignment = models.ForeignKey(Assignment,on_delete=models.CASCADE,related_name='submissions')
    student = models.ForeignKey(User,on_delete=models.CASCADE,related_name='assignment_submissions')
    submission_file = models.FileField(upload_to='assignments/submissions/', blank=True, null=True)
    submission_text = CKEditor5Field('Submission Text', config_name='extends', blank=True, null=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    is_late = models.BooleanField(default=False)
    marks_obtained = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    feedback = CKEditor5Field('Instructor Feedback', config_name='extends', blank=True, null=True)
    
    class Meta:
        unique_together = ['assignment', 'student']
        ordering = ['-submitted_at']
    
    def __str__(self):
        return f"{self.student.username} - {self.assignment.name}"
    
    def save(self, *args, **kwargs):
        if not self.pk:
            self.is_late = timezone.now() > self.assignment.due_date
        super().save(*args, **kwargs)



class StudentReview(models.Model):
    full_name = models.CharField(max_length=120)
    city = models.CharField(max_length=100)
    country = models.CharField(max_length=100)
    feedback = models.TextField()
    photo = models.ImageField(upload_to='reviews/photos/', blank=True, null=True,help_text="Optional student photo")
    linkedin_url = models.URLField(max_length=300,help_text="LinkedIn profile link")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = "Student Review"
        verbose_name_plural = "Student Reviews"

    def __str__(self):
        return f"{self.full_name} from {self.city}, {self.country}"
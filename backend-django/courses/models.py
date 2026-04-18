from django.db import models
from django.urls import reverse
from django.db import models, transaction
from django_ckeditor_5.fields import CKEditor5Field
from instructors.models import Instructor
from django_countries.fields import CountryField
from django.db.models import Sum
from django.core.exceptions import ValidationError
import re
import uuid
from django.contrib.auth import get_user_model
from django.utils import timezone

User = get_user_model()

def validate_youtube_url(value):
    youtube_regex = (
        r'^(https?://)?(www\.)?'
        r'(youtube\.com|youtu\.be)/'
        r'(watch\?v=|embed/|v/|.+\?v=)?([a-zA-Z0-9_-]{11})'
    )
    if not re.match(youtube_regex, value):
        raise ValidationError("Only YouTube URLs are allowed.")
    
class Category(models.Model):
    category_name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(max_length=100, unique=True)

    class Meta:
        verbose_name = 'category'
        verbose_name_plural = 'categories'

    def get_url(self):
            return reverse('courses_by_category', args=[self.slug])

    def __str__(self):
        return self.category_name


class Course(models.Model):
    COMPLEXITY_LEVELS = (
        ('', 'Select complexity'),
        ('Beginner', 'Beginner'),
        ('Intermediate', 'Intermediate'),
        ('Advanced', 'Advanced'),
        ('Expert', 'Expert'),
        ('All Levels', 'All levels'),
    )
    CUREENCY_CODES = (
        ('', 'Select currency'),
        ('USD', 'USD'),
        ('EUR', 'EUR'),
        ('GBP', 'GBP'),
        ('INR', 'INR'),
    )
    COURSE_TYPE_CHOICES = (
        ('', 'Select a type'),
        ('paid', 'Paid'),
        ('free', 'Free'),
    )
    course_old_id = models.IntegerField(null=True, blank=True, unique=True)
    udemy_course_id = models.CharField(max_length=50, blank=True, null=True)
    title = models.CharField(max_length=255)
    subtitle = models.CharField(max_length=255)
    slug = models.SlugField(max_length=500, unique=True)
    course_description = CKEditor5Field('Course Description', config_name='extends')
    course_image = models.ImageField(upload_to='images/courses')
    category = models.ForeignKey(Category, on_delete=models.CASCADE)
    complexity = models.CharField(max_length=20, choices=COMPLEXITY_LEVELS)
    promo_video = models.URLField(blank=True, null=True,validators=[validate_youtube_url])
    course_type = models.CharField(max_length=10, choices=COURSE_TYPE_CHOICES)
    regular_price = models.DecimalField(max_digits=10, decimal_places=2)
    sale_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    currency_code = models.CharField(max_length=5, choices=CUREENCY_CODES)
    total_enrolled = models.PositiveIntegerField(default=0,null=True, blank=True)
    total_course_duration = models.DurationField(blank=True, null=True)
    target_audience = CKEditor5Field('Target Audience', config_name='extends', null=True, blank=True)
    resources_included = CKEditor5Field('Resources Included', config_name='extends', null=True, blank=True)
    prerequisites = CKEditor5Field('Prerequisites', config_name='extends', null=True, blank=True)
    ratings = models.CharField(max_length=50, null=True, blank=True)
    instructor = models.ForeignKey(Instructor, on_delete=models.SET_NULL, null=True, blank=True)
    course_order = models.IntegerField(null=True, blank=True, unique=True)
    is_drip = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title
    
    def total_video_duration(self):
        lessons = Lesson.objects.filter(course=self, lesson_type='Video')
        total_seconds = 0

        for lesson in lessons:
            if lesson.video_playback_time:
                try:
                    total_seconds += Lesson.convert_to_seconds(lesson.video_playback_time)
                except ValueError:
                    # Handle invalid time format gracefully
                    pass
        return total_seconds
    
    def formatted_total_video_duration(self):
        total_seconds = self.total_video_duration()
        hours, remainder = divmod(total_seconds, 3600)
        minutes, seconds = divmod(remainder, 60)
        return f"{hours:02}:{minutes:02}:{seconds:02}"
    
    def calculate_progress(self, student):
        total_lessons = Lesson.objects.filter(course=self).count()
        completed_lessons = StudentProgress.objects.filter(student=student, lesson__course=self, completed=True).count()

        if total_lessons == 0:
            return 0  # Prevent division by zero

        return (completed_lessons / total_lessons) * 100
    


class CourseSection(models.Model):
    order = models.PositiveIntegerField(blank=True, null=True)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='sections', blank=True, null=True)
    title = models.CharField(max_length=200)
    section_description = models.TextField(blank=True, null=True)
    uuid = models.CharField(max_length=255, unique=True, blank=True, null=True)
    is_locked = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title
    
    def save(self, *args, **kwargs):
        # If the object is being created and no order is set, assign the next available order
        if not self.pk and not self.order:
            max_order = CourseSection.objects.filter(course=self.course).aggregate(models.Max('order'))['order__max'] or 0
            self.order = max_order + 1
        # If the object is being updated and the order has changed, reorder the sections
        elif self.pk and 'order' in kwargs:
            with transaction.atomic():
                # Increment the order of all sections that come after the current section
                CourseSection.objects.filter(course=self.course, order__gt=self.order).update(order=models.F('order') + 1)
                # Update the current section's order
                self.order = kwargs['order']

        if not self.uuid:
            self.uuid = str(uuid.uuid4())

        super().save(*args, **kwargs)
    

class Lesson(models.Model):
    LESSON_TYPE_CHOICES = [
        ('Video', 'Video'),
        ('Article', 'Article'),
    ]
    order = models.PositiveIntegerField(blank=True, null=True)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='course_lessons', blank=True, null=True)
    course_section = models.ForeignKey(CourseSection, on_delete=models.CASCADE, related_name='lessons')
    lesson_title = models.CharField(max_length=200)
    lesson_type = models.CharField(max_length=10, choices=LESSON_TYPE_CHOICES, default='Video', blank=True, null=True)
    lesson_content = CKEditor5Field('Lesson Content', config_name='extends', blank=True, null=True) # For articles
    video_source = models.URLField(blank=True, null=True,validators=[validate_youtube_url]) # For videos
    video_playback_time = models.CharField(blank=True, null=True) # For videos
    upload_resource = models.FileField(upload_to='lesson_resources/', blank=True, null=True) # For uploads
    uuid = models.CharField(max_length=255, unique=True, blank=True, null=True)
    enable_preview = models.BooleanField(default=False) # To enable or disable preview
    is_locked = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['course_section', 'order'], name='unique_lesson_order')
        ]

    def __str__(self):
        return self.lesson_title
    
    def convert_to_seconds(time_str):
        """Convert a time string 'HH:MM:SS' or 'MM:SS' to total seconds."""
        parts = time_str.split(':')
        if len(parts) == 3:  # HH:MM:SS format
            h, m, s = map(int, parts)
            return h * 3600 + m * 60 + s
        elif len(parts) == 2:  # MM:SS format
            m, s = map(int, parts)
            return m * 60 + s
        else:
            raise ValueError("Invalid time format")
    
    def save(self, *args, **kwargs):
        if not self.order:
            max_order = Lesson.objects.filter(course_section=self.course_section).aggregate(models.Max('order'))['order__max'] or 0
            self.order = max_order + 1

        if not self.uuid:
            self.uuid = str(uuid.uuid4())

        super().save(*args, **kwargs)

class CountryCurrency(models.Model):
    country = CountryField()  # Uses django-countries
    currency_code = models.CharField(max_length=3)
    currency_symbol = models.CharField(max_length=10)
    custom_price = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.country.name}: {self.currency_symbol} {self.custom_price}"
    

class StudentProgress(models.Model):
    student = models.ForeignKey(User, on_delete=models.CASCADE)
    lesson = models.ForeignKey(Lesson, on_delete=models.CASCADE)
    completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('student', 'lesson') 

    def __str__(self):
        return f"{self.student.username} - {self.lesson.lesson_title} - {'Completed' if self.completed else 'Not Completed'}"
    

class Coupon(models.Model):
    select_courses = models.ManyToManyField(Course, blank=True)
    code = models.CharField(max_length=100, unique=True)
    expiry_date = models.DateTimeField(null=True, blank=True)
    discount_percentage = models.PositiveIntegerField()
    expire_code = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def is_valid(self):
        if self.expire_code:
            return False
        if self.expiry_date and timezone.now() > self.expiry_date:
            return False
        return True

    def __str__(self):
        return self.code
    

class ContactMessage(models.Model):
    ROLE_CHOICES = [
        ('student', 'Student'),
        ('client', 'Client / Business Owner'),
        ('other', 'Other'),
    ]
    name = models.CharField(max_length=50)
    email = models.CharField(max_length=50)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    specify = models.CharField(max_length=255, blank=True)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.role}"
    


class CountryWiseCoursePrice(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, null=True, blank=True)
    country_code = models.CharField(max_length=20)
    currency = models.CharField(max_length=10)  # e.g. 'INR', 'USD', 'EUR'
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    regular_amount = models.DecimalField(max_digits=10, decimal_places=2,blank=True, null=True)



    class Meta:
        unique_together = ("course", "country_code")  
        verbose_name = "Country Wise Price"
        verbose_name_plural = "Country Wise Prices"

    def __str__(self):
        return f"{self.course.title} - {self.country_code} {self.amount} {self.currency}"
    
    
    
class CourseCertificate(models.Model):
    student = models.ForeignKey(User, on_delete=models.CASCADE)
    course = models.ForeignKey(Course, on_delete=models.CASCADE)
    validate_number = models.CharField(max_length=255, unique=True, blank=True, null=True)
    certificate_pdf = models.FileField(upload_to="certificates/", blank=True, null=True)
    issued_at = models.DateTimeField(auto_now_add=True)



class StudentReviews(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE)
    review_id = models.CharField(max_length=100, unique=True)   # from "id"
    content = models.TextField(blank=True, null=True)           # from "content"
    rating = models.FloatField()                                # from "rating"
    created = models.DateTimeField()                            # from "created"
    review_modified = models.DateTimeField()                    # from "user_modified"
    reviewer_name = models.CharField(max_length=150)            # from "user.name"

    def __str__(self):
        return f"{self.reviewer_name} - {self.rating}"
    



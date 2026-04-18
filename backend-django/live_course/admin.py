# Necessary things import 
from django.contrib import admin
from django.utils.html import format_html
from django.db.models import Count
from django.contrib import admin
from django.utils.translation import gettext_lazy as _


# Import models 
from .models import (
    LiveClass,
    LiveClassCountryWisePrice,
    Batch,
    Addon,
    AddonCountryWisePrice,
    LiveClassOrder,
    Payment,
    LiveClassEnrollment,
    LiveClassCoupon, 
    Curriculum,
    PromiseOption,
    PromiseStep,
    StudentLiveClassLesson,
    StudentLiveClass,
    RecordedClass,
    LessonResource,
    Assignment,
    AssignmentSubmission,
    StudentReview
    
)


class LiveClassCountryWisePriceInline(admin.TabularInline):
    model = LiveClassCountryWisePrice
    extra = 1
    fields = ('country_code', 'currency', 'weekday_amount', 'weekend_amount', 
              'weekday_regular_amount', 'weekend_regular_amount')


class BatchInline(admin.TabularInline):
    model = Batch
    extra = 0
    fields = ('name', 'batch_type', 'start_date', 'end_date','enrollment_start_date','enrollment_end_date','schedule_info', 'active')
    readonly_fields = ('created_at',)




class LiveClassAdmin(admin.ModelAdmin):
    list_display = ('title', 'duration_weeks', 'weekday', 'weekend', 'active', 
                    'batch_count', 'created_at')
    list_filter = ('active', 'weekday', 'weekend', 'created_at')
    search_fields = ('title', 'description')
    readonly_fields = ('created_at', 'updated_at')
    list_editable = ('active',)
    inlines = [LiveClassCountryWisePriceInline, BatchInline]
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('title', 'description', 'duration_weeks')
        }),
        ('Schedule', {
            'fields': ('weekday', 'weekend')
        }),
        ('Status', {
            'fields': ('active','is_recorded_class','is_enrollment_open')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def batch_count(self, obj):
        return obj.batches.count()
    batch_count.short_description = 'Batches'

    def get_queryset(self, request):
        queryset = super().get_queryset(request)
        queryset = queryset.annotate(batch_count=Count('batches'))
        return queryset


class LiveClassCountryWisePriceAdmin(admin.ModelAdmin):
    list_display = ('live_class', 'country_code', 'currency', 'weekday_amount', 
                    'weekend_amount', 'price_comparison')
    list_filter = ('currency', 'country_code')
    search_fields = ('live_class__title', 'country_code')
    autocomplete_fields = ['live_class']
    
    fieldsets = (
        ('Class & Location', {
            'fields': ('live_class', 'country_code', 'currency')
        }),
        ('Pricing', {
            'fields': (('weekday_amount', 'weekday_regular_amount'),
                      ('weekend_amount', 'weekend_regular_amount'))
        }),
    )

    def price_comparison(self, obj):
        if obj.weekday_regular_amount and obj.weekday_regular_amount > obj.weekday_amount:
            discount = ((obj.weekday_regular_amount - obj.weekday_amount) / obj.weekday_regular_amount * 100)
            return format_html('<span style="color: green;">{}% OFF</span>', round(discount, 1))
        return '-'
    price_comparison.short_description = 'Discount'


class BatchAdmin(admin.ModelAdmin):
    list_display = ('name', 'live_class', 'batch_type', 'start_date', 'end_date', 
                   'enrollment_start_date','enrollment_end_date', 'active', 'enrollment_count')
    list_filter = ('batch_type', 'active', 'start_date', 'live_class')
    search_fields = ('name', 'live_class__title')
    readonly_fields = ('created_at',)
    date_hierarchy = 'start_date'
    list_editable = ('active',)
    autocomplete_fields = ['live_class']

    
    fieldsets = (
        ('Basic Information', {
            'fields': ('live_class', 'name', 'batch_type')
        }),
        ('Schedule', {
            'fields': ('start_date', 'end_date', 'schedule_info')
        }),
        ('Status', {
            'fields': ('active',)
        }),
        ('Timestamps', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )

    def enrollment_count(self, obj):
        # count = obj.liveclassenrollment_set.count()
        return format_html('<strong>{}</strong>', 0)
    enrollment_count.short_description = 'Enrollments'


class AddonCountryWisePriceInline(admin.TabularInline):
    model = AddonCountryWisePrice
    extra = 1
    fields = ('country_code', 'currency', 'amount', 'regular_amount')


class AddonAdmin(admin.ModelAdmin):
    list_display = ('title','type', 'active', 'created_at')
    list_filter = ('active','type', 'created_at')
    search_fields = ('title', 'description')
    readonly_fields = ('created_at',)
    list_editable = ('active',)
    inlines = [AddonCountryWisePriceInline]
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('title', 'description','type')
        }),
        ('Status', {
            'fields': ('active',)
        }),
        ('Timestamps', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )


class AddonCountryWisePriceAdmin(admin.ModelAdmin):
    list_display = ('addon', 'country_code', 'currency', 'amount', 'regular_amount', 
                    'discount_badge')
    list_filter = ('currency', 'country_code')
    search_fields = ('addon__title', 'country_code')
    autocomplete_fields = ['addon']
    
    fieldsets = (
        ('Addon & Location', {
            'fields': ('addon', 'country_code', 'currency')
        }),
        ('Pricing', {
            'fields': ('amount', 'regular_amount')
        }),
    )

    def discount_badge(self, obj):
        if obj.regular_amount and obj.regular_amount > obj.amount:
            discount = ((obj.regular_amount - obj.amount) / obj.regular_amount * 100)
            return format_html('<span style="color: green;">{}% OFF</span>', round(discount, 1))
        return '-'
    discount_badge.short_description = 'Discount'


class PaymentInline(admin.TabularInline):
    model = Payment
    extra = 0
    readonly_fields = ('created_at', 'updated_at')
    fields = ('payment_method', 'transaction_id', 'price_info','amount', 'status', 'created_at')
    can_delete = False
    
class LiveClassOrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'order_number', 'user', 'live_class', 'batch', 'total', 'is_paid', 
                     'payment_status_badge', 'created_at')
    list_filter = ('is_paid', 'created_at', 'batch__batch_type','batch')
    search_fields = ('user__username', 'user__email', 'live_class__title', 'id', 'order_number', 
                     'promise_option__text')
    readonly_fields = ('created_at', 'paid_at')
    date_hierarchy = 'created_at'
    autocomplete_fields = ['user', 'live_class', 'batch']
    filter_horizontal = ('addons',)
    inlines = [PaymentInline]
    list_display_links = ('id', 'order_number')

    fieldsets = (
        ('Order Information', {
            'fields': ('user', 'live_class', 'batch', 'order_number')
        }),
        ('Promise & Add-ons', {
            'fields': ('promise_option', 'addons',)
        }),
        ('Payment Details', {
            'fields': ('total', 'is_paid', 'paid_at')
        }),
        ('Timestamps', {
            'fields': ('created_at',),
            'classes': ('collapse',)
        }),
    )

    def payment_status_badge(self, obj):
        if obj.is_paid:
            return format_html(
                '<span style="background-color: #28a745; color: white; padding: 3px 10px; '
                'border-radius: 3px;">PAID</span>'
            )
        return format_html(
            '<span style="background-color: #dc3545; color: white; padding: 3px 10px; '
            'border-radius: 3px;">UNPAID</span>'
        )
    payment_status_badge.short_description = 'Payment Status'

    def get_queryset(self, request):
        """Optimize query by selecting related promise_option"""
        queryset = super().get_queryset(request)
        queryset = queryset.select_related('user', 'live_class', 'batch', 'promise_option')
        return queryset
    
    
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('id', 'order', 'payment_method', 'amount', 'status_badge', 
                    'transaction_id', 'created_at')
    list_filter = ('status', 'payment_method', 'created_at')
    search_fields = ('transaction_id', 'order__id', 'order__user__username')
    readonly_fields = ('created_at', 'updated_at')
    date_hierarchy = 'created_at'
    autocomplete_fields = ['order']
    
    fieldsets = (
        ('Payment Information', {
            'fields': ('order', 'payment_method', 'transaction_id','price_info')
        }),
        ('Amount & Status', {
            'fields': ('amount', 'status')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def status_badge(self, obj):
        colors = {
            'pending': '#ffc107',
            'success': '#28a745',
            'failed': '#dc3545',
            'refunded': '#6c757d'
        }
        color = colors.get(obj.status, '#6c757d')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; '
            'border-radius: 3px;">{}</span>',
            color, obj.get_status_display().upper()
        )
    status_badge.short_description = 'Status'


class LiveClassEnrollmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'live_class', 'batch', 'status_badge', 
                    'enrolled_at', 'created_at')
    list_filter = ('status', 'enrolled_at', 'batch__batch_type', 'created_at','batch')
    search_fields = ('user__username', 'user__email', 'live_class__title', 'id')
    readonly_fields = ('created_at', 'enrolled_at')
    date_hierarchy = 'created_at'
    autocomplete_fields = ['user', 'live_class', 'batch', 'order']
    filter_horizontal = ('addons',)
    
    fieldsets = (
        ('Enrollment Information', {
            'fields': ('user', 'live_class', 'batch', 'status')
        }),
        ('Add-ons', {
            'fields': ('addons',)
        }),
        ('Order Reference', {
            'fields': ('order',)
        }),
        ('Timestamps', {
            'fields': ('enrolled_at', 'created_at'),
            'classes': ('collapse',)
        }),
    )

    def status_badge(self, obj):
        colors = {
            'pending': '#ffc107',
            'cancelled': '#dc3545',
            'completed': '#28a745'
        }
        color = colors.get(obj.status, '#6c757d')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; '
            'border-radius: 3px;">{}</span>',
            color, obj.get_status_display().upper()
        )
    status_badge.short_description = 'Status'

    def get_queryset(self, request):
        queryset = super().get_queryset(request)
        queryset = queryset.select_related('user', 'live_class', 'batch', 'order')
        return queryset

class LiveClassCouponAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "code",
        "discount_percentage",
        "expiry_date",
        "expire_code",
        "is_valid_status",
        "created_at",
    )
    list_filter = ("expire_code", "expiry_date", "created_at")
    search_fields = ("name", "code")
    ordering = ("-created_at",)
    readonly_fields = ("created_at",)
    
    def is_valid_status(self, obj):
        """Show if coupon is currently valid in admin list view."""
        return obj.is_valid()
    is_valid_status.short_description = "Is Valid"
    is_valid_status.boolean = True  # Shows ✅ or ❌ icons

    fieldsets = (
        ("Coupon Details", {
            "fields": ("name", "code", "discount_percentage"),
        }),
        ("Validity", {
            "fields": ("expiry_date", "expire_code"),
        }),
        ("System Info", {
            "fields": ("created_at",),
        }),
    )
class CurriculumAdmin(admin.ModelAdmin):
    list_display = ('title', 'live_class', 'week_number')
    list_filter = ('live_class', 'week_number')
    search_fields = ('title', 'curriculum_info', 'live_class__title')
    ordering = ('live_class', 'week_number')
    list_per_page = 25

    fieldsets = (
        ('Basic Information', {
            'fields': ('live_class', 'title', 'week_number')
        }),
        ('Curriculum Details', {
            'fields': ('curriculum_info',),
        }),
    )

# Inline admin for PromiseOption
class PromiseOptionInline(admin.TabularInline):
    model = PromiseOption
    extra = 1  # number of empty option forms to show
    fields = ('text', 'order')
    ordering = ('order',)

# Admin for PromiseStep
class PromiseStepAdmin(admin.ModelAdmin):
    list_display = ('heading',)
    inlines = [PromiseOptionInline]
    



class StudentLiveClassLessonInline(admin.TabularInline):
    model = StudentLiveClassLesson
    extra = 1  # how many empty lesson forms to display
    fields = ('title', 'class_start_time', 'class_end_time', 'class_link')
    readonly_fields = ()
    ordering = ('class_start_time',)


class StudentLiveClassAdmin(admin.ModelAdmin):
    list_display = ('title', 'batch', 'week_number')
    list_filter = ('batch', 'week_number')
    search_fields = ('title', 'batch__name', 'week_number')
    inlines = [StudentLiveClassLessonInline]
    ordering = ('batch', 'week_number')


class StudentLiveClassLessonAdmin(admin.ModelAdmin):
    list_display = ('title', 'student_live_class', 'class_start_time', 'class_end_time', 'active_class', 'class_link')
    list_filter = ('student_live_class',)
    search_fields = ('title', 'student_live_class__title')
    ordering = ('class_start_time',)
    list_editable = ('active_class',)


class RecordedClassAdmin(admin.ModelAdmin):
    list_display = ['class_name', 'student_live_class_lesson', 'duration_minutes', 'is_available', 'uploaded_at']
    list_filter = ['is_available', 'uploaded_at']
    search_fields = ['class_name', 'student_live_class_lesson__title']
    readonly_fields = ['uploaded_at']
    list_editable = ['is_available']
    ordering = ['-uploaded_at']



class LessonResourceAdmin(admin.ModelAdmin):
    list_display = ['title', 'student_live_class_lesson', 'resource_type','url', 'uploaded_at']
    list_filter = ['resource_type', 'uploaded_at']
    search_fields = ['title', 'student_live_class_lesson__title']
    readonly_fields = ['uploaded_at']
    ordering = ['-uploaded_at']



class AssignmentAdmin(admin.ModelAdmin):
    list_display = ['name', 'student_live_class_lesson', 'due_date', 'total_marks', 'is_mandatory', 'created_at']
    list_filter = ['is_mandatory', 'due_date', 'created_at']
    search_fields = ['name', 'student_live_class_lesson__title']
    readonly_fields = ['created_at', 'updated_at']
    list_editable = ['is_mandatory']
    ordering = ['due_date']
    date_hierarchy = 'due_date'



class MarkedStatusFilter(admin.SimpleListFilter):
    title = _('marking status')
    parameter_name = 'marked'

    def lookups(self, request, model_admin):
        return (
            ('marked', _('Marked')),
            ('unmarked', _('Unmarked')),
        )

    def queryset(self, request, queryset):
        if self.value() == 'marked':
            return queryset.exclude(marks_obtained__isnull=True)
        if self.value() == 'unmarked':
            return queryset.filter(marks_obtained__isnull=True)
        return queryset


class AssignmentSubmissionAdmin(admin.ModelAdmin):
    list_display = ['student', 'assignment', 'submitted_at', 'is_late', 'marks_obtained', 'is_marked']
    list_filter = ['is_late', 'submitted_at', 'marks_obtained', MarkedStatusFilter]
    search_fields = ['student__username', 'student__email', 'assignment__name']
    readonly_fields = ['submitted_at', 'is_late']
    ordering = ['-submitted_at']
    date_hierarchy = 'submitted_at'
    
    fieldsets = (
        ('Submission Info', {
            'fields': ('assignment', 'student', 'submitted_at', 'is_late')
        }),
        ('Submission Content', {
            'fields': ('submission_file', 'submission_text')
        }),
        ('Grading', {
            'fields': ('marks_obtained', 'feedback')
        }),
    )
    
    def is_marked(self, obj):
        """Display marking status as a boolean icon"""
        return obj.marks_obtained is not None
    is_marked.boolean = True
    is_marked.short_description = 'Marked'
    
    
    
class StudentReviewAdmin(admin.ModelAdmin):
    list_display = ("full_name", "city", "country", "has_photo", "created_at")
    list_filter = ("country", "city")
    search_fields = ("full_name", "city", "country", "linkedin_url")
    readonly_fields = ("created_at",)

    def has_photo(self, obj):
        return bool(obj.photo)
    
    has_photo.boolean = True
    has_photo.short_description = "Photo?"
    
# Register models
admin.site.register(LiveClass, LiveClassAdmin)
admin.site.register(LiveClassCountryWisePrice, LiveClassCountryWisePriceAdmin)
admin.site.register(Batch, BatchAdmin)
admin.site.register(Addon, AddonAdmin)
admin.site.register(AddonCountryWisePrice, AddonCountryWisePriceAdmin)
admin.site.register(LiveClassOrder, LiveClassOrderAdmin)
admin.site.register(Payment, PaymentAdmin)
admin.site.register(LiveClassEnrollment, LiveClassEnrollmentAdmin)
admin.site.register(LiveClassCoupon, LiveClassCouponAdmin)
admin.site.register(Curriculum, CurriculumAdmin)
admin.site.register(PromiseStep, PromiseStepAdmin)
admin.site.register(StudentLiveClassLesson, StudentLiveClassLessonAdmin)
admin.site.register(StudentLiveClass, StudentLiveClassAdmin)
admin.site.register(RecordedClass, RecordedClassAdmin)
admin.site.register(LessonResource, LessonResourceAdmin)
admin.site.register(Assignment, AssignmentAdmin)
admin.site.register(AssignmentSubmission, AssignmentSubmissionAdmin)
admin.site.register(StudentReview, StudentReviewAdmin)
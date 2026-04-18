from django.contrib import admin
from .models import Category, Course, CourseSection, Lesson, CountryCurrency,StudentProgress,Coupon, ContactMessage, CountryWiseCoursePrice,CourseCertificate,StudentReviews
from django.utils.html import format_html



class CountryWiseCoursePriceAdmin(admin.ModelAdmin):
    list_display = ("course", "country_code", "currency", "amount")
    list_filter = ("course", "currency")
    search_fields = ("course__title", "country_code", "currency")
    ordering = ("course", "country_code")
    list_editable = ("amount",)


class CountryWiseCoursePriceInline(admin.TabularInline):
    model = CountryWiseCoursePrice
    extra = 1
    min_num = 1
    show_change_link = True


class CourseAdmin(admin.ModelAdmin):
    list_display = ('course_old_id', 'title', 'course_type', 'total_course_duration', 'display_sale_price_with_currency', 'total_enrolled', 'updated_at')
    list_display_links = ('course_old_id', 'title')
    prepopulated_fields = {'slug': ('title',)}
    inlines = [CountryWiseCoursePriceInline]
    def display_sale_price_with_currency(self, obj):
        return f"{obj.sale_price} {obj.currency_code}"
    display_sale_price_with_currency.short_description = 'Sale Price'


class CourseSectionAdmin(admin.ModelAdmin):
    list_display = ['course', 'title', 'order']


class LessonAdmin(admin.ModelAdmin):
    list_display = ['course', 'course_section', 'lesson_title', 'order']

class CouponAdmin(admin.ModelAdmin):
    list_display = ('code', 'discount_percentage', 'expiry_date', 'expire_code', 'created_at')
    list_filter = ('expire_code', 'expiry_date')
    search_fields = ('code',)


class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'role', 'created_at')
    list_filter = ('role', 'created_at')
    search_fields = ('name', 'email', 'message')
    readonly_fields = ('created_at',)
    ordering = ('-created_at',)
   

@admin.register(CourseCertificate)
class CourseCertificateAdmin(admin.ModelAdmin):
    list_display = ("student", "course", "validate_number", "issued_at", "certificate_link")
    list_filter = ("course", "issued_at")
    search_fields = ("student__username", "student__email", "course__title", "validate_number")
    readonly_fields = ("issued_at",)

    def certificate_link(self, obj):
        if obj.certificate_pdf:
            return format_html('<a href="{}" target="_blank">Download PDF</a>', obj.certificate_pdf.url)
        return "No certificate"
    certificate_link.short_description = "Certificate"


class StudentReviewsAdmin(admin.ModelAdmin):
    list_display = ("review_id", "reviewer_name", "rating", "created", "review_modified")
    search_fields = ("review_id", "reviewer_name", "content")
    list_filter = ("rating", "created", "review_modified")
    ordering = ("-created",)
    
admin.site.register(Category)
admin.site.register(Course, CourseAdmin)
admin.site.register(CourseSection, CourseSectionAdmin)
admin.site.register(Lesson, LessonAdmin)
admin.site.register(CountryCurrency)
admin.site.register(StudentProgress) 
admin.site.register(Coupon, CouponAdmin)
admin.site.register(ContactMessage, ContactMessageAdmin)
admin.site.register(CountryWiseCoursePrice, CountryWiseCoursePriceAdmin)
admin.site.register(StudentReviews,StudentReviewsAdmin)
from django.contrib import admin
from .models import Order, OrderItem, Enrollment, Payment, SubscriptionPlan,UserSubscription, SubscriptionHistory,CountryWiseSubscriptionPrice


class OrderProductInline(admin.TabularInline):
    model = OrderItem
    readonly_fields = ('order', 'course', 'price', 'created_at')
    extra = 0


class PaymentOrderInline(admin.TabularInline):
    model = Order
    # readonly_fields = ('order_number', 'user', 'full_name', 'total', 'order_status', 'is_ordered', 'order_date')
    extra = 0


class OrderAdmin(admin.ModelAdmin):
    list_display = ['order_number', 'user', 'full_name', 'phone_number','total', 'order_status', 'is_ordered', 'order_date', 'item_count']
    inlines = [OrderProductInline]
    search_fields = ['order_number', 'user__email', 'full_name']
    list_filter = ['is_ordered', 'order_status', 'email']

    def item_count(self, obj):
        return obj.orderitem_set.count()
    item_count.short_description = 'Items'

class OrderItemAdmin(admin.ModelAdmin):
    list_display = ['order', 'course', 'price', 'created_at']
    search_fields = ['id', 'order__order_number', 'course__title']

class PaymentAdmin(admin.ModelAdmin):
    list_display = ['user', 'transaction_id', 'payment_method', 'total', 'currency', 'payment_status', 'created_at']
    inlines = [PaymentOrderInline]
    search_fields = ['user__email', 'transaction_id', 'payment_method']


class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ['user', 'course', 'course_status', 'order_item', 'enrollment_date', 'status','is_manual_enrollment']
    list_filter = ['course_status', 'status','is_manual_enrollment']
    search_fields = ['user__email', 'course__title', 'order_item__order__order_number']

class CountryWiseSubscriptionPriceAdmin(admin.ModelAdmin):
    list_display = ("subscription_plan", "country_code", "currency", "amount","stripe_price_id")
    list_filter = ("subscription_plan", "currency")
    search_fields = ("subscription_plan__name", "country_code", "currency")
    ordering = ("subscription_plan", "country_code")
    list_editable = ("amount",)
    autocomplete_fields = ("subscription_plan",)

class CountryWiseSubscriptionPriceInline(admin.TabularInline):
    model = CountryWiseSubscriptionPrice
    extra = 1
    min_num = 1
    show_change_link = True

class SubscriptionPlanAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'plan_type')  
    list_filter = ('plan_type',)                         
    search_fields = ('name',)   
    inlines = [CountryWiseSubscriptionPriceInline]



class UserSubscriptionAdmin(admin.ModelAdmin):
    list_display = (
        "user_display", "plan", "auto_renew", "start_date",
        "end_date","is_manual_subscription", "is_canceled", "is_active", "created_at",
    )
    list_filter = (
        "is_active", "is_canceled", "auto_renew",
        "plan__plan_type", "created_at","is_manual_subscription"
    )
    search_fields = (
        "user__email", "user__username",
        "plan__name", "stripe_subscription_id", "razorpay_subscription_id",
    )
    date_hierarchy = "created_at"
    ordering = ("-created_at",)

    def user_display(self, obj):
        return obj.user.email or obj.user.username
    user_display.short_description = "User"



class SubscriptionHistoryAdmin(admin.ModelAdmin):
    list_display = (
        "user_display", "subscription", "plan_name", "amount",
        "payment_method", "currency", "status", "created_at",
    )
    list_filter = (
        "payment_method", "status", "currency", "created_at",
    )
    search_fields = (
        "user__email", "user__username",
        "plan_name", "transaction_id", "subscription__plan__name",
    )
    date_hierarchy = "created_at"
    ordering = ("-created_at",)

    def user_display(self, obj):
        return obj.user.email or obj.user.username
    user_display.short_description = "User"

admin.site.register(CountryWiseSubscriptionPrice, CountryWiseSubscriptionPriceAdmin)
admin.site.register(Order, OrderAdmin)
admin.site.register(OrderItem, OrderItemAdmin)
admin.site.register(Enrollment, EnrollmentAdmin)
admin.site.register(Payment, PaymentAdmin)
admin.site.register(SubscriptionPlan, SubscriptionPlanAdmin)
admin.site.register(UserSubscription, UserSubscriptionAdmin)
admin.site.register(SubscriptionHistory, SubscriptionHistoryAdmin)

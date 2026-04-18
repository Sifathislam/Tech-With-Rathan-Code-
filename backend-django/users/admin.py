from django.contrib import admin
from .models import User, UserProfile,UserIPAddress


class UserProfileInline(admin.StackedInline):  # You can also use admin.TabularInline
    model = UserProfile
    can_delete = False
    verbose_name_plural = 'User Profile'
    fk_name = 'user'

class PayingCustomerFilter(admin.SimpleListFilter):
    title = 'Paying Customer'
    parameter_name = 'paying_customer'

    def lookups(self, request, model_admin):
        return (
            ('Yes', 'Yes'),
            ('No', 'No'),
        )

    def queryset(self, request, queryset):
        if self.value() == 'Yes':
            return queryset.filter(userprofile__paying_customer=True)
        if self.value() == 'No':
            return queryset.filter(userprofile__paying_customer=False)
        return queryset
class UserAdmin(admin.ModelAdmin):
    list_display = ['wp_user_id', 'email', 'full_name', 'username', 'phone_number', 'date_joined', 'last_login', 'role','login_with_google','paying_customer_flag', 'is_active',]
    list_editable = ['is_active', 'role']
    list_filter = ['role', 'is_active',PayingCustomerFilter]
    list_display_links = ['wp_user_id', 'email', 'full_name']
    search_fields = ['email', 'username', 'pk', 'wp_user_id', 'first_name', 'last_name', 'phone_number']
    inlines = (UserProfileInline,)

    def paying_customer_flag(self, obj):
        # Access the related UserProfile's paying_customer field
        if hasattr(obj, 'userprofile') and obj.userprofile:
            return obj.userprofile.paying_customer
        return False
    paying_customer_flag.boolean = True  # Shows a nice tick mark in admin
    paying_customer_flag.short_description = 'Paying Customer'


def get_inline_instances(self, request, obj=None):
        if obj is None:
            return []
        return super(UserAdmin, self).get_inline_instances(request, obj)


class UserProfileAdmin(admin.ModelAdmin):
    list_display = ['user', 'address_line_1', 'country', 'city', 'state', 'pin_code', 'order_count', 'money_spent', 'paying_customer', 'created_at']
    list_filter = ['paying_customer', 'order_count']
    search_fields = ['user__email', 'user__username', 'user__first_name', 'user__last_name', 'user__wp_user_id', 'money_spent']

class UserIPAddressAdmin(admin.ModelAdmin):
    list_display = ("user_email", "ip_address", "country_name", "country_code", "latitude", "longitude", "created_at")
    list_filter = ("country_code", "created_at", "user")
    search_fields = ("ip_address", "country_name", "country_code", "user__email")
    readonly_fields = ("created_at",)

    def user_email(self, obj):
        return obj.user.email if obj.user else "Anonymous"
    user_email.short_description = "User Email"


admin.site.register(UserIPAddress, UserIPAddressAdmin)
admin.site.register(User, UserAdmin)
admin.site.register(UserProfile, UserProfileAdmin)
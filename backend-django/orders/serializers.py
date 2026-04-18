from .models import Order, Payment, OrderItem,Enrollment, SubscriptionPlan, SubscriptionHistory, UserSubscription,CountryWiseSubscriptionPrice
from rest_framework import serializers
import re
from django.core.exceptions import ValidationError
from users.models import User, UserIPAddress
from courses.serializers import CourseSerializer
from courses.models import Course
from users.serializers import UserDataSerializer
class OrderItemSerializer(serializers.ModelSerializer):
    course = CourseSerializer(read_only=True)
    class Meta:
        model = OrderItem
        fields = ['id', 'course', 'price']


class OrderSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ['full_name', 'email', 'phone_number', 'address', 'country', 'state', 'city', 'pin_code', 'total','coupon', 'discount_percentage']
        extra_kwargs = {
            'country': {'required': True},
            'coupon': {'required': False, 'allow_null': True, 'allow_blank': True},
            'discount_percentage': {'required': False, 'allow_null': True, 'allow_blank': True}
            }

    def validate_email(self, value):
        if not re.match(r"[^@]+@[^@]+\.[^@]+", value):
            raise serializers.ValidationError("Enter a valid email address.")
        
        if self.context['request'] and not self.context['request'].user.is_authenticated:
            if User.objects.filter(email=value).exists():
                raise serializers.ValidationError("User with this email already exists. Please log in.")
            
        return value

    def validate_phone_number(self, value):
        if not value:
            return value
        
        if not str(value).isdigit():
            raise serializers.ValidationError("Phone number must be numeric.")
        
        if len(value) < 10:
            raise serializers.ValidationError("Phone number must be at least 10 digits long.")
        return value

    def validate_pin_code(self, value):
        if not isinstance(value, str) or not value.isdigit():
            raise serializers.ValidationError("Pin code must be a numeric value.")
        return value
    
    def validate(self, data):
        return data
 


class EnrollmentSerializer(serializers.ModelSerializer):
    course = CourseSerializer()
    class Meta:
        model = Enrollment
        fields = ['id', 'user', 'enrollment_date', 'status', 'order_item', 'course_status','course']



class OrderListSerializer(serializers.ModelSerializer):
    user = UserDataSerializer(read_only=True)
    payment_method = serializers.CharField(source='payment.payment_method', read_only=True)
    total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    order_items = OrderItemSerializer(source='orderitem_set', many=True, read_only=True)
    order_date = serializers.DateTimeField(format="%B %d, %Y", read_only=True)
    currency = serializers.CharField(source='payment.currency', read_only=True)

    class Meta:
        model = Order
        fields = ['id','full_name','email','address','currency','country','state','city','pin_code','phone_number', 'order_number', 'order_date', 'order_status', 'payment_method', 'total', 'user','order_items']


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    country_price = serializers.SerializerMethodField()

    class Meta:
        model = SubscriptionPlan
        fields = ['id', 'name', 'plan_type', 'subscription_data','country_price']

    def get_country_price(self, obj):
        request = self.context.get("request")
        ip = request.query_params.get("ip")  # <-- IP sent from frontend

        ip_data = None
        ip_data = UserIPAddress.objects.filter(ip_address=ip).order_by('-created_at').first()
        # Fallback if no IP data or country
        if not ip_data or not ip_data.country_code:
            country_price = CountryWiseSubscriptionPrice.objects.filter(
            subscription_plan=obj,
            country_code='US').first()
            return {
                "amount": str(country_price.amount),
                "regular_amount": str(country_price.regular_amount) if country_price.regular_amount else None,
                "currency": country_price.currency,
                "country_code": 'US',
                "symbol": "$"
            }

        # Country-specific price
        country_price = CountryWiseSubscriptionPrice.objects.filter(
            subscription_plan=obj,
            country_code=ip_data.country_code
        ).first()
        print(country_price)
        print(ip_data.country_code)

        if country_price:
            return {
                "amount": str(country_price.amount),
                "regular_amount": str(country_price.regular_amount) if country_price.regular_amount else None,
                "currency": country_price.currency,
                "country_code": ip_data.country_code,
                "symbol": ip_data.currency.get('native')
            }
        us_price = CountryWiseSubscriptionPrice.objects.filter(
            subscription_plan=obj,
            country_code="US"
        ).first()

        # Fallback to base price
        return {
            "amount": str(us_price.amount),
            "regular_amount": str(us_price.regular_amount) if us_price.regular_amount else None,
            "currency": "USD",
            "country_code": ip_data.country_code,
            "symbol":"$"
        }

class SubscriptionHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionHistory
        fields = '__all__'

class UserSubscriptionSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='plan.name')
    class Meta:
        model = UserSubscription
        fields =['id','name','start_date','end_date','auto_renew','stripe_customer_id','previous_subscription','after_subscription','razorpay_customer_id','is_active','is_canceled','is_switched_plan']
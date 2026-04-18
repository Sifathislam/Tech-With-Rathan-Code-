from django.utils import timezone
from django.db import models
from users.models import User
from courses.models import Course


class Payment(models.Model):
    PAYMENT_METHOD = (
        ('Razorpay', 'Razorpay'),
        ('Stripe', 'Stripe'),
        ('other', 'Other'),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    transaction_id = models.CharField(max_length=100)
    payment_method = models.CharField(choices=PAYMENT_METHOD, max_length=100, blank=True, null=True, help_text="Payment method used for the transaction")
    payment_data = models.JSONField(blank=True, help_text = "JSON Data Format", null=True)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, blank=True, null=True)
    payment_status = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user} - {self.transaction_id}"
    

class Order(models.Model):
    STATUS = (
        ('Pending', 'Pending'),
        ('Processing', 'Processing'),
        ('Hold', 'Hold'),
        ('Completed', 'Completed'),
        ('Cancelled', 'Cancelled'),
        ('Refunded', 'Refunded'),
        ('Failed', 'Failed'),
    )

    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    payment = models.ForeignKey(Payment, on_delete=models.SET_NULL, blank=True, null=True)
    order_number = models.IntegerField(unique=True, null=True)
    order_key = models.CharField(max_length=100, unique=True, blank=True, null=True, help_text="Unique key for the order, can be used for tracking")
    full_name = models.CharField(max_length=100, blank=True, null=True)
    phone_number = models.CharField(max_length=15, blank=True, null=True)
    email = models.EmailField(max_length=50, blank=True, null=True)
    address = models.CharField(max_length=200, blank=True, null=True)
    country = models.CharField(max_length=50, blank=True, null=True)
    state = models.CharField(max_length=50, blank=True, null=True)
    city = models.CharField(max_length=50, blank=True, null=True)
    pin_code = models.CharField(max_length=10, blank=True, null=True)
    coupon = models.CharField(max_length=100, blank=True, null=True)
    discount_percentage = models.CharField(max_length=10, blank=True, null=True)
    total = models.DecimalField(max_digits=10, decimal_places=2,blank=True, null=True)
    order_status = models.CharField(max_length=15, choices=STATUS, default='Pending')
    is_ordered = models.BooleanField(default=False)
    order_date = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return str(self.order_number)
    
    def save(self, *args, **kwargs):
        if not self.order_number:
            last_order = Order.objects.order_by('-order_number').first()
            if last_order:
                self.order_number = int(last_order.order_number) + 1
            else:
                self.order_number = 7001  # Starting point
        super().save(*args, **kwargs)


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='orderitem_set')
    course = models.ForeignKey(Course, on_delete=models.CASCADE)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.course.title
    

class Enrollment(models.Model):
    ENROLLED = 'enrolled'
    IN_PROGRESS = 'in_progress'
    COMPLETED = 'completed'
    CANCELLED = 'cancelled'
    FAILED = 'failed'
    PENDING = 'pending'
    PROCESSING = 'processing'
    REFUNDED = 'refunded'
    
    COURSE_STATUS_CHOICES = [
        (ENROLLED, 'Enrolled'),
        (IN_PROGRESS, 'In Progress'),
        (COMPLETED, 'Completed'),
        (CANCELLED, 'Cancelled'),
        (FAILED, 'Failed'),
        (PENDING, 'Pending'),
        (REFUNDED, 'Refunded'),
    ]
    
    STATUS_CHOICES = [
        ('Approved', 'Approved'),
        ('Cancelled', 'Cancelled'),
        ('Failed', 'Failed'),
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    course = models.ForeignKey(Course, on_delete=models.CASCADE)
    enrollment_date = models.DateTimeField(default=timezone.now)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='Approved')
    order_item = models.ForeignKey(OrderItem, on_delete=models.SET_NULL, null=True, blank=True)
    course_status = models.CharField(max_length=25, choices=COURSE_STATUS_CHOICES, default=ENROLLED, blank=True, null=True)
    is_manual_enrollment = models.BooleanField(default=False, blank=True, null=True)
    

    # def __str__(self):
    #     return self.order_item.course.title




# Subcription Models 
class SubscriptionPlan(models.Model):
    PLAN_CHOICES = (
        ('monthly', 'Monthly'),
        ('yearly', 'Yearly'),
        ('lifetime', 'Lifetime'),
    )
    name = models.CharField(max_length=50)
    plan_type = models.CharField(choices=PLAN_CHOICES, max_length=20)
    # price = models.DecimalField(max_digits=10, decimal_places=2)
    subscription_data = models.JSONField(null=True, blank=True)
    stripe_product_id = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return self.name




class UserSubscription(models.Model):
    
    SUBSCRIBED_PLAN_CHOICES= (
        ('monthly', 'Monthly'),
        ('yearly', 'Yearly'),
        ('lifetime', 'Lifetime'),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    plan = models.ForeignKey(SubscriptionPlan, on_delete=models.SET_NULL, null=True,blank=True)
    auto_renew = models.BooleanField(default=True)
    start_date = models.DateTimeField(default=timezone.now,null=True,blank=True)
    end_date = models.DateTimeField(null=True, blank=True)
    stripe_customer_id = models.CharField(max_length=255, blank=True, null=True)
    stripe_subscription_id = models.CharField(max_length=255, blank=True, null=True)
    
    razorpay_customer_id = models.CharField(max_length=255, blank=True, null=True)
    razorpay_account_id = models.CharField(max_length=255, blank=True, null=True)
    razorpay_plan_id = models.CharField(max_length=255, blank=True, null=True)
    razorpay_subscription_id = models.CharField(max_length=255, blank=True, null=True)
    currency = models.CharField(max_length=50, blank=True, null=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2,blank=True,null=True)

    is_manual_subscription = models.BooleanField(default=False, blank=True, null=True)
    previous_subscription = models.CharField(choices=SUBSCRIBED_PLAN_CHOICES, max_length=20, blank=True,null=True)
    after_subscription = models.CharField(choices=SUBSCRIBED_PLAN_CHOICES, max_length=20, blank=True,null=True)
    is_canceled = models.BooleanField(default=False) 
    is_active = models.BooleanField(default=False)
    is_switched_plan = models.BooleanField(default=False)
    canceled_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(default=timezone.now,blank=True, null=True)

    def __str__(self):
        user_display = self.user.email or self.user.username
        plan_name = self.plan.name if self.plan else "No Plan"
        if self.end_date:
            return f"{user_display} - {plan_name} | Expired On {self.end_date.strftime('%Y-%m-%d')}"
        return f"{user_display} - {plan_name} | Expiry Date: Not Set"
    




class SubscriptionHistory(models.Model):
    PAYMENT_METHOD_CHOICES = (
        ('Stripe', 'Stripe'),
        ('Razorpay', 'Razorpay'),
        ('other', "Other")
    )

    STATUS_CHOICES = (
        ('created', 'Created'),
        ('active', 'Active'),
        ('cancelled', 'Cancelled'),
        ('expired', 'Expired'),
        ('failed', 'Failed'),
        ('renewed', 'Renewed'),
    )

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    subscription = models.ForeignKey(UserSubscription, on_delete=models.CASCADE, related_name='history')
    plan_name = models.CharField(max_length=100)  # Store name at time of transaction
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=5, default='USD')

    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    created_at = models.DateTimeField(default=timezone.now)
    
    transaction_id = models.CharField(max_length=250, blank=True, null=True)

    def __str__(self):
        return f"{self.user.email} | {self.plan_name} | {self.status} on {self.created_at.strftime('%Y-%m-%d')}"
    

class CountryWiseSubscriptionPrice(models.Model):
    subscription_plan = models.ForeignKey(SubscriptionPlan, on_delete=models.CASCADE, null=True, blank=True)
    country_code = models.CharField(max_length=20)
    currency = models.CharField(max_length=10)  # e.g. 'INR', 'USD', 'EUR'
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    regular_amount = models.DecimalField(max_digits=10, decimal_places=2,blank=True, null=True)
    stripe_price_id = models.CharField(max_length=255, blank=True, null=True)
    razorpay_plan_id = models.CharField(max_length=255, blank=True, null=True)



    class Meta:
        unique_together = ("subscription_plan", "country_code")  
        verbose_name = "Country Wise Price"
        verbose_name_plural = "Country Wise Prices"

    def __str__(self):
        return f"{self.subscription_plan.name} - {self.country_code} {self.amount} {self.currency}"
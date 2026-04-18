from .models import Enrollment, Order, OrderItem,UserSubscription,SubscriptionPlan,SubscriptionHistory,CountryWiseSubscriptionPrice
from courses.models import CountryWiseCoursePrice
from rest_framework.response import Response
from rest_framework import status
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from decimal import Decimal
import razorpay
from django.conf import settings
import stripe
import hmac
import hashlib
from datetime import datetime
from datetime import datetime, timedelta,timezone as dt_timezone
from users.models import UserProfile
from django.core.mail import send_mail
import requests
from lms_admin.utils import convert_currency
from decimal import Decimal
import traceback
import os
stripe.api_key = settings.STRIPE_SECRET_KEY
client = razorpay.Client(auth=(settings.RAZORPAY_API_KEY, settings.RAZORPAY_API_SECRET))



def enroll_in_course(user, order_items, status):
    for item in order_items:
        item.course.total_enrolled += 1
        item.course.save()
        Enrollment.objects.create(user=user, course=item.course, status=status, order_item=item)
    return True


def get_ord_items(order):
    order_items = OrderItem.objects.filter(order=order)
    return order_items


def send_order_success_emails(user, order, courses, country_code="IN"):
    try: 
        to_email_user = user.email
        to_email_admin = [settings.ADMIN_EMAIL]
        file_path = os.path.join(settings.MEDIA_ROOT, "interview_files/Tech With Rathan - Django Backend Developer Interview Questions.pdf")

        course_titles = [course.title for course in courses]

        original_total = Decimal("0.00")
        currency = ""
        is_interview_course=False
        for course in courses:
            try:
                cw_price = CountryWiseCoursePrice.objects.get(course=course, country_code=country_code)
                price = cw_price.amount or course.sale_price or course.regular_price
                currency = cw_price.currency
                print("course obj==>", course)
                print("course name ==>",course.title)
                print("course name ==>", course.category.slug)
                if course.category.slug=='interview-questions-course':
                    is_interview_course=True
                    print("the is interview is true")
            except CountryWiseCoursePrice.DoesNotExist:
                print("print form line 64")
                price = course.sale_price or course.regular_price
                currency = course.currency_code

            original_total += Decimal(price)



        discount_percent = Decimal(order.discount_percentage or 0)
        has_coupon = bool(order.coupon and discount_percent > 0)

        if discount_percent == 100:
            show_discount_info = False
            payment_summary = (
            "The total order amount has been waived as a result of a 100% discount coupon. "
            "No payment transaction was initiated or processed for this order."
            )

            final_total = 0
        else:
            show_discount_info = True
            discount_amount = round(original_total * discount_percent / 100, 2)
            final_total = Decimal(round(original_total - discount_amount, 2))
            payment_summary = f"""
            Original Total: {currency}{original_total}
            Discount: -{currency}{discount_amount} ({discount_percent}%)
            Final Total Paid: {currency}{final_total}
            """

        context = {
            'full_name': order.full_name,
            'order_number': order.order_number,
            'course_titles': course_titles,
            'email': user.email,
            'phone': order.phone_number,
            'address': order.address,
            'city': order.city,
            'state': order.state,
            'country': order.country,
            'coupon_code': order.coupon,
            'discount_percent': discount_percent,
            'show_discount_info': show_discount_info,
            'payment_summary': payment_summary,
            'final_total': final_total,
            'original_total': original_total,
            'discount_amount': discount_amount if show_discount_info else 0,
            'currency': currency.upper(),
            'has_coupon': has_coupon,
        }

        subject = f"Order Confirmation - #{order.order_number}"
        user_message = render_to_string("emails/order_success_user.html", context)
        admin_message = render_to_string("emails/order_success_admin.html", context)

        # Send to user
        user_email = EmailMultiAlternatives(subject, user_message, settings.DEFAULT_FROM_EMAIL, [to_email_user])
        user_email.attach_alternative(user_message, "text/html")
        if is_interview_course and os.path.exists(file_path):
            print("i'm in the attachment add condition")
            user_email.attach_file(file_path)
        print("email send now ")
        user_email.send()

        # Send to admin
        admin_email = EmailMultiAlternatives(f"{subject}", admin_message, settings.DEFAULT_FROM_EMAIL, to_email_admin)
        admin_email.attach_alternative(admin_message, "text/html")
        admin_email.send()
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()

def send_free_course_enrollment_email(user, course):
    try:
        print("pending")
        full_name = f"{user.first_name} {user.last_name}".strip()
        course_title = course.title

        subject = f"Enrollment Confirmation - {course_title}"

        # Email content for user
        user_message = f"""
        <p>Dear {full_name},</p>

        <p>Congratulations! You have successfully enrolled in the course:</p>
        <h3>{course_title}</h3>

        <p>You can now access the course from your dashboard.</p>

        <p>If you have any questions or need assistance, feel free to contact us.</p>

        <p>Best regards,<br>Tech With Rathan</p>
        """

        # Email content for admin
        admin_message = f"""
        <p>Admin Notification:</p>

        <p>User <strong>{full_name}</strong> ({user.email}) has enrolled in the free course:</p>
        <h3>{course_title}</h3>

        <p>No payment was processed for this enrollment.</p>
        """

        # Send email to user
        user_email = EmailMultiAlternatives(subject, '', settings.DEFAULT_FROM_EMAIL, [user.email])
        user_email.attach_alternative(user_message, "text/html")
        user_email.send()

        # Send email to admin
        admin_email = EmailMultiAlternatives(subject, '', settings.DEFAULT_FROM_EMAIL, [settings.ADMIN_EMAIL])
        admin_email.attach_alternative(admin_message, "text/html")
        print("send")
        admin_email.send()
    
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()

def get_or_create_stripe_price(country_price):
    current_price_cents = int(country_price.amount * 100)
    plan = country_price.subscription_plan

    print("plan ==>", plan)

    # Determine recurring interval
    recurring = None
    if plan.plan_type == "monthly":
        recurring = {"interval": "month"}
    elif plan.plan_type == "yearly":
        recurring = {"interval": "year"}

    # Case 1: Product exists
    if plan.stripe_product_id:
        if country_price.stripe_price_id:
            # Price already exists → reuse it
            print("already exits plan id==>", country_price.stripe_price_id)
            return country_price.stripe_price_id
        else:
            # Price does not exist → create new price
            price = stripe.Price.create(
                unit_amount=current_price_cents,
                currency=country_price.currency.lower(),
                recurring=recurring,
                product=plan.stripe_product_id,
            )
            country_price.stripe_price_id = price.id
            country_price.save(update_fields=["stripe_price_id"])
            return price.id

    # Case 2: Product does not exist → create both product and price
    product = stripe.Product.create(name=plan.name)
    price = stripe.Price.create(
        unit_amount=current_price_cents,
        currency=country_price.currency.lower(),
        recurring=recurring,
        product=product.id,
    )

    # Save product ID on plan
    plan.stripe_product_id = product.id
    plan.save(update_fields=["stripe_product_id"])

    # Save price ID on country_price
    country_price.stripe_price_id = price.id
    country_price.save(update_fields=["stripe_price_id"])

    return price.id


# Create Stripe Customer
def customer_creator_stripe(user):
    # Try to get the latest subscription
    existing_sub = UserSubscription.objects.filter(user=user).order_by('-start_date').first()

    if existing_sub and existing_sub.stripe_customer_id:
        return existing_sub.stripe_customer_id

    # If no existing customer ID, create a new one
    customer = stripe.Customer.create(
        name=user.full_name(),  # or user.full_name() if defined
        email=user.email,
        metadata={
            "django_user_id": str(user.id),
            "username": user.username,
        }
    )

    return customer.id 


#  Utility: Create Razorpay Customer
def customer_creator_razorpay(user):
    existing_sub = UserSubscription.objects.filter(user=user).order_by('-start_date').first()

    if existing_sub and existing_sub.razorpay_customer_id:
        return existing_sub.razorpay_customer_id

    customer = client.customer.create({
        "email": user.email,
        "fail_existing": "0",
    })

    return customer['id']


def verify_razorpay_signature(payload, received_signature, secret_key):
    """
    Verifies Razorpay signature using HMAC SHA256.
    """
    generated_signature = hmac.new(
        bytes(secret_key, 'utf-8'),
        msg=bytes(payload, 'utf-8'),
        digestmod=hashlib.sha256
    ).hexdigest()
    
    return hmac.compare_digest(generated_signature, received_signature)

def create_user_subscription(user, razorpay_subscription_id,payment_id, account_id,plan_id,plan_obj_name,customer_id,currency,amount):
    subscription = client.subscription.fetch(razorpay_subscription_id)
    status = subscription['status']
    if status not in ['active', 'authenticated']:
        raise ValueError(f"Subscription {razorpay_subscription_id} is not active")

    start_at = datetime.fromtimestamp(subscription["start_at"], tz=dt_timezone.utc) if subscription['start_at'] else None
    end_at = datetime.fromtimestamp(subscription["current_end"], tz=dt_timezone.utc) if subscription['current_end'] else None
    country_price_wise_plan = CountryWiseSubscriptionPrice.objects.filter(razorpay_plan_id=plan_id).first()
    plan_obj = SubscriptionPlan.objects.filter(id=country_price_wise_plan.subscription_plan.id).first()
  
    # Find existing subscription record for this user/customer/subscription
    sub_obj = UserSubscription.objects.filter(
        razorpay_subscription_id=razorpay_subscription_id,
        user=user,
    ).first()

    # If user is None, try to get UserSubscription by customer_id
    if not sub_obj and user is None:
        sub_obj = UserSubscription.objects.filter(
            razorpay_subscription_id=razorpay_subscription_id,
            razorpay_customer_id=customer_id,
        ).first()

    if sub_obj:
        sub_obj.plan = plan_obj if plan_obj else None
        sub_obj.start_date = start_at
        sub_obj.end_date = end_at
        sub_obj.razorpay_customer_id = customer_id
        sub_obj.razorpay_account_id = account_id
        sub_obj.razorpay_plan_id = plan_id
        sub_obj.currency = currency
        sub_obj.amount = amount        
        sub_obj.is_active = True
        sub_obj.save()
         # Log history
        SubscriptionHistory.objects.create(
            user=user,
            subscription=sub_obj,
            plan_name=plan_obj.name,
            payment_method="Razorpay",
            amount=amount,
            currency=currency,
            status="active",
            transaction_id=payment_id,
        )
        try:
            user_profile = UserProfile.objects.get(user=user)
            main_currency = currency[0] if isinstance(currency, (list, tuple)) else currency
            if main_currency != 'INR':
                converted_amount_dict = convert_currency(amount, main_currency,'INR')
                if 'converted_amount' in converted_amount_dict:
                    converted_amount = converted_amount_dict['converted_amount']
                user_profile.money_spent+=Decimal(str(round(float(converted_amount), 2)))
                print(converted_amount)
            else:
                user_profile.money_spent+=amount
                print(amount)

            user_profile.paying_customer=True
            user_profile.save()
        except Exception as e:
            print(e)
        return sub_obj


def send_subscription_email(event, user=None, subscription=None, amount=None, currency='USD', subscription_type='monthly',):
    """
    Send email notifications to user and admin for subscription events.

    """
    if not user:
        return False
    
    # --- Format subscription type nicely ---
    subscription_type_name = subscription_type.capitalize()  # Monthly, Yearly, One-time
    if subscription_type == 'lifetime':
        currency = currency
    else:
        if currency not in ['USD', 'INR']:
            currency = currency[0]
    
    event_template_map = {
        "subscription.activated": ("emails/subscription_activated.html", f"Your {subscription_type_name} Subscription Activated!"),
        "lifetime": ("emails/subscription_activated.html", f"Your {subscription_type_name} Subscription Activated!"),
        "subscription.charged": ("emails/subscription_charged.html", f"Your {subscription_type_name} Subscription Renewed"),
        "subscription.cancelled": ("emails/subscription_cancelled.html", f"{subscription_type_name} Subscription Cancelled / Payment Failed"),
        "subscription.halted": ("emails/subscription_cancelled.html", f"{subscription_type_name} Subscription Cancelled / Payment Failed"),
    }
    if event == "subscription.charged":
         admin_action = "Renewed"
    else:
        admin_action = event.replace("subscription.", "").capitalize()
    admin_subject = f"{subscription_type_name} Subscription {admin_action} — {user.first_name} {user.last_name}"
    # If event not recognized, stop execution
    if event not in event_template_map:
        print(f"[Warning] Unknown subscription event: {event}")
        return False
    template, subject = event_template_map[event]

    if event == "subscription.charged":
        event_name = "RENEWED"
    else:
        event_name = event.split('.')[-1].upper()

    # --- Context for rendering ---
    context = {
        "user": user,
        "subscription": subscription,
        "amount": amount,
        "currency": currency,
        "subscription_type": subscription_type_name,
        "subject": subject,
        "admin_subject":admin_subject,
        "event": event_name,
        "now_year": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
     # --- Send User Email ---
    try:
        html_content = render_to_string(template, context)
        msg = EmailMultiAlternatives(
            subject=subject,
            body="",  # HTML only
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email],
        )
        msg.attach_alternative(html_content, "text/html")
        msg.send(fail_silently=False)
    except Exception as e:
        print(f"Error sending user email: {e}")
        return False

    # --- Send Admin Email ---
    try:
        admin_html = render_to_string("emails/admin_notification.html", context)

        msg_admin = EmailMultiAlternatives(
            subject=admin_subject,
            body="",  # HTML only
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[settings.ADMIN_EMAIL],
        )
        msg_admin.attach_alternative(admin_html, "text/html")
        msg_admin.send(fail_silently=False)
    except Exception as e:
        print(f"Error sending admin email: {e}")
        return False

    return True



def send_stripe_subscription_email(event, user=None, subscription=None, amount=None, currency='USD', subscription_type='monthly'):

    if not user:
        return False

    # --- Format subscription type nicely ---
    subscription_type_name = subscription_type.capitalize()  # Monthly, Yearly, One-time
    currency_symbol = currency if currency else 'USD'

    # Map Stripe events to your existing email templates
    stripe_event_template_map = {
        "checkout.session.completed": ("emails/subscription_activated.html", f"Your {subscription_type_name} Subscription Activated!"),
        "lifetime": ("emails/subscription_activated.html", f"Your {subscription_type_name} Subscription Activated!"),
        "customer.subscription.updated": ("emails/subscription_charged.html", f"Your {subscription_type_name} Subscription Renewed"),
    }
    
    if event == "customer.subscription.updated":
        admin_action = "Renewed"
    else:
        admin_action = event.replace("customer.subscription.", "").replace("checkout.session.", "").replace("invoice.payment_", "").capitalize()

    admin_subject = f"Stripe {subscription_type_name} Subscription {admin_action} — {user.first_name} {user.last_name}"
        
    # If event not recognized, stop execution
    if event not in stripe_event_template_map:
        print(f"[Warning] Unknown Stripe subscription event: {event}")
        return False
    
    template, subject = stripe_event_template_map[event]

    if event == "customer.subscription.updated":
        event_name = "RENEWED"
    elif event == "checkout.session.completed":
        event_name = "ACTIVATED"
    else:
        event_name = event.split(".")[-1].upper()

    # --- Context for rendering  ---
    context = {
        "user": user,
        "subscription": subscription,
        "amount": amount,
        "currency": currency_symbol,
        "subscription_type": subscription_type_name,
        "subject": subject,
        "admin_subject": admin_subject,
        "event": event_name,
        "now_year": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "payment_provider": "Stripe",  # Optional: to differentiate in templates if needed
    }
    
    # --- Send User Email ---
    try:
        html_content = render_to_string(template, context)
        msg = EmailMultiAlternatives(
            subject=subject,
            body="",  # HTML only
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email],
        )
        msg.attach_alternative(html_content, "text/html")
        msg.send(fail_silently=False)
        print(f"Successfully sent Stripe user email for event: {event_name}")
    except Exception as e:
        print(f"Error sending Stripe user email: {e}")
        return False

    # --- Send Admin Email ---
    try:
        admin_html = render_to_string("emails/admin_notification.html", context)

        msg_admin = EmailMultiAlternatives(
            subject=admin_subject,
            body="",  # HTML only
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[settings.ADMIN_EMAIL],
        )
        msg_admin.attach_alternative(admin_html, "text/html")
        msg_admin.send(fail_silently=False)
        print(f"Successfully sent Stripe admin email for event: {event_name}")
    except Exception as e:
        print(f"Error sending Stripe admin email: {e}")
        return False

    return True

# Update Subscription 

 # Unified subscription update function
def update_subscription(subscription_id, status=None, end_at=None, currency=None, amount=None, user=None, plan_obj_name=None,payment_id=None):
    sub_obj = UserSubscription.objects.filter(razorpay_subscription_id=subscription_id).first()
    if not sub_obj:
        return False
    if status:
        sub_obj.is_active = status == 'active'
    if end_at:
        sub_obj.end_date = end_at
    sub_obj.save()

    # Always log history for renewal/charge
    if plan_obj_name and user and end_at and amount:
        SubscriptionHistory.objects.create(
            user=user,
            subscription=sub_obj,
            plan_name=plan_obj_name,
            payment_method="Razorpay",
            amount=amount,
            currency=currency or 'INR',
            status="active" if sub_obj.is_active else "inactive",
            transaction_id=payment_id,
        )
        user_profile = UserProfile.objects.get(user=user)
        # user_profile.money_spent+=order.total
        main_currency = currency[0] if isinstance(currency, (list, tuple)) else currency
        if main_currency != 'INR':
            converted_amount_dict = convert_currency(amount, main_currency,'INR')
            if 'converted_amount' in converted_amount_dict:
                converted_amount = converted_amount_dict['converted_amount']
            user_profile.money_spent+=Decimal(str(round(float(converted_amount), 2)))
        else:
            user_profile.money_spent+=Decimal(str(round(amount)))

    return True

def get_plan_info(plan_id):
    """
    Fetch Razorpay plan details using Razorpay Python SDK.

    Args:
        plan_id (str): Razorpay Plan ID

    Returns:
        dict: Plan details or error info
    """
    try:
        plan = client.plan.fetch(plan_id)
        return plan  # This is already a Python dict
    except razorpay.errors.BadRequestError as e:
        return {"error": f"Bad request: {str(e)}"}
    except razorpay.errors.ServerError as e:
        return {"error": f"Server error: {str(e)}"}
    except Exception as e:
        return {"error": f"Unknown error: {str(e)}"}

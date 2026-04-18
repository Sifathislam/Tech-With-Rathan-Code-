from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.conf import settings
from datetime import datetime
from django.core.mail import EmailMessage
from django.template.loader import render_to_string
from django.utils import timezone
import traceback

def send_payment_success_email(user, order, batch, live_class, addons, amount, currency, transaction_id,payment):
    try:
        """Send email when payment is successful"""
        
        subject = "Payment Successful"
        
        context = {
            'subject': subject,
            'user': user,
            'order': order,
            'batch': batch,
            'live_class': live_class,
            'addons': addons,
            'amount': amount,
            'currency': currency,
            'transaction_id': transaction_id,
            'now_year': datetime.now().year,
            "discount_percentage":payment.price_info.get("discount_percentage"),
            "discount_amount":payment.price_info.get("discount_amount"),
        }
        
        html_content = render_to_string('emails/payment_success.html', context)
        
        email = EmailMultiAlternatives(
            subject=subject,
            body=f"Hi {user.first_name}, your payment has been received successfully.",
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email]
        )
        email.attach_alternative(html_content, "text/html")
        email.send(fail_silently=False)
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()


def send_enrollment_confirmation_email(user, enrollment, batch, live_class, addons, amount, currency,payment):
    try:
        """Send email when enrollment is confirmed"""
        
        subject = "Enrollment Confirmed"
        
        context = {
            'subject': subject,
            'user': user,
            'enrollment': enrollment,
            'batch': batch,
            'live_class': live_class,
            'addons': addons,
            'amount': amount,
            'currency': currency,
            'now_year': datetime.now().year,
            "discount_percentage":payment.price_info.get("discount_percentage"),
            "discount_amount":payment.price_info.get("discount_amount"),
        }
        
        html_content = render_to_string('emails/enrollment_confirmed.html', context)
        
        email = EmailMultiAlternatives(
            subject=subject,
            body=f"Hi {user.first_name}, your enrollment has been confirmed!",
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email]
        )
        email.attach_alternative(html_content, "text/html")
        email.send(fail_silently=False)
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()

    

def send_payment_failed_email(user, order, live_class, amount, currency, transaction_id=None):
    try:
        subject = "Payment Failed - TechWithRathan"
        context = {
            "subject": subject,
            "user": user,
            "order": order,
            "live_class": live_class,
            "amount": amount,
            "currency": currency,
            "transaction_id": transaction_id,
            "now": timezone.now(),
            "now_year": timezone.now().year,
        }

        message = render_to_string("emails/payment_failed_email.html", context)
        mail = EmailMessage(subject, message, to=[user.email])
        mail.content_subtype = "html"
        mail.send()
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()




# Update this email to your admin(s)

def send_admin_enrollment_success_email(user, order, batch, live_class, addons, amount, currency, transaction_id,payment):
    try:
        subject = f"Enrollment Success - {user.first_name} ({live_class.title})"
        context = {
            "subject": subject,
            "user": user,
            "order": order,
            "batch": batch,
            "live_class": live_class,
            "addons": addons,
            "amount": amount,
            "currency": currency,
            "transaction_id": transaction_id,
            "now_year": timezone.now().year,
            "discount_percentage":payment.price_info.get("discount_percentage"),
            "discount_amount":payment.price_info.get("discount_amount"),
        }
        message = render_to_string("emails/admin_enrollment_success_email.html", context)
        mail = EmailMessage(subject, message, to=[settings.ADMIN_EMAIL])
        mail.content_subtype = "html"
        mail.send()
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()


def send_admin_enrollment_failed_email(user, order, batch, live_class, amount, currency, transaction_id=None):
    try:
        subject = f"⚠ Enrollment Failed - {user.first_name} ({live_class.title})"
        context = {
            "subject": subject,
            "user": user,
            "order": order,
            "batch": batch,
            "live_class": live_class,
            "amount": amount,
            "currency": currency,
            "transaction_id": transaction_id,
            "now": timezone.now(),
            "now_year": timezone.now().year,
        }
        message = render_to_string("emails/admin_enrollment_failed_email.html", context)
        mail = EmailMessage(subject, message, to=[settings.ADMIN_EMAIL])
        mail.content_subtype = "html"
        mail.send()
    except Exception as e:
    # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()

from django.conf import settings
from.models import CountryCurrency
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils import timezone
import traceback

def get_site_currency_and_price(user_country):
    try:
        country_currency = CountryCurrency.objects.get(country=user_country)
        return country_currency.currency_code, country_currency.currency_symbol, country_currency.custom_price
    except CountryCurrency.DoesNotExist:
        # Fallback to default site-wide currency settings
        return settings.DEFAULT_SITE_CURRENCY_CODE, settings.DEFAULT_SITE_CURRENCY_SYMBOL, None
    

def get_final_payment_amount(discount_percentage, current_amount):
    discounted_price = current_amount / discount_percentage
    return discounted_price


def send_contact_email(data: dict):
    try: 
        subject = f"You have a new message from a {data['role']} - {data['name']}"

        data["now"] = timezone.now()
        html_body = render_to_string('emails/contact_message.html', data)

        plain_lines = [
            f"Name: {data['name']}",
            f"Email: {data['email']}",
            f"Role: {data['role']}",
        ]
        if data['role'] == 'other' and data.get('specify'):
            plain_lines.append(f"Specify: {data['specify']}")
        plain_lines.append("Message:")
        plain_lines.append(data['message'])

        plain_body = "\n".join(plain_lines)

        msg = EmailMultiAlternatives(
            subject=subject,
            body=plain_body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[settings.ADMIN_EMAIL],
            headers={'Reply-To': data['email']}
        )
        msg.attach_alternative(html_body, "text/html")
        msg.send()
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()

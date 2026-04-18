import re
import datetime
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from courses.models import CountryWiseCoursePrice
import requests
import traceback

def convert_youtube_duration(duration_str):
    """Converts YouTube duration string (PT#M#S) to HH:MM format.

    Args:
        duration_str: The YouTube duration string (e.g., PT8M5S).

    Returns:
        The duration in HH:MM format (e.g., 00:08).
    """
    
    # Regular expression to match duration components
    match = re.match(r"PT(\d+H)?(\d+M)?(\d+S)?", duration_str)

    if match:
        hours = int(match.group(1)[:-1]) if match.group(1) else 0
        minutes = int(match.group(2)[:-1]) if match.group(2) else 0
        seconds = int(match.group(3)[:-1]) if match.group(3) else 0

        # Format hours and minutes as strings with leading zeros
        formatted_hours = str(hours).zfill(2)
        formatted_minutes = str(minutes).zfill(2)
        formatted_seconds = str(seconds).zfill(2)
        
        if hours > 0:
            return f"{formatted_hours}:{formatted_minutes}:{formatted_seconds}"
        else:
            return f"{formatted_minutes}:{formatted_seconds}"

    # If the format is not recognized, return the original string
    return duration_str




def send_student_email(data: dict):
    try:
        subject = data['subject']

        html_body = render_to_string('emails/student_massage_email.html', data)

        plain_lines = [
            f"Email: {data['email']}",
        ]
        plain_lines.append("Message:")
        plain_lines.append(data['message'])

        plain_body = "\n".join(plain_lines)

        msg = EmailMultiAlternatives(
            subject=subject,
            body=plain_body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[data['email']],
        )
        msg.attach_alternative(html_body, "text/html")
        msg.send()
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()


def convert_currency(amount, from_currency, to_currency):

    access_key = settings.EXCONVERTAPI_KEY
    if not access_key:
            return {"error": "Missing ExConvert API key."}

    url = "https://api.exconvert.com/convert"
    params = {
        "access_key": access_key,
        "from": from_currency.upper(),
        "to": to_currency.upper(),
        "amount": amount,
    }

    try:
        resp = requests.get(url, params=params, timeout=10)
        resp.raise_for_status()
        data = resp.json()

        converted_dict = data.get("result", {})
        # get the value for the 'to_currency' key
        converted_amount = converted_dict.get(to_currency.upper())
        rate = converted_dict.get("rate")

        return {
            "amount": amount,
            "from": from_currency.upper(),
            "to": to_currency.upper(),
            "converted_amount": converted_amount,
            "rate": rate,
        }

    except Exception as e:
        return {"error": str(e)}
    

def get_course_price(course, country_code = ""):
    if country_code:
        price = CountryWiseCoursePrice.objects.filter(course=course, country_code=country_code).first()
        if price:
            return price.amount,price.currency
        
    # fallback
    if course.sale_price:
        return course.sale_price,course.currency_code
    return course.regular_price,course.currency_code
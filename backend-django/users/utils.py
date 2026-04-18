from django.conf import settings
from django.core.mail import EmailMessage
from django.template.loader import render_to_string
from django.utils.http import urlsafe_base64_encode
from django.utils.encoding import force_bytes
from django.contrib.auth.tokens import default_token_generator
import traceback


def send_verification_email(user, mail_subject, email_template):
    try:
        from_email = settings.DEFAULT_FROM_EMAIL
        message = render_to_string(email_template, {
            'user': user,
            'domain': settings.SITE_URL,
            'uid': urlsafe_base64_encode(force_bytes(user.pk)),
            'token': default_token_generator.make_token(user),
        })
        to_email = user.email
        mail = EmailMessage(mail_subject, message, from_email, to=[to_email])
        mail.content_subtype = "html"
        mail.send()
    except Exception as e:
        # Silent handling (won't break the app)
        print("Email sending failed")
        print("Error:", str(e))
        traceback.print_exc()

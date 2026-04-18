import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from django.core.mail import get_connection, EmailMultiAlternatives
from django.conf import settings
from django.utils import timezone
from django.urls import reverse
import logging

logger = logging.getLogger(__name__)

class EmailService:
    """Service class for handling email operations"""
    
    @staticmethod
    def get_smtp_connection(smtp_config):
        """Create SMTP connection from configuration"""
        try:
            connection = get_connection(
                backend='django.core.mail.backends.smtp.EmailBackend',
                host='smtp.gmail.com',
                port=587,
                username='sifathislam790@gmail.com',
                password='awvvebxfijdqxciw',
                use_tls=True,
                fail_silently=False,
            )
            print("connection ==>", connection)
            return connection
        except Exception as e:
            logger.error(f"SMTP connection error: {str(e)}")
            return None
    
    @staticmethod
    def add_tracking_pixel(body, tracking_id, request=None):
        """Add tracking pixel to email body"""
        if request:
            tracking_url = request.build_absolute_uri(
                reverse('track_email_open', args=[tracking_id])
            )
        else:
            # Fallback to settings
            base_url = getattr(settings, 'BASE_URL', 'http://localhost:8000')
            tracking_url = f"{base_url}/api/v1/bulk-email/track/open/{tracking_id}/"
        
        tracking_pixel = f'<img src="{tracking_url}" width="1" height="1" alt="" />'
        
        # Add tracking pixel before closing body tag
        if '</body>' in body:
            body = body.replace('</body>', f'{tracking_pixel}</body>')
        else:
            body += tracking_pixel
        
        return body
    
    @staticmethod
    def wrap_links_with_tracking(body, tracking_id, request=None):
        """Wrap all links in email with tracking URLs"""
        import re
        
        if request:
            click_url = request.build_absolute_uri(
                reverse('track_email_click', args=[tracking_id])
            )
        else:
            base_url = getattr(settings, 'BASE_URL', 'http://localhost:8000')
            click_url = f"{base_url}/api/v1/bulk-email/track/click/{tracking_id}/"
        
        # Find all href links
        def replace_link(match):
            original_url = match.group(1)
            # Skip if it's already a tracking URL
            if 'track/click' in original_url:
                return match.group(0)
            return f'href="{click_url}?url={original_url}"'
        
        body = re.sub(r'href="([^"]+)"', replace_link, body)
        return body
    
    @staticmethod
    def prepare_email_body(campaign, tracking_id, request=None):
        """Prepare email body with tracking"""
        body = campaign.body
        
        # Add tracking pixel
        body = EmailService.add_tracking_pixel(body, tracking_id, request)
        
        # Add click tracking
        body = EmailService.wrap_links_with_tracking(body, tracking_id, request)
        
        return body
    
    @staticmethod
    def send_single_email(email_log, campaign, smtp_connection, request=None):
        """Send a single email with tracking"""
        try:
            # Prepare email body with tracking
            body = EmailService.prepare_email_body(
                campaign, 
                email_log.tracking_id,
                request
            )
            
            # Create email message
            email = EmailMultiAlternatives(
                subject=campaign.subject,
                body=body,
                from_email=smtp_connection.username,
                to=[email_log.user.email],
                connection=smtp_connection
            )
            
            # Attach HTML version
            email.attach_alternative(body, "text/html")
            
            # Send email
            email.send(fail_silently=False)
            
            # Mark as sent
            email_log.mark_as_sent()
            
            logger.info(f"Email sent successfully to {email_log.user.email}")
            return True
            
        except Exception as e:
            error_message = str(e)
            email_log.mark_as_failed(error_message)
            logger.error(f"Failed to send email to {email_log.user.email}: {error_message}")
            return False
    
    @staticmethod
    def test_smtp_connection(smtp_config):
        """Test SMTP connection"""
        try:
            connection = EmailService.get_smtp_connection(smtp_config)
            if connection:
                connection.open()
                connection.close()
                return True, "Connection successful"
            return False, "Failed to create connection"
        except Exception as e:
            return False, str(e)
    
    @staticmethod
    def validate_email_content(subject, body):
        """Validate email content"""
        errors = []
        
        if not subject or len(subject.strip()) < 3:
            errors.append("Subject must be at least 3 characters long")
        
        if not body or len(body.strip()) < 10:
            errors.append("Body must be at least 10 characters long")
        
        # Check for common spam triggers
        spam_words = ['FREE', 'WINNER', 'CLICK HERE NOW', 'LIMITED TIME']
        subject_upper = subject.upper()
        for word in spam_words:
            if word in subject_upper:
                errors.append(f"Subject contains potential spam trigger: {word}")
        
        return len(errors) == 0, errors
    
    @staticmethod
    def personalize_email(body, user):
        """Personalize email content for user"""
        replacements = {
            '{{first_name}}': user.first_name or user.username,
            '{{last_name}}': user.last_name or '',
            '{{full_name}}': f"{user.first_name} {user.last_name}".strip() or user.username,
            '{{email}}': user.email,
            '{{username}}': user.username,
        }
        
        for placeholder, value in replacements.items():
            body = body.replace(placeholder, value)
        
        return body
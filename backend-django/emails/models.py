from django.db import models
from django_ckeditor_5.fields import CKEditor5Field
from django.contrib.auth import get_user_model
from .encryption import PasswordEncryption
import uuid
from django.utils import timezone

User = get_user_model()

# Create your models here.
SUBSCRIPTION = 'subscription'
ADD_TO_CART = 'add_to_cart'
CHECKOUT = 'checkout'

REASON_CHOICES = [
    (SUBSCRIPTION, 'Subscription'),
    (ADD_TO_CART, 'Add to Cart'),
    (CHECKOUT, 'Checkout'),
]

class AbandonedCartEmail(models.Model):

    email = models.EmailField(max_length=150)
    sending_reason = models.CharField(max_length=50,choices=REASON_CHOICES,blank=True,null=True,help_text="Reason for sending the email")
    course_items = models.JSONField(help_text="Store the info of course that are abandoned", null=True, blank=True)
    is_sent = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Abandoned Cart Email"
        verbose_name_plural = "Abandoned Cart Emails"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.email} - {self.sending_reason}"



class EmailSendingTime(models.Model):
    MINUTE = 'minute'
    HOUR = 'hour'
    DAY = 'day'
    WEEK = 'week'
    MONTH = 'month'

    TIME_CHOICES = [
        (MINUTE, 'Minute'),
        (HOUR, 'Hour'),
        (DAY, 'Day'),
        (WEEK, 'Week'),
        (MONTH, 'Month'),
    ]

    name = models.CharField(max_length=150)
    delay_time = models.CharField(max_length=20, blank=True, null=True)
    time_type = models.CharField(max_length=50,choices=TIME_CHOICES,blank=True,null=True,help_text="Time when the email should send") 
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name}"


class EmailTemplate(models.Model):
    name = models.CharField(max_length=150)
    subject = models.CharField(max_length=250)
    mail_body = CKEditor5Field('Email Full Body', config_name='extends')
    created_at = models.DateTimeField(auto_now_add=True)
    active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Email Template"
        verbose_name_plural = "Email Templates"
        ordering = ['-created_at']

    def __str__(self):
        return self.name
    

# Update your existing WorkFlow model
class WorkFlow(models.Model):
    name = models.CharField(max_length=150)
    sending_reason = models.CharField(max_length=50, choices=REASON_CHOICES, blank=True, null=True)
    
    # New fields for visual workflow
    workflow_data = models.JSONField(default=dict, help_text="Store visual workflow configuration")
    is_visual = models.BooleanField(default=False, help_text="Is this a visual workflow?")
    
    created_at = models.DateTimeField(auto_now_add=True)
    active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Workflow"
        verbose_name_plural = "Workflows"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} - {self.sending_reason}"
    
class WorkflowStep(models.Model):
    STEP_TYPES = [
        ('trigger', 'Trigger'),
        ('delay', 'Delay'), 
        ('action', 'Action'),
    ]
    
    workflow = models.ForeignKey(WorkFlow, related_name='steps', on_delete=models.CASCADE)
    step_type = models.CharField(max_length=20, choices=STEP_TYPES)
    step_order = models.PositiveIntegerField(default=0)
    step_data = models.JSONField(default=dict, help_text="Store step configuration data")
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['step_order']
    
    def __str__(self):
        return f"{self.workflow.name} - {self.step_type} #{self.step_order}"

class EmailLog(models.Model):
    STATUS_CHOICES = [
        ('sent', 'Sent'),
        ('failed', 'Failed'),
        ('error', 'Error'),
        ('bounced', 'Bounced'),
        ('opened', 'Opened'),
        ('clicked', 'Clicked'),
    ]
    
    email_record = models.CharField(max_length=250)
    template = models.ForeignKey(EmailTemplate,on_delete=models.SET_NULL,null=True,blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    error_message = models.TextField(blank=True, null=True)
    sent_at = models.DateTimeField(auto_now_add=True)
    opened_at = models.DateTimeField(null=True, blank=True)
    clicked_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-sent_at']
        
    def __str__(self):
        return f"{self.email_record} - {self.status} - {self.sent_at}"


class WorkflowQueue(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('done', 'Done'),
        ('failed', 'Failed'),
    ]

    workflow = models.ForeignKey(WorkFlow, on_delete=models.CASCADE)
    email_record = models.ForeignKey(AbandonedCartEmail, on_delete=models.CASCADE)
    next_step = models.ForeignKey(WorkflowStep, on_delete=models.CASCADE)

    # CORRECTED FIELD NAME
    scheduled_at = models.DateTimeField(help_text="When this workflow step should be executed")

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
        db_index=True
    )

    attempts = models.PositiveSmallIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['scheduled_at', 'status']),
        ]
        ordering = ['scheduled_at']

    def __str__(self):
        return f"{self.workflow} → Step {self.next_step_id} at {self.scheduled_at}"

# ==================== SMTP Configuration Model ====================
class SMTPConfiguration(models.Model):
    SMTP_TYPES = (
        ('marketing_promotional', 'Marketing & Promotional'),
        ('other', 'Other Emails'),
    )
    
    name = models.CharField(max_length=100)
    smtp_type = models.CharField(max_length=50, choices=SMTP_TYPES)
    host = models.CharField(max_length=255)
    port = models.IntegerField()
    username = models.CharField(max_length=255)
    _password = models.TextField(db_column='password')  # Stored encrypted
    use_tls = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'smtp_configuration'
        verbose_name = 'SMTP Configuration'
        verbose_name_plural = 'SMTP Configurations'
    
    @property
    def password(self):
        """Get decrypted password"""
        return PasswordEncryption.decrypt_password(self._password)
    
    @password.setter
    def password(self, value):
        """Set password (encrypts automatically)"""
        self._password = PasswordEncryption.encrypt_password(value)
    
    def __str__(self):
        return f"{self.name} ({self.get_smtp_type_display()})"

# ==================== Email Campaign Model ====================
class EmailCampaign(models.Model):
    EMAIL_TYPES = (
        ('marketing', 'Marketing'),
        ('announcement', 'Announcement'),
        ('other', 'Other'),
    )
    
    STATUS_CHOICES = (
        ('draft', 'Draft'),
        ('scheduled', 'Scheduled'),
        ('sending', 'Sending'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('paused', 'Paused'),
    )
    
    title = models.CharField(max_length=300)
    email_type = models.CharField(max_length=20, choices=EMAIL_TYPES)
    subject = models.CharField(max_length=500)
    body = models.TextField()
    smtp_config = models.ForeignKey(SMTPConfiguration, on_delete=models.SET_NULL, 
                                   null=True, related_name='campaigns')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    scheduled_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    # Batch processing settings
    batch_size = models.IntegerField(default=20, help_text="Emails to send per batch")
    batch_delay = models.IntegerField(default=60, help_text="Delay between batches in seconds")
    
    # Statistics (cached for performance)
    total_recipients = models.IntegerField(default=0)
    total_sent = models.IntegerField(default=0)
    total_failed = models.IntegerField(default=0)
    
    class Meta:
        db_table = 'email_campaign'
        verbose_name = 'Email Campaign'
        verbose_name_plural = 'Email Campaigns'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.title} ({self.get_status_display()})"
    
    def update_statistics(self):
        """Update campaign statistics"""
        self.total_sent = self.logs.filter(status__in=['sent', 'opened', 'clicked']).count()
        self.total_failed = self.logs.filter(status='failed').count()
        self.save(update_fields=['total_sent', 'total_failed'])

# ==================== Campaign Recipients Model ====================
class CampaignRecipient(models.Model):
    """Stores recipients for a campaign before sending"""
    campaign = models.ForeignKey(EmailCampaign, on_delete=models.CASCADE, 
                                related_name='recipients')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    batch = models.ForeignKey('live_course.Batch', on_delete=models.SET_NULL, 
                             null=True, blank=True)
    added_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'campaign_recipient'
        unique_together = ['campaign', 'user']
        verbose_name = 'Campaign Recipient'
        verbose_name_plural = 'Campaign Recipients'
    
    def __str__(self):
        return f"{self.campaign.title} - {self.user.email}"

# ==================== Bulk Email Log Model ====================
class BlukEmailLog(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('sent', 'Sent'),
        ('failed', 'Failed'),
        ('opened', 'Opened'),
        ('clicked', 'Clicked'),
        ('bounced', 'Bounced'),
    )
    
    campaign = models.ForeignKey(EmailCampaign, on_delete=models.CASCADE, 
                                related_name='logs')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    # Tracking
    tracking_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    
    # Timestamps
    sent_at = models.DateTimeField(null=True, blank=True)
    opened_at = models.DateTimeField(null=True, blank=True)
    clicked_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    # Error handling
    error_message = models.TextField(null=True, blank=True)
    retry_count = models.IntegerField(default=0)
    
    # Batch information
    batch_number = models.IntegerField(default=0)
    
    class Meta:
        db_table = 'bulk_email_log'
        verbose_name = 'Email Log'
        verbose_name_plural = 'Email Logs'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['campaign', 'status']),
            models.Index(fields=['tracking_id']),
            models.Index(fields=['user']),
        ]
    
    def __str__(self):
        return f"{self.campaign.title} - {self.user.email} ({self.status})"
    
    def mark_as_sent(self):
        """Mark email as successfully sent"""
        self.status = 'sent'
        self.sent_at = timezone.now()
        self.save(update_fields=['status', 'sent_at'])
    
    def mark_as_failed(self, error_message):
        """Mark email as failed"""
        self.status = 'failed'
        self.error_message = error_message
        self.retry_count += 1
        self.save(update_fields=['status', 'error_message', 'retry_count'])
    
    def mark_as_opened(self):
        """Mark email as opened"""
        if self.status == 'sent':
            self.status = 'opened'
            self.opened_at = timezone.now()
            self.save(update_fields=['status', 'opened_at'])
    
    def mark_as_clicked(self):
        """Mark email as clicked"""
        if self.status in ['sent', 'opened']:
            self.status = 'clicked'
            self.clicked_at = timezone.now()
            self.save(update_fields=['status', 'clicked_at'])

# ==================== Email Template Model ====================
class BlukEmailTemplate(models.Model):
    """Reusable email templates"""
    name = models.CharField(max_length=200)
    subject = models.CharField(max_length=500)
    body = models.TextField()
    email_type = models.CharField(max_length=20, 
                                  choices=EmailCampaign.EMAIL_TYPES)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'email_template'
        verbose_name = 'Email Template'
        verbose_name_plural = 'Email Templates'
    
    def __str__(self):
        return self.name

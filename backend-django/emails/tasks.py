from celery import shared_task
from django.core.mail import send_mail
from django.template import Template, Context
from django.utils import timezone
from django.conf import settings
from django.db import transaction
from datetime import timedelta
import logging
import time
from typing import Dict, List, Any

from .models import (
    WorkFlow, WorkflowStep, AbandonedCartEmail, WorkflowQueue,
    EmailTemplate, EmailSendingTime, EmailLog
)
from courses.models import Course
from users.models import User
  
from celery import shared_task
from django.utils import timezone
from django.db import transaction
from django.contrib.auth import get_user_model

User = get_user_model()

logger = logging.getLogger(__name__)

# Configuration for batch processing
BATCH_SIZE = 100  # Process 100 emails at a time
EMAIL_RATE_LIMIT = 50  # Maximum emails per minute
EMAIL_DELAY_BETWEEN_BATCHES = 60  # Seconds to wait between batches
MAX_RETRIES = 3


@shared_task
def process_abandoned_email():
    """
    Main periodic task that processes all active workflows and creates queue entries
    Now processes in batches to handle large volumes
    """
    logger.info("Starting abandoned email processing...")
    
    try:
        processed_count = 0
        workflows = WorkFlow.objects.filter(active=True)
        logger.info(f"Found {workflows.count()} active workflows")
        
        for workflow in workflows:
            logger.info(f"Processing workflow: {workflow.name}")
            
            # Get total count first
            total_abandoned_emails = AbandonedCartEmail.objects.filter(
                sending_reason=workflow.sending_reason, 
                is_sent=False
            ).exclude(
                id__in=WorkflowQueue.objects.filter(
                    workflow=workflow
                ).values_list('email_record_id', flat=True)
            ).count()
            
            logger.info(f"Found {total_abandoned_emails} new abandoned cart emails for {workflow.name}")
            
            if total_abandoned_emails > 0:
                # Process in batches using separate tasks
                batch_count = (total_abandoned_emails + BATCH_SIZE - 1) // BATCH_SIZE
                logger.info(f"Will process {workflow.name} in {batch_count} batches of {BATCH_SIZE}")
                
                for batch_num in range(batch_count):
                    # Schedule batch processing with delays between batches
                    delay_seconds = batch_num * EMAIL_DELAY_BETWEEN_BATCHES
                    
                    process_workflow_batch.apply_async(
                        args=[workflow.id, batch_num, BATCH_SIZE],
                        countdown=delay_seconds
                    )
                    
                processed_count += total_abandoned_emails
            
        return f"Scheduled workflow processing for {processed_count} abandoned carts in batches"
        
    except Exception as e:
        logger.error(f"Error in process_abandoned_email: {str(e)}")
        return f"Error: {str(e)}"


@shared_task(bind=True, max_retries=MAX_RETRIES)
def process_workflow_batch(self, workflow_id: int, batch_num: int, batch_size: int):
    """
    Process a single batch of workflow items
    """
    try:
        workflow = WorkFlow.objects.get(id=workflow_id, active=True)
        
        # Get batch of abandoned emails
        offset = batch_num * batch_size
        abandoned_emails = AbandonedCartEmail.objects.filter(
            sending_reason=workflow.sending_reason, 
            is_sent=False
        ).exclude(
            id__in=WorkflowQueue.objects.filter(
                workflow=workflow
            ).values_list('email_record_id', flat=True)
        )[offset:offset + batch_size]
        
        batch_size_actual = abandoned_emails.count()
        logger.info(f"Processing batch {batch_num + 1} for {workflow.name}: {batch_size_actual} emails")
        
        if batch_size_actual == 0:
            logger.info(f"No emails to process in batch {batch_num + 1} for {workflow.name}")
            return f"Batch {batch_num + 1} completed - no emails to process"
        
        # Process each email in the batch
        successful_count = 0
        for email_record in abandoned_emails:
            try:
                # Create complete workflow queue for this email
                result = create_complete_workflow_queue_sync(workflow.id, email_record.id)
                if "Error" not in result:
                    successful_count += 1
                    
            except Exception as e:
                logger.error(f"Error creating workflow for email {email_record.id}: {str(e)}")
        
        logger.info(f"Batch {batch_num + 1} completed: {successful_count}/{batch_size_actual} workflows created")
        return f"Batch {batch_num + 1} completed: {successful_count}/{batch_size_actual} workflows created"
        
    except WorkFlow.DoesNotExist:
        logger.error(f"Workflow {workflow_id} not found")
        return f"Workflow {workflow_id} not found"
    except Exception as e:
        logger.error(f"Error in batch {batch_num + 1}: {str(e)}")
        
        # Retry logic
        if self.request.retries < MAX_RETRIES:
            logger.info(f"Retrying batch {batch_num + 1} (attempt {self.request.retries + 1})")
            raise self.retry(countdown=60 * (self.request.retries + 1))  # Exponential backoff
        
        return f"Batch {batch_num + 1} failed after {MAX_RETRIES} retries: {str(e)}"


@shared_task
def process_workflow_queue():
    """
    Process scheduled workflow queue items with rate limiting
    """
    logger.info("Processing workflow queue...")
    
    try:
        # Get ready items in batches to avoid memory issues
        ready_items_query = WorkflowQueue.objects.filter(
            status='pending',
            scheduled_at__lte=timezone.now()
        ).select_related('workflow', 'email_record', 'next_step').order_by('scheduled_at')
        
        total_ready = ready_items_query.count()
        logger.info(f"Found {total_ready} ready workflow queue items")
        
        if total_ready == 0:
            return "No items to process"
        
        processed_count = 0
        batch_start = 0
        
        while batch_start < total_ready:
            # Process in batches
            batch_items = ready_items_query[batch_start:batch_start + BATCH_SIZE]
            
            for queue_item in batch_items:
                try:
                    result = process_queue_item_sync(queue_item.id)
                    if result:
                        processed_count += 1
                        
                    # Rate limiting: small delay between emails
                    if queue_item.next_step.step_type == 'action':
                        time.sleep(60 / EMAIL_RATE_LIMIT)  # Respect rate limit
                        
                except Exception as e:
                    logger.error(f"Error processing queue item {queue_item.id}: {str(e)}")
            
            batch_start += BATCH_SIZE
            
            # Small delay between processing batches
            if batch_start < total_ready:
                time.sleep(2)
        
        return f"Processed {processed_count} workflow queue items"
        
    except Exception as e:
        logger.error(f"Error in process_workflow_queue: {str(e)}")
        return f"Error: {str(e)}"


def create_complete_workflow_queue_sync(workflow_id: int, email_record_id: int):
    """
    Synchronous version for batch processing
    """
    try:
        workflow = WorkFlow.objects.get(id=workflow_id, active=True)
        email_record = AbandonedCartEmail.objects.get(id=email_record_id)
        
        # Check if queue already exists for this combination
        existing_queue = WorkflowQueue.objects.filter(
            workflow=workflow,
            email_record=email_record
        ).exists()
        
        if existing_queue:
            logger.info(f"Queue already exists for workflow '{workflow.name}' and email: {email_record.email}")
            return f"Queue already exists for {email_record.email}"
        
        logger.info(f"Creating complete workflow queue for '{workflow.name}' and email: {email_record.email}")
        
        steps = WorkflowStep.objects.filter(workflow=workflow).order_by('step_order')
        
        if not steps.exists():
            logger.warning(f"No steps found for workflow {workflow.name}")
            return f"No steps found for workflow {workflow.name}"
        
        # Calculate scheduling times for all steps
        queue_items_data = []
        current_time = timezone.now()
        
        for step in steps:
            if step.step_type == 'trigger':
                scheduled_time = current_time
            elif step.step_type == 'delay':
                delay_duration = get_step_delay_duration(step)
                current_time += timedelta(seconds=delay_duration)
                scheduled_time = current_time
            elif step.step_type == 'action':
                scheduled_time = current_time
            else:
                scheduled_time = current_time
            
            queue_items_data.append({
                'workflow': workflow,
                'email_record': email_record,
                'next_step': step,
                'scheduled_at': scheduled_time,
                'status': 'pending',
                'attempts': 0
            })
        
        # Create all queue items in a single transaction
        with transaction.atomic():
            queue_items = []
            for item_data in queue_items_data:
                queue_item = WorkflowQueue(**item_data)
                queue_items.append(queue_item)
            
            WorkflowQueue.objects.bulk_create(queue_items)
            
        logger.info(f"Created {len(queue_items)} queue items for {email_record.email}")
        return f"Complete workflow queue created for {email_record.email} with {len(queue_items)} steps"
        
    except Exception as e:
        logger.error(f"Error creating complete workflow queue: {str(e)}")
        return f"Error: {str(e)}"


@shared_task(bind=True, max_retries=MAX_RETRIES)
def send_email_batch(self, email_batch_data: List[Dict]):
    """
    Send a batch of emails with rate limiting and error handling
    """
    try:
        sent_count = 0
        failed_count = 0
        
        logger.info(f"Processing email batch of {len(email_batch_data)} emails")
        
        for email_data in email_batch_data:
            try:
                success = send_workflow_email_sync(
                    email_data['email_record_id'],
                    email_data['template_id'],
                    email_data.get('step_id')
                )
                
                if success:
                    sent_count += 1
                else:
                    failed_count += 1
                
                # Rate limiting between individual emails
                time.sleep(60 / EMAIL_RATE_LIMIT)
                
            except Exception as e:
                logger.error(f"Error sending individual email: {str(e)}")
                failed_count += 1
        
        result = f"Email batch completed: {sent_count} sent, {failed_count} failed"
        logger.info(result)
        return result
        
    except Exception as e:
        logger.error(f"Error in email batch processing: {str(e)}")
        
        if self.request.retries < MAX_RETRIES:
            logger.info(f"Retrying email batch (attempt {self.request.retries + 1})")
            raise self.retry(countdown=300)  # Retry after 5 minutes
        
        return f"Email batch failed after {MAX_RETRIES} retries: {str(e)}"


@shared_task
def monitor_email_queue_health():
    """
    Monitor the health of the email queue and alert if there are issues
    """
    try:
        # Check for stuck processing items
        stuck_threshold = timezone.now() - timedelta(hours=1)
        stuck_items = WorkflowQueue.objects.filter(
            status='processing',
            updated_at__lt=stuck_threshold
        ).count()
        
        # Check for high failure rate
        recent_threshold = timezone.now() - timedelta(hours=24)
        failed_items = WorkflowQueue.objects.filter(
            status='failed',
            updated_at__gte=recent_threshold
        ).count()
        
        pending_items = WorkflowQueue.objects.filter(status='pending').count()
        
        health_report = {
            'stuck_items': stuck_items,
            'failed_items_24h': failed_items,
            'pending_items': pending_items,
            'status': 'healthy' if stuck_items < 10 and failed_items < 100 else 'issues_detected'
        }
        
        logger.info(f"Queue health report: {health_report}")
        
        # Reset stuck items
        if stuck_items > 0:
            WorkflowQueue.objects.filter(
                status='processing',
                updated_at__lt=stuck_threshold
            ).update(status='pending', attempts=0)
            logger.info(f"Reset {stuck_items} stuck items to pending")
        
        return health_report
        
    except Exception as e:
        logger.error(f"Error in queue health monitoring: {str(e)}")
        return {'status': 'error', 'message': str(e)}


# Keep your existing functions with minor optimizations
def get_step_delay_duration(step: WorkflowStep) -> int:
    """Get delay duration in seconds for a delay step"""
    if step.step_type != 'delay':
        return 0
    
    try:
        step_data = step.step_data
        delay_time_id = step_data.get('delay_time_id')
        
        if not delay_time_id:
            logger.error(f"No delay_time_id found in step data: {step_data}")
            return 0
            
        delay_config = EmailSendingTime.objects.get(id=delay_time_id)
        delay_duration = calculate_delay_duration(
            delay_config.delay_time, 
            delay_config.time_type
        )
        
        return max(delay_duration, 0)
        
    except EmailSendingTime.DoesNotExist:
        logger.error(f"EmailSendingTime with id {delay_time_id} not found")
        return 0
    except Exception as e:
        logger.error(f"Error getting delay duration: {str(e)}")
        return 0


def process_queue_item_sync(queue_item_id: int):
    """Process a specific queue item synchronously"""
    try:
        with transaction.atomic():
            queue_item = WorkflowQueue.objects.select_for_update().get(
                id=queue_item_id,
                status='pending'
            )
            
            queue_item.status = 'processing'
            queue_item.attempts += 1
            queue_item.save()
        
        logger.info(f"Processing queue item {queue_item.id} - Step #{queue_item.next_step.step_order} ({queue_item.next_step.step_type}) for {queue_item.email_record.email}")
        
        step_result = execute_workflow_step_optimized(queue_item)
        
        with transaction.atomic():
            queue_item = WorkflowQueue.objects.get(id=queue_item_id)
            queue_item.status = 'done'
            queue_item.save()
        
        check_and_cleanup_completed_workflow(queue_item)
        
        logger.info(f"Queue item {queue_item.id} completed successfully")
        return True
        
    except WorkflowQueue.DoesNotExist:
        logger.warning(f"Queue item {queue_item_id} not found or already processed")
        return False
    except Exception as e:
        logger.error(f"Error processing queue item {queue_item_id}: {str(e)}")
        
        try:
            with transaction.atomic():
                queue_item = WorkflowQueue.objects.get(id=queue_item_id)
                if queue_item.attempts < MAX_RETRIES:
                    queue_item.status = 'pending'
                    queue_item.scheduled_at = timezone.now() + timedelta(minutes=5)
                else:
                    queue_item.status = 'failed'
                queue_item.save()
        except:
            pass
        
        return False


def execute_workflow_step_optimized(queue_item: WorkflowQueue):
    """Execute a workflow step (optimized version)"""
    step = queue_item.next_step
    email_record = queue_item.email_record
    
    logger.info(f"Executing {step.step_type} step #{step.step_order} for {email_record.email}")
    
    if step.step_type == 'trigger':
        logger.info(f"Trigger step #{step.step_order} executed for {email_record.email}")
        
    elif step.step_type == 'delay':
        step_data = step.step_data
        delay_time_id = step_data.get('delay_time_id')
        if delay_time_id:
            try:
                delay_config = EmailSendingTime.objects.get(id=delay_time_id)
                logger.info(f"Delay step #{step.step_order} completed: {delay_config.delay_time} {delay_config.time_type} for {email_record.email}")
            except EmailSendingTime.DoesNotExist:
                logger.info(f"Delay step #{step.step_order} completed for {email_record.email}")
        
    elif step.step_type == 'action':
        handle_action_step_optimized(queue_item)
        
    return f"Step {step.step_type} #{step.step_order} executed for {email_record.email}"


def handle_action_step_optimized(queue_item: WorkflowQueue):
    """Handle action step - send email with rate limiting"""
    try:
        step = queue_item.next_step
        email_record = queue_item.email_record
        step_data = step.step_data
        
        template_id = step_data.get('email_template_id')
        
        if not template_id:
            logger.error(f"No template_id found in action step data: {step_data}")
            return False
        
        success = send_workflow_email_sync(email_record.id, template_id, step.id)
        
        if success:
            logger.info(f"Email sent successfully from step #{step.step_order} to {email_record.email}")
        else:
            logger.error(f"Failed to send email from step #{step.step_order} to {email_record.email}")
        
        return success
            
    except Exception as e:
        logger.error(f"Error handling action step: {str(e)}")
        return False


def check_and_cleanup_completed_workflow(completed_queue_item: WorkflowQueue):
    """Check if workflow is completed and cleanup if necessary"""
    try:
        workflow = completed_queue_item.workflow
        email_record = completed_queue_item.email_record
        
        remaining_steps = WorkflowQueue.objects.filter(
            workflow=workflow,
            email_record=email_record,
            status='pending'
        ).count()
        
        if remaining_steps == 0:
            logger.info(f"Workflow '{workflow.name}' completed for {email_record.email}")
            
            deleted_count, _ = WorkflowQueue.objects.filter(
                workflow=workflow,
                email_record=email_record
            ).delete()
            
            email_record.is_sent = True
            email_record.save()
            
            logger.info(f"Workflow cleanup completed for {email_record.email} - removed {deleted_count} queue items")
        else:
            logger.info(f"Workflow '{workflow.name}' continuing for {email_record.email} - {remaining_steps} steps remaining")
            
    except Exception as e:
        logger.error(f"Error during workflow completion check: {str(e)}")


def send_workflow_email_sync(email_record_id: int, template_id: int, step_id: int = None):
    """Send email synchronously with improved error handling"""
    try:
        email_record = AbandonedCartEmail.objects.get(id=email_record_id)
        template = EmailTemplate.objects.get(id=template_id, active=True)
        
        logger.info(f"Sending email to {email_record.email} using template: {template.name}")
        
        context_data = prepare_email_context(email_record)
        subject = render_template_string(template.subject, context_data)
        body = render_template_string(template.mail_body, context_data)
        
        success = send_mail(
            subject=subject,
            message='',
            html_message=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email_record.email],
            fail_silently=False
        )
        
        if success:
            logger.info(f"Email sent successfully to {email_record.email}")
            log_email_to_database(email_record_id, template_id, step_id, 'sent')
        else:
            logger.error(f"Failed to send email to {email_record.email}")
            log_email_to_database(email_record_id, template_id, step_id, 'failed')
        
        return success
            
    except (EmailTemplate.DoesNotExist, AbandonedCartEmail.DoesNotExist) as e:
        logger.error(f"Record not found for email sending: {str(e)}")
        return False
    except Exception as e:
        logger.error(f"Error sending email: {str(e)}")
        log_email_to_database(email_record_id, template_id, step_id, 'error', str(e))
        return False


def log_email_to_database(email_record_id: int, template_id: int, step_id: int = None, 
                         status: str = 'sent', error_message: str = None):
    """Log email activity to database"""
    try:
        email_record_main = AbandonedCartEmail.objects.get(id=email_record_id)
        email_record = email_record_main.email
        template = EmailTemplate.objects.get(id=template_id)
        
        EmailLog.objects.create(
            email_record=email_record,
            template=template,
            status=status,
            error_message=error_message
        )
        
        logger.info(f"Email log created - Record: {email_record_id}, Template: {template_id}, Status: {status}")
        
    except Exception as e:
        logger.error(f"Error logging email activity to database: {str(e)}")


def calculate_delay_duration(delay_time: str, time_type: str) -> int:
    """Calculate delay duration in seconds"""
    try:
        delay_amount = int(delay_time)
    except (ValueError, TypeError):
        logger.error(f"Invalid delay_time: {delay_time}")
        return 0
    
    time_multipliers = {
        'minute': 60,
        'hour': 3600,
        'day': 86400,
        'week': 604800,
        'month': 2592000
    }
    
    multiplier = time_multipliers.get(time_type, 0)
    if multiplier == 0:
        logger.error(f"Invalid time_type: {time_type}")
        return 0
        
    total_seconds = delay_amount * multiplier
    logger.info(f"Calculated delay: {delay_amount} {time_type} = {total_seconds} seconds")
    return total_seconds


def prepare_email_context(email_record: AbandonedCartEmail) -> Dict[str, Any]:
    """Prepare context data for email template rendering"""
    user = User.objects.get(email=email_record.email)
    email_courses_data=[]
    for course_id_data in email_record.course_items:
        course_id = course_id_data.get('course_id')
        course = Course.objects.get(id=course_id)
        email_courses_data.append(course)

    context = {
        'user': user,
        'email': email_record.email,
        'course_items': email_courses_data or [],
        'sending_reason': email_record.sending_reason,
        'created_at': email_record.created_at,
    }
    logger.info(f"context==>{context}")

    return context


def render_template_string(template_string: str, context_data: Dict[str, Any]) -> str:
    """Render a template string with context data"""
    try:
        template = Template(template_string)
        context = Context(context_data)
        return template.render(context)
    except Exception as e:
        logger.error(f"Error rendering template: {str(e)}")
        return template_string


# Cleanup tasks
@shared_task
def cleanup_completed_queue_items():
    """Clean up old completed queue items"""
    try:
        cutoff_date = timezone.now() - timedelta(days=7)
        deleted_count, _ = WorkflowQueue.objects.filter(
            status='done',
            updated_at__lt=cutoff_date
        ).delete()
        
        logger.info(f"Cleaned up {deleted_count} completed queue items")
        return f"Cleaned up {deleted_count} queue items"
        
    except Exception as e:
        logger.error(f"Error cleaning up queue items: {str(e)}")
        return f"Error: {str(e)}"


@shared_task
def cleanup_failed_queue_items():
    """Clean up old failed queue items"""
    try:
        cutoff_date = timezone.now() - timedelta(days=3)
        deleted_count, _ = WorkflowQueue.objects.filter(
            status='failed',
            updated_at__lt=cutoff_date
        ).delete()
        
        logger.info(f"Cleaned up {deleted_count} failed queue items")
        return f"Cleaned up {deleted_count} failed items"
        
    except Exception as e:
        logger.error(f"Error cleaning up failed items: {str(e)}")
        return f"Error: {str(e)}"
    
  
@shared_task(bind=True, max_retries=3)
def send_campaign_emails(self, campaign_id, batch_ids):
    """
    Main task to send campaign emails in batches
    
    Args:
        campaign_id: ID of the email campaign
        batch_ids: List of batch IDs to send emails to
    """
    from .models import EmailCampaign, CampaignRecipient, BlukEmailLog
    from .email_service import EmailService
    from live_course.models import Batch
    
    try:
        # Get campaign
        campaign = EmailCampaign.objects.get(id=campaign_id)
        
        # Update campaign status
        campaign.status = 'sending'
        campaign.sent_at = timezone.now()
        campaign.save()
        
        logger.info(f"Starting campaign: {campaign.title}")
        
        # Get all users from selected batches
        batches = Batch.objects.filter(id__in=batch_ids).prefetch_related('live_class_enrollments__user')
        
        all_users = []
        for batch in batches:
            batch_users = [enrollment.user for enrollment in batch.live_class_enrollments.all()]
            
            # Create campaign recipients
            for user in batch_users:
                CampaignRecipient.objects.get_or_create(
                    campaign=campaign,
                    user=user,
                    batch=batch
                )
                if user not in all_users:
                    all_users.append(user)
        
        # Update total recipients
        campaign.total_recipients = len(all_users)
        campaign.save()
        
        logger.info(f"Total recipients: {len(all_users)}")
        
        # Create email logs for all recipients
        email_logs = []
        for idx, user in enumerate(all_users):
            batch_number = idx // campaign.batch_size
            email_log = BlukEmailLog.objects.create(
                campaign=campaign,
                user=user,
                status='pending',
                batch_number=batch_number
            )
            email_logs.append(email_log)
        
        # Get SMTP connection
        smtp_connection = EmailService.get_smtp_connection(campaign.smtp_config)
        if not smtp_connection:
            raise Exception("Failed to create SMTP connection")
        
        # Open connection once for all batches
        print("print smtp connection==>",smtp_connection)
        smtp_connection.open()
        
        # Process emails in batches
        total_batches = (len(email_logs) + campaign.batch_size - 1) // campaign.batch_size
        
        for batch_num in range(total_batches):
            start_idx = batch_num * campaign.batch_size
            end_idx = min(start_idx + campaign.batch_size, len(email_logs))
            batch_logs = email_logs[start_idx:end_idx]
            
            logger.info(f"Processing batch {batch_num + 1}/{total_batches}")
            
            # Send emails in current batch
            for email_log in batch_logs:
                try:
                    # Personalize email body
                    personalized_body = EmailService.personalize_email(
                        campaign.body, 
                        email_log.user
                    )
                    
                    # Temporarily update campaign body for this email
                    original_body = campaign.body
                    campaign.body = personalized_body
                    
                    # Send email
                    success = EmailService.send_single_email(
                        email_log,
                        campaign,
                        smtp_connection
                    )
                    
                    # Restore original body
                    campaign.body = original_body
                    
                    if success:
                        logger.info(f"Sent to {email_log.user.email}")
                    else:
                        logger.error(f"Failed to send to {email_log.user.email}")
                        
                except Exception as e:
                    logger.error(f"Error sending to {email_log.user.email}: {str(e)}")
                    email_log.mark_as_failed(str(e))
            
            # Update campaign statistics
            campaign.update_statistics()
            
            # Delay before next batch (except for last batch)
            if batch_num < total_batches - 1:
                logger.info(f"Waiting {campaign.batch_delay} seconds before next batch...")
                time.sleep(campaign.batch_delay)
        
        # Close SMTP connection
        smtp_connection.close()
        
        # Mark campaign as completed
        campaign.status = 'completed'
        campaign.completed_at = timezone.now()
        campaign.save()
        
        logger.info(f"Campaign completed: {campaign.title}")
        logger.info(f"Sent: {campaign.total_sent}, Failed: {campaign.total_failed}")
        
        return {
            'status': 'success',
            'campaign_id': campaign_id,
            'total_sent': campaign.total_sent,
            'total_failed': campaign.total_failed
        }
        
    except EmailCampaign.DoesNotExist:
        logger.error(f"Campaign {campaign_id} not found")
        return {'status': 'error', 'message': 'Campaign not found'}
        
    except Exception as e:
        logger.error(f"Campaign error: {str(e)}")
        
        # Update campaign status to failed
        try:
            campaign = EmailCampaign.objects.get(id=campaign_id)
            campaign.status = 'failed'
            campaign.save()
        except:
            pass
        
        # Retry task
        raise self.retry(exc=e, countdown=300)  # Retry after 5 minutes

@shared_task
def retry_failed_emails(campaign_id, max_retries=3):
    """
    Retry failed emails from a campaign
    
    Args:
        campaign_id: ID of the email campaign
        max_retries: Maximum number of retry attempts
    """
    from .models import EmailCampaign, BlukEmailLog
    from .email_service import EmailService
    
    try:
        campaign = EmailCampaign.objects.get(id=campaign_id)
        
        # Get failed emails with retry count less than max
        failed_logs = BlukEmailLog.objects.filter(
            campaign=campaign,
            status='failed',
            retry_count__lt=max_retries
        )
        
        if not failed_logs.exists():
            logger.info(f"No failed emails to retry for campaign {campaign_id}")
            return
        
        logger.info(f"Retrying {failed_logs.count()} failed emails")
        
        # Get SMTP connection
        smtp_connection = EmailService.get_smtp_connection(campaign.smtp_config)
        if not smtp_connection:
            logger.error("Failed to create SMTP connection for retry")
            return
        
        smtp_connection.open()
        
        success_count = 0
        for email_log in failed_logs:
            # Reset status to pending
            email_log.status = 'pending'
            email_log.save()
            
            # Try to send
            if EmailService.send_single_email(email_log, campaign, smtp_connection):
                success_count += 1
        
        smtp_connection.close()
        
        # Update campaign statistics
        campaign.update_statistics()
        
        logger.info(f"Retry completed: {success_count}/{failed_logs.count()} successful")
        
    except Exception as e:
        logger.error(f"Retry failed emails error: {str(e)}")

@shared_task
def cleanup_old_email_logs(days=90):
    """
    Clean up old email logs
    
    Args:
        days: Number of days to keep logs
    """
    from .models import BlukEmailLog
    from datetime import timedelta
    
    try:
        cutoff_date = timezone.now() - timedelta(days=days)
        deleted_count = BlukEmailLog.objects.filter(
            created_at__lt=cutoff_date
        ).delete()[0]
        
        logger.info(f"Cleaned up {deleted_count} old email logs")
        
    except Exception as e:
        logger.error(f"Cleanup error: {str(e)}")

@shared_task
def update_campaign_statistics(campaign_id):
    """
    Update campaign statistics
    
    Args:
        campaign_id: ID of the email campaign
    """
    from .models import EmailCampaign
    
    try:
        campaign = EmailCampaign.objects.get(id=campaign_id)
        campaign.update_statistics()
        logger.info(f"Updated statistics for campaign {campaign_id}")
        
    except Exception as e:
        logger.error(f"Update statistics error: {str(e)}")

@shared_task
def send_scheduled_campaigns():
    """
    Check and send scheduled campaigns
    Run this task periodically (e.g., every 5 minutes)
    """
    from .models import EmailCampaign
    from django.db.models import Q
    
    try:
        now = timezone.now()
        
        # Get campaigns scheduled to send now
        scheduled_campaigns = EmailCampaign.objects.filter(
            status='scheduled',
            scheduled_at__lte=now
        )
        
        for campaign in scheduled_campaigns:
            # Get batch IDs from recipients
            batch_ids = list(campaign.recipients.values_list('batch_id', flat=True).distinct())
            
            if batch_ids:
                # Trigger send task
                send_campaign_emails.delay(campaign.id, batch_ids)
                logger.info(f"Triggered scheduled campaign: {campaign.title}")
        
    except Exception as e:
        logger.error(f"Send scheduled campaigns error: {str(e)}")
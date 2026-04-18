from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from .models import (
    Payment, 
    PaymentStatus, 
    StudentLiveClassLesson,
    RecordedClass,
    AssignmentSubmission
)
from .utils import handle_successful_payment
from .tasks import (
    send_class_link_email,
    send_recorded_class_email,
    send_assignment_feedback_email,
    send_assignment_submission_emails
)


# ============= EXISTING PAYMENT SIGNAL =============
@receiver(post_save, sender=Payment)
def trigger_payment_success(sender, instance, created, **kwargs):
    if created:
        return  # only run on update

    payment = instance
    order = payment.order

    if (
        payment.status == PaymentStatus.SUCCESS
        and payment.transaction_id
        and order.is_paid
    ):
        print(f"Payment success detected for {order.order_number}")
        handle_successful_payment(payment)


# ============= CLASS LINK EMAIL SIGNALS =============
@receiver(pre_save, sender=StudentLiveClassLesson)
def track_lesson_active_class_changes(sender, instance, **kwargs):

    if instance.pk:
        try:
            old_instance = StudentLiveClassLesson.objects.get(pk=instance.pk)
            instance._old_active_class = old_instance.active_class
        except StudentLiveClassLesson.DoesNotExist:
            instance._old_active_class = False
    else:
        instance._old_active_class = False

@receiver(post_save, sender=StudentLiveClassLesson)
def send_class_link_notification(sender, instance, created, **kwargs):
    if instance.active_class:
        old_active_class = getattr(instance, '_old_active_class', False)
        
        if not old_active_class and instance.active_class:
            print(f"Sending class link notification for: {instance.title}")
            send_class_link_email.delay(instance.id)


@receiver(pre_save, sender=RecordedClass)
def track_recorded_class_availability_changes(sender, instance, **kwargs):
    if instance.pk:
        try:
            old_instance = RecordedClass.objects.get(pk=instance.pk)
            instance._old_is_available = old_instance.is_available

        except RecordedClass.DoesNotExist:
            instance._old_is_available = False
    else:
        instance._old_is_available = False

@receiver(post_save, sender=RecordedClass)
def send_recorded_class_notification(sender, instance, created, **kwargs):
    if instance.is_available:
        old_is_available = getattr(instance, '_old_is_available', False)

        if not old_is_available and instance.is_available:
            print(f"Sending recorded class notification for: {instance.class_name}")
            send_recorded_class_email.delay(instance.id)
            
            

# ============= ASSIGNMENT FEEDBACK EMAIL SIGNALS =============
@receiver(pre_save, sender=AssignmentSubmission)
def track_assignment_submission_changes(sender, instance, **kwargs):
    
    if instance.pk:
        try:
            old_instance = AssignmentSubmission.objects.get(pk=instance.pk)
            instance._old_feedback = old_instance.feedback
            instance._old_marks_obtained = old_instance.marks_obtained
        except AssignmentSubmission.DoesNotExist:
            instance._old_feedback = None
            instance._old_marks_obtained = None
    else:
        instance._old_feedback = None
        instance._old_marks_obtained = None


@receiver(post_save, sender=AssignmentSubmission)
def send_assignment_feedback_notification(sender, instance, created, **kwargs):
 
    if not created:
        old_feedback = getattr(instance, '_old_feedback', None)
        old_marks = getattr(instance, '_old_marks_obtained', None)
        
        feedback_changed = old_feedback != instance.feedback and instance.feedback
        marks_changed = old_marks != instance.marks_obtained and instance.marks_obtained is not None
        
        if feedback_changed or marks_changed:
            print(f"Sending assignment feedback notification to: {instance.student.email}")
            send_assignment_feedback_email.delay(instance.id)
            
            
            
@receiver(post_save, sender=AssignmentSubmission)
def notify_assignment_submission(sender, instance, created, **kwargs):

    if created:
        print(f"Sending assignment submission notification for: {instance.assignment.name}")
        send_assignment_submission_emails.delay(instance.id)

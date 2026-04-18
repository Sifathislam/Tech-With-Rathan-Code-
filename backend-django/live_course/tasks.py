from celery import shared_task
from django.core.mail import send_mail, EmailMultiAlternatives
from django.conf import settings
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from .models import (
    StudentLiveClassLesson, 
    RecordedClass, 
    AssignmentSubmission,
    LiveClassEnrollment
)
from django.utils import timezone
import pytz
from datetime import datetime, time

def convert_time_to_local(time_obj, date_obj=None):

    if time_obj is None:
        return None
    
    # If it's already a datetime object
    if isinstance(time_obj, datetime):
        local_tz = pytz.timezone(settings.TIME_ZONE)
        return time_obj.astimezone(local_tz)
    
    # If it's a time object, we need to combine it with a date
    if isinstance(time_obj, time):
        # Use provided date or today's date
        if date_obj is None:
            date_obj = timezone.now().date()
        
        # Combine date and time, assume UTC
        dt = datetime.combine(date_obj, time_obj)
        dt_utc = pytz.UTC.localize(dt)
        
        # Convert to local timezone
        local_tz = pytz.timezone(settings.TIME_ZONE)
        return dt_utc.astimezone(local_tz)
    
    return time_obj

@shared_task
def send_class_link_email(lesson_id):
    """
    Send email to all enrolled students when class link is added
    """
    try:
        lesson = StudentLiveClassLesson.objects.select_related(
            'student_live_class__batch__live_class'
        ).get(id=lesson_id)
        
        batch = lesson.student_live_class.batch
        live_class = batch.live_class
        
        # Get all enrolled students in this batch
        enrollments = LiveClassEnrollment.objects.filter(
            batch=batch,
            status='completed'  # Only send to active enrollments
        ).select_related('user')
        
        student_emails = [enrollment.user.email for enrollment in enrollments if enrollment.user.email]
        
        if not student_emails:
            print(f"No enrolled students found for batch {batch.name}")
            return f"No enrolled students found for batch {batch.name}"
        
        # Prepare email content
        subject = f"🎓 Class Link Available: {lesson.title}"
        start_time = convert_time_to_local(lesson.class_start_time)
        end_time = lesson.class_end_time
        print(start_time)
        
        context = {
            'lesson_title': lesson.title,
            'class_name': live_class.title,
            'batch_name': batch.name,
            'class_link': lesson.class_link,
            'start_time': start_time.strftime('%B %d, %Y at %I:%M %p'),
            'end_time': end_time.strftime('%I:%M %p'),
        }
        
        # Plain text version
        text_message = f"""Hello,
                        Your class is ready!

                        Class: {lesson.title}
                        Course: {live_class.title}
                        Batch: {batch.name}

                        Start Time: {context['start_time']} IST. 
                        End Time: {context['end_time']} IST.

                        Join Class: {lesson.class_link}

                        Please join on time. We're excited to see you in class!

                        Best regards,
                        Your Learning Team
                        """
        
        # Try to use HTML template if available
        try:
            html_message = render_to_string('emails/class_link.html', context)
            
            # Send HTML email with fallback
            for email in student_emails:
                msg = EmailMultiAlternatives(
                    subject=subject,
                    body=text_message,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[email]
                )
                msg.attach_alternative(html_message, "text/html")
                msg.send(fail_silently=False)
            
            print(f"Class link email sent to {len(student_emails)} students")
                
        except Exception as template_error:
            print(f"HTML template not found, using plain text. Error: {template_error}")
            # Fallback to plain text if template fails
            send_mail(
                subject=subject,
                message=text_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=student_emails,
                fail_silently=False,
            )
            print(f"Class link email (plain text) sent to {len(student_emails)} students")
        
        return f"Class link email sent to {len(student_emails)} students"
        
    except StudentLiveClassLesson.DoesNotExist:
        error_msg = f"Lesson with id {lesson_id} not found"
        print(f"{error_msg}")
        return error_msg
    except Exception as e:
        error_msg = f"Error sending class link email: {str(e)}"
        print(f"{error_msg}")
        return error_msg


@shared_task
def send_recorded_class_email(recorded_class_id):
    """
    Send email to all enrolled students when recorded class URL is available
    """
    try:
        recorded_class = RecordedClass.objects.select_related(
            'student_live_class_lesson__student_live_class__batch__live_class'
        ).get(id=recorded_class_id)
        
        lesson = recorded_class.student_live_class_lesson
        batch = lesson.student_live_class.batch
        live_class = batch.live_class
        
        # Get all enrolled students
        enrollments = LiveClassEnrollment.objects.filter(
            batch=batch,
            status='completed'
        ).select_related('user')
        
        student_emails = [enrollment.user.email for enrollment in enrollments if enrollment.user.email]
        
        if not student_emails:
            print(f"No enrolled students found for batch {batch.name}")
            return f"No enrolled students found for batch {batch.name}"
        
        
        if batch.id == 1:
            print("worked for batch 1")
            subject = f"📹 Recorded Class Available: {recorded_class.class_name}"
            text_massage_heading = "The recorded class is now available!"
        else:
            print("worked for all batch")
            subject = f"📹 {recorded_class.class_name} is Unlocked"
            text_massage_heading = f"📹 {recorded_class.class_name} is Unlocked!"
            
             
        
        context = {
            'class_name': recorded_class.class_name,
            'course_name': live_class.title,
            'batch_name': batch.name,
            'duration': recorded_class.duration_minutes,
            'video_url': recorded_class.video_url,
            'text_massage_heading':text_massage_heading
        }
        
        text_message = f"""Hello,
                    {text_massage_heading}

                    Class: {recorded_class.class_name}
                    Course: {live_class.title}
                    Batch: {batch.name}
                    Duration: {recorded_class.duration_minutes} minutes

                    Watch Now: {recorded_class.video_url}

                    You can access this recording anytime from your dashboard.

                    Best regards,
                    Your Learning Team
                    """
        try:
            html_message = render_to_string('emails/recorded_class.html', context)
            
            for email in student_emails:
                msg = EmailMultiAlternatives(
                    subject=subject,
                    body=text_message,
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    to=[email]
                )
                msg.attach_alternative(html_message, "text/html")
                msg.send(fail_silently=False)
            
            print(f"Recorded class email sent to {len(student_emails)} students")
                
        except Exception as template_error:
            print(f"HTML template not found, using plain text. Error: {template_error}")
            send_mail(
                subject=subject,
                message=text_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=student_emails,
                fail_silently=False,
            )
            print(f"Recorded class email (plain text) sent to {len(student_emails)} students")
        
        return f"Recorded class email sent to {len(student_emails)} students"
        
    except RecordedClass.DoesNotExist:
        error_msg = f"RecordedClass with id {recorded_class_id} not found"
        print(f"{error_msg}")
        return error_msg
    except Exception as e:
        error_msg = f"Error sending recorded class email: {str(e)}"
        print(f"{error_msg}")
        return error_msg


@shared_task
def send_assignment_feedback_email(submission_id):
    """
    Send email to student when assignment feedback and marks are provided
    """
    try:
        submission = AssignmentSubmission.objects.select_related(
            'assignment__student_live_class_lesson__student_live_class__batch__live_class',
            'student'
        ).get(id=submission_id)
        
        assignment = submission.assignment
        student = submission.student
        lesson = assignment.student_live_class_lesson
        batch = lesson.student_live_class.batch
        live_class = batch.live_class
        
        if not student.email:
            error_msg = f"Student {student.username} has no email address"
            print(f"{error_msg}")
            return error_msg
        
        subject = f"📝 Assignment Graded: {assignment.name}"
        
        # Calculate percentage
        percentage = (float(submission.marks_obtained) / assignment.total_marks * 100) if assignment.total_marks > 0 else 0
        submitted_at = convert_time_to_local(submission.submitted_at)
        
        context = {
            'student_name': f"{student.first_name + ' ' + student.last_name if student.first_name and student.last_login else ''}",
            'assignment_name': assignment.name,
            'course_name': live_class.title,
            'batch_name': batch.name,
            'marks_obtained': submission.marks_obtained,
            'total_marks': f"{assignment.total_marks:.0f}",
            'percentage': f"{percentage:.0f}",
            'is_late': submission.is_late,
            'feedback': submission.feedback,
            'submitted_at': submitted_at.strftime('%B %d, %Y at %I:%M %p'),
        }
        
        text_message = f"""Hello {context['student_name']},
                        Your assignment has been graded!

                        Assignment: {assignment.name}
                        Course: {live_class.title}
                        Batch: {batch.name}

                        Marks Obtained: {submission.marks_obtained} / {assignment.total_marks}
                        Percentage: {percentage:.2f}%
                        Submitted: {context['submitted_at']} IST.
                        {"(Late Submission)" if submission.is_late else ""}

                        Instructor Feedback:
                        {strip_tags(submission.feedback) if submission.feedback else "No feedback provided"}

                        Keep up the good work!

                        Best regards,
                        Your Learning Team
                        """
        try:
            html_message = render_to_string('emails/assignment_feedback.html', context)
            
            msg = EmailMultiAlternatives(
                subject=subject,
                body=text_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[student.email]
            )
            msg.attach_alternative(html_message, "text/html")
            msg.send(fail_silently=False)
            
            print(f"Assignment feedback email sent to {student.email}")
            
        except Exception as template_error:
            print(f"HTML template not found, using plain text. Error: {template_error}")
            send_mail(
                subject=subject,
                message=text_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[student.email],
                fail_silently=False,
            )
            print(f"Assignment feedback email (plain text) sent to {student.email}")
        
        return f"Assignment feedback email sent to {student.email}"
        
    except AssignmentSubmission.DoesNotExist:
        error_msg = f"AssignmentSubmission with id {submission_id} not found"
        print(f"{error_msg}")
        return error_msg
    except Exception as e:
        error_msg = f"Error sending assignment feedback email: {str(e)}"
        print(f"{error_msg}")
        return error_msg
        
    
@shared_task
def send_assignment_submission_emails(submission_id):

    try:
        submission = AssignmentSubmission.objects.select_related(
            'assignment__student_live_class_lesson__student_live_class__batch__live_class',
            'student'
        ).get(id=submission_id)
        
        assignment = submission.assignment
        student = submission.student
        batch = assignment.student_live_class_lesson.student_live_class.batch
        submitted_at = convert_time_to_local(submission.submitted_at)
        due_date=convert_time_to_local(assignment.due_date)
        # Prepare context data
        context = {
            'student_name': f"{student.first_name+' '+ student.last_name}",
            'student_email': student.email,
            'assignment_name': assignment.name,
            'course_name': batch.live_class.title,
            'batch_name': batch.name,
            'lesson_title': assignment.student_live_class_lesson.title,
            'submitted_at': submitted_at.strftime('%B %d, %Y at %I:%M %p'),
            'due_date': due_date.strftime('%B %d, %Y at %I:%M %p'),
            'is_late': submission.is_late,
            'is_mandatory': assignment.is_mandatory,
            'total_marks': f"{assignment.total_marks:.0f}",
            'has_file': bool(submission.submission_file),
            'has_text': bool(submission.submission_text),
        }
        
        # Send confirmation email to student
        student_subject = f'Assignment Submitted: {assignment.name}'
        student_html_message = render_to_string(
            'emails/assignment_submission_student.html',
            context
        )
        
        send_mail(
            subject=student_subject,
            message='',  # Plain text version (optional)
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[student.email],
            html_message=student_html_message,
            fail_silently=False,
        )
        
        # Send notification email to admin
        admin_emails = [settings.ADMIN_EMAIL]  # or User.objects.filter(is_staff=True).values_list('email', flat=True)
        
        admin_subject = f'New Assignment Submission: {assignment.name} - {student.first_name +" "+ student.last_name or student.username}'
        admin_html_message = render_to_string(
            'emails/assignment_submission_admin.html',
            context
        )
        
        send_mail(
            subject=admin_subject,
            message='',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=admin_emails,
            html_message=admin_html_message,
            fail_silently=False,
        )
        
        print(f"Assignment submission emails sent for: {assignment.name} by {student.username}")
        return True
        
    except AssignmentSubmission.DoesNotExist:
        print(f"Assignment submission with id {submission_id} not found")
        return False
    except Exception as e:
        print(f"Error sending assignment submission emails: {str(e)}")
        return False

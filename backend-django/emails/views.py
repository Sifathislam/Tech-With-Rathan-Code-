# Packages import we need 
from django.shortcuts import render
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json
from django.views.decorators.http import require_http_methods
from django.db import DatabaseError
from django.db.models import Count, Q
from datetime import datetime, timedelta
#Import models 
from .models import EmailSendingTime,WorkFlow,EmailTemplate,AbandonedCartEmail,WorkflowStep,REASON_CHOICES,EmailLog,WorkflowQueue
from courses.models import CountryWiseCoursePrice
from orders.models import SubscriptionPlan,UserSubscription
from courses.models import Course
from django.core.paginator import Paginator
from django.contrib.auth import get_user_model
from .models import SMTPConfiguration, EmailCampaign, BlukEmailLog
from .serializers import SMTPConfigurationSerializer, EmailCampaignSerializer,BlukEmailLogSerializer
from .email_service import EmailService
from rest_framework import viewsets
from rest_framework.decorators import action, api_view
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import render, get_object_or_404
from django.http import HttpResponse, HttpResponseRedirect
from django.utils import timezone
from users.serializers import UserSerializer
from rest_framework.response import Response

User = get_user_model()

# Create your views here.

# ---------- Helper Function ----------
def json_response(status, message, data=None, code=200):
    """Utility function to standardize JSON responses."""
    return JsonResponse(
        {"status": status, "message": message, "data": data},
        status=code,
        safe=False
    )
@csrf_exempt
@require_http_methods(["POST"])
def create_abandoned_cart_email(request):
    try:
        data = json.loads(request.body.decode('utf-8'))

        email = data.get('email')
        sending_reason = data.get('sending_reason')  # can be 'add-to-cart' or 'checkout'
        course_items = data.get('course_items', None)  # list of {course_id: int}

        if UserSubscription.objects.filter(user__email=email, is_active=True).exists():
            return json_response("error", "Already Subscribed user", code=400)
        # Validate required fields
        if not email or sending_reason is None:
            return json_response("error", "Missing required fields.", code=400)

        # Validate sending_reason choice
        valid_reasons = [choice[0] for choice in REASON_CHOICES]
        if sending_reason not in valid_reasons:
            return json_response("error", "Invalid sending reason.", code=400)

        # Validate course_items
        if course_items is not None and not isinstance(course_items, list):
            return json_response("error", "course_items must be a list.", code=400)
        
        #  subscription → create once only
        if sending_reason == 'subscription':
            abandoned_email, created = AbandonedCartEmail.objects.get_or_create(
                email=email,
                sending_reason='subscription',
            )
            return json_response(
                "success",
                "Subscription abandoned cart email created successfully.",
                data={
                    "id": abandoned_email.id,
                    "email": abandoned_email.email,
                    "sending_reason": abandoned_email.sending_reason,
                    "course_items": abandoned_email.course_items,
                    "created_at": abandoned_email.created_at.isoformat()
                },
                code=201
            )

        # Look for existing record with 'add-to-cart' or 'checkout'
        abandoned_email = AbandonedCartEmail.objects.filter(
            email=email, sending_reason__in=['add_to_cart', 'checkout']
        ).first()

        if abandoned_email:
            # Update sending_reason if it was 'add-to-cart' and new reason is 'checkout'
            if abandoned_email.sending_reason == 'add_to_cart' and sending_reason == 'checkout':
                abandoned_email.sending_reason = 'checkout'

            # Merge new courses without duplicates
            existing_courses = abandoned_email.course_items or []
            existing_ids = {c.get("course_id") for c in existing_courses}

            new_courses = [
                c for c in (course_items or [])
                if c.get("course_id") not in existing_ids
            ]

            if new_courses:
                abandoned_email.course_items.extend(new_courses)

            abandoned_email.save()

            return json_response(
                "success",
                "Abandoned cart email updated successfully.",
                data={
                    "id": abandoned_email.id,
                    "email": abandoned_email.email,
                    "sending_reason": abandoned_email.sending_reason,
                    "course_items": abandoned_email.course_items,
                    "created_at": abandoned_email.created_at.isoformat()
                },
                code=200
            )

        # If no record found, create new 'add-to-cart'
        abandoned_email = AbandonedCartEmail.objects.create(
            email=email,
            sending_reason='add_to_cart',
            course_items=course_items,
        )

        return json_response(
            "success",
            "Abandoned cart email created successfully.",
            data={
                "id": abandoned_email.id,
                "email": abandoned_email.email,
                "sending_reason": abandoned_email.sending_reason,
                "course_items": abandoned_email.course_items,
                "created_at": abandoned_email.created_at.isoformat()
            },
            code=201
        )

    except json.JSONDecodeError:
        return json_response("error", "Invalid JSON format.", code=400)
    except Exception as e:
        return json_response("error", str(e), code=500)
    
@require_http_methods(["GET"])
def get_abandoned_cart_emails(request):
    page_number = request.GET.get("page", 1)
    page_size = request.GET.get("page_size", 15)
    search_term = request.GET.get("search", "").strip().lower()
    filter_reason = request.GET.get("filter_reason", "").strip().lower()

    try:
        counts = {
            "workflows_count": WorkFlow.objects.filter(active=True).count(),
            "email_template_count": EmailTemplate.objects.filter(active=True).count(),
            "sending_times_count": EmailSendingTime.objects.count(),
            "total_sent_emails_count":EmailLog.objects.filter(status='sent').count(),
        }
    except DatabaseError as e:
        counts = {
            "workflows_count": 0,
            "email_template_count": 0,
            "sending_times_count": 0,
            "total_sent_emails_count": 0
        }
    # Access them like:
    workflows_count = counts["workflows_count"]
    email_template_count = counts["email_template_count"]
    sending_times_count = counts["sending_times_count"]
    total_sent_emails_count = counts["total_sent_emails_count"]
    abandoned_emails_qs = AbandonedCartEmail.objects.all()


    # Filter by email search term (case-insensitive contains)
    if search_term:
        abandoned_emails_qs = abandoned_emails_qs.filter(email__icontains=search_term)

    # Filter by sending_reason if provided
    if filter_reason:
        abandoned_emails_qs = abandoned_emails_qs.filter(sending_reason__iexact=filter_reason)

    abandoned_emails_qs = abandoned_emails_qs.order_by('-created_at')

    paginator = Paginator(abandoned_emails_qs, page_size)
    page_obj = paginator.get_page(page_number)  # handles invalid pages gracefully

    results = []
    for item in page_obj.object_list:
        record = {
            "id": item.id,
            "email": item.email,
            "sending_reason": item.sending_reason,
            "created_at": item.created_at,
        }

        if item.sending_reason in ['add_to_cart', 'checkout']:
            course_ids = []
            if item.course_items:
                for c in item.course_items:
                    if isinstance(c, dict) and 'course_id' in c:
                        course_ids.append(c['course_id'])
                    elif isinstance(c, int):
                        course_ids.append(c)

            courses = Course.objects.filter(id__in=course_ids, is_active=True)
            course_list = []

            for c in courses:
                # Try to find country-wise course price 
                country_price = CountryWiseCoursePrice.objects.filter(
                    course=c,
                    country_code="IN"   
                ).first()

                if country_price:
                    price = str(country_price.amount)
                    currency = country_price.currency
                else:
                    price = str(c.regular_price)
                    currency = c.currency_code

                course_list.append({
                    "course_id": c.id,
                    "title": c.title,
                    "course_image": c.course_image.url if c.course_image else None,
                    "regular_price": price,
                    "currency": currency,
                })

            record["courses"] = course_list

        elif item.sending_reason == 'subscription':
            subscription = SubscriptionPlan.objects.first()
            if subscription:
                record["subscriptions"] = [{
                    "name": subscription.name,
                    "plan_type": subscription.plan_type,
                    # "price": str(subscription.price),
                }]
            else:
                record["subscriptions"] = []

        else:
            record["data"] = item.course_items

        results.append(record)

    return JsonResponse({
        "status": "success",
        "message": "Retrieved abandoned cart emails successfully.",
        "data": {
            "workflows_count":workflows_count,
            "sending_times_count":sending_times_count,
            "email_template_count":email_template_count,
            "total_sent_emails_count":total_sent_emails_count,
            "results": results,
            "pagination": {
                "current_page": page_obj.number,
                "total_pages": paginator.num_pages,
                "total_items": paginator.count,
                "page_size": paginator.per_page,
                "has_next": page_obj.has_next(),
                "has_previous": page_obj.has_previous(),
            }
        }
    })

@csrf_exempt
@require_http_methods(["DELETE"])
def delete_abandoned_cart_email(request):
    try:
        data = json.loads(request.body.decode('utf-8'))

        email = data.get('email')
        sending_reason = data.get('sending_reason')
        course_id = data.get('course_id')  # optional

        if not email or sending_reason is None:
            return json_response("error", "Missing required fields.", code=400)

        abandoned_email = AbandonedCartEmail.objects.filter(
            email=email,
            sending_reason=sending_reason
        ).first()

        if not abandoned_email:
            return json_response("error", "No abandoned cart found.", code=404)

        if course_id:
            # Remove specific course
            abandoned_email.course_items = [
                c for c in abandoned_email.course_items or []
                if c.get("course_id") != course_id
            ]
            # If no items left, delete the record
            if not abandoned_email.course_items:
                abandoned_email.delete()
                return json_response("success", "Abandoned cart deleted completely.", code=200)
            abandoned_email.save()
            return json_response("success", f"Course {course_id} removed from abandoned cart.", code=200)
        else:
            # If no course_id provided, delete entire record
            abandoned_email.delete()
            return json_response("success", "Abandoned cart deleted completely.", code=200)

    except json.JSONDecodeError:
        return json_response("error", "Invalid JSON format.", code=400)
    except Exception as e:
        return json_response("error", str(e), code=500)



@require_http_methods(["POST"])
def add_delay_time(request):
    try:
        data = json.loads(request.body.decode('utf-8'))

        name = data.get('name')
        duration = data.get('duration')  # delay_time
        time_type = data.get('type')  # minute/hour/day/week/month

        # Validate required fields
        if not name or not duration or not time_type:
            return json_response(
                "error",
                "Missing required fields: name, duration, or type.",
                code=400
            )

        # Validate time_type against model choices
        valid_types = [choice[0] for choice in EmailSendingTime.TIME_CHOICES]
        if time_type not in valid_types:
            return json_response(
                "error",
                f"Invalid time type. Must be one of {valid_types}.",
                code=400
            )

        # Create the delay time object
        delay_time_obj = EmailSendingTime.objects.create(
            name=name,
            delay_time=str(duration),
            time_type=time_type
        )

        return json_response(
            "success",
            "Delay time created successfully.",
            data={
                "id": delay_time_obj.id,
                "name": delay_time_obj.name,
                "time_type": delay_time_obj.time_type,
                "delay_time": delay_time_obj.delay_time,
            },
            code=201
        )

    except json.JSONDecodeError:
        return json_response("error", "Invalid JSON.", code=400)

    except Exception as e:
        return json_response("error", str(e), code=500)

@require_http_methods(["GET"])
def get_all_delay_times(request):
    try:
        delay_times = EmailSendingTime.objects.all().order_by('-created_at')
        data = [
            {
                "id": dt.id,
                "name": dt.name,
                "delay_time": dt.delay_time,
                "time_type": dt.time_type,
                "created_at": dt.created_at.strftime("%Y-%m-%d %H:%M:%S")
            }
            for dt in delay_times
        ]
        
        return json_response("success", "Delay times retrieved successfully.", data=data, code=200)

    except Exception as e:
        return json_response("error", str(e), code=500)


@require_http_methods(["PUT", "PATCH"])
def edit_delay_time(request, pk):
    if request.method != "PUT":
        return json_response("error", "PUT method required.", code=405)

    try:
        delay_time_obj = EmailSendingTime.objects.get(pk=pk)
        data = json.loads(request.body.decode('utf-8'))

        delay_time_obj.name = data.get('name', delay_time_obj.name)
        delay_time_obj.delay_time = str(data.get('duration', delay_time_obj.delay_time))
        time_type = data.get('type', delay_time_obj.time_type)

        valid_types = [choice[0] for choice in EmailSendingTime.TIME_CHOICES]
        if time_type not in valid_types:
            return json_response(
                "error",
                f"Invalid time type. Must be one of {valid_types}.",
                code=400
            )

        delay_time_obj.time_type = time_type
        delay_time_obj.save()

        return json_response("success", "Delay time updated successfully.", code=200)

    except EmailSendingTime.DoesNotExist:
        return json_response("error", "Delay time not found.", code=404)
    except Exception as e:
        return json_response("error", str(e), code=500)


@require_http_methods(["DELETE"])
def delete_delay_time(request, pk):
    if request.method != "DELETE":
        return json_response("error", "DELETE method required.", code=405)

    try:
        delay_time_obj = EmailSendingTime.objects.get(pk=pk)
        delay_time_obj.delete()
        return json_response("success", "Delay time deleted successfully.", code=200)

    except EmailSendingTime.DoesNotExist:
        return json_response("error", "Delay time not found.", code=404)
    except Exception as e:
        return json_response("error", str(e), code=500)

# Get the choices 
@require_http_methods(["GET"])
def get_time_choices(request):
    try:
        choices = [
            {"value": choice[0], "label": choice[1]}
            for choice in EmailSendingTime.TIME_CHOICES
        ]
        return json_response("success", "Time choices fetched.", data=choices, code=200)
    except Exception as e:
        return json_response("error", str(e), code=500)


# Create Email Template
@require_http_methods(["POST"])
def create_email_template(request):
    try:
        data = json.loads(request.body.decode("utf-8"))
        name = data.get("name")
        subject = data.get("subject")
        mail_body = data.get("mail_body")
        active = data.get("active", False)

        if not name or not subject or not mail_body:
            return json_response(
                "error",
                "Missing required fields: name, subject, mail_body.",
                code=400
            )

        template = EmailTemplate.objects.create(
            name=name.strip(),
            subject=subject.strip(),
            mail_body=mail_body,
            active=bool(active)
        )

        return json_response(
            "success",
            "Email template created successfully.",
            {
                "id": template.id,
                "name": template.name,
                "subject": template.subject,
                "mail_body": template.mail_body,
                "created_at": template.created_at.isoformat(),
                "active": template.active
            },
            code=201
        )

    except json.JSONDecodeError:
        return json_response("error", "Invalid JSON format.", code=400)
    except Exception as e:
        return json_response("error", str(e), code=500)


# Get All Email Templates 
@require_http_methods(["GET"])
def list_email_templates(request):
    try:
        templates = EmailTemplate.objects.all()
        data = [
            {
                "id": t.id,
                "name": t.name,
                "subject": t.subject,
                "mail_body": t.mail_body,
                "created_at": t.created_at.isoformat(),
                "active": t.active
            }
            for t in templates
        ]
        return json_response("success", "Templates fetched successfully.", data)
    except Exception as e:
        return json_response("error", str(e), code=500)

#  Get Single Email Template 
@require_http_methods(["GET"])
def get_email_template(request, template_id):
    try:
        template = EmailTemplate.objects.filter(id=template_id).first()
        if not template:
            return json_response("error", "Template not found.", code=404)

        return json_response(
            "success",
            "Template fetched successfully.",
            {
                "id": template.id,
                "name": template.name,
                "subject": template.subject,
                "mail_body": template.mail_body,
                "created_at": template.created_at.isoformat(),
                "active": template.active
            }
        )
    except Exception as e:
        return json_response("error", str(e), code=500)

# Update Email Template 
@csrf_exempt
@require_http_methods(["PUT", "PATCH"])
def update_email_template(request, template_id):
    try:
        template = EmailTemplate.objects.filter(id=template_id).first()
        if not template:
            return json_response("error", "Template not found.", code=404)

        data = json.loads(request.body.decode("utf-8"))
        template.name = data.get("name", template.name)
        template.subject = data.get("subject", template.subject)
        template.mail_body = data.get("mail_body", template.mail_body)
        template.active = data.get("active", template.active)
        template.save()

        return json_response(
            "success",
            "Template updated successfully.",
            {
                "id": template.id,
                "name": template.name,
                "subject": template.subject,
                "mail_body": template.mail_body,
                "created_at": template.created_at.isoformat(),
                "active": template.active
            }
        )
    except json.JSONDecodeError:
        return json_response("error", "Invalid JSON format.", code=400)
    except Exception as e:
        return json_response("error", str(e), code=500)

# Delete Email Template 
@csrf_exempt
@require_http_methods(["DELETE"])
def delete_email_template(request, template_id):
    try:
        template = EmailTemplate.objects.filter(id=template_id).first()
        if not template:
            return json_response("error", "Template not found.", code=404)

        template.delete()
        return json_response("success", "Template deleted successfully.")
    except Exception as e:
        return json_response("error", str(e), code=500)
    



@require_http_methods(["GET"])
def get_all_workflow(request):
    workflows = WorkFlow.objects.filter(active=True).order_by('-created_at')
    
    workflow_list = []
    for wf in workflows:
        workflow_dict = {
            "id": wf.id,
            "name": wf.name,
            "sending_reason": wf.sending_reason,
            "created_at": wf.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "active": wf.active,
            "is_visual": wf.is_visual,
            "workflow_data": wf.workflow_data,
        }
        
        # Include visual workflow steps
        if wf.is_visual:
            steps = []
            for step in wf.steps.all():
                steps.append({
                    "id": step.id,
                    "step_type": step.step_type,
                    "step_order": step.step_order,
                    "step_data": step.step_data,
                })
            workflow_dict["steps"] = steps
        
        workflow_list.append(workflow_dict)
    
    return JsonResponse({"status": "success", "message": "Workflows fetched successfully", "data": workflow_list})


@csrf_exempt
@require_http_methods(["POST"])
def create_visual_workflow(request):
    try:
        data = json.loads(request.body)
        
        # Create the main workflow
        workflow = WorkFlow.objects.create(
            name=data.get('name', ''),
            sending_reason=data.get('sending_reason', ''),
            is_visual=True,
            active=data.get('active', True),
            workflow_data=data.get('workflow_data', {})
        )
        
        # Create workflow steps
        steps_data = data.get('steps', [])
        for i, step_data in enumerate(steps_data):
            WorkflowStep.objects.create(
                workflow=workflow,
                step_type=step_data.get('step_type'),
                step_order=i,
                step_data=step_data.get('step_data', {})
            )
        
        return JsonResponse({
            "status": "success", 
            "message": "Visual workflow created successfully",
            "data": {"id": workflow.id}
        })
        
    except Exception as e:
        return JsonResponse({
            "status": "error", 
            "message": f"Error creating workflow: {str(e)}"
        }, status=400)


@csrf_exempt  
@require_http_methods(["PUT"])
def update_visual_workflow(request, workflow_id):
    try:
        workflow = WorkFlow.objects.get(id=workflow_id, is_visual=True)
        data = json.loads(request.body)
        
        # Update main workflow
        workflow.name = data.get('name', workflow.name)
        workflow.sending_reason = data.get('sending_reason', workflow.sending_reason)
        workflow.active = data.get('active', workflow.active)
        workflow.workflow_data = data.get('workflow_data', workflow.workflow_data)
        workflow.save()
        
        # Delete existing steps and recreate
        workflow.steps.all().delete()
        
        steps_data = data.get('steps', [])
        for i, step_data in enumerate(steps_data):
            WorkflowStep.objects.create(
                workflow=workflow,
                step_type=step_data.get('step_type'),
                step_order=i,
                step_data=step_data.get('step_data', {})
            )
        
        return JsonResponse({
            "status": "success",
            "message": "Visual workflow updated successfully"
        })
        
    except WorkFlow.DoesNotExist:
        return JsonResponse({
            "status": "error",
            "message": "Workflow not found"
        }, status=404)
    except Exception as e:
        return JsonResponse({
            "status": "error",
            "message": f"Error updating workflow: {str(e)}"
        }, status=400)


@require_http_methods(["GET"])
def get_workflow_dependencies(request):
    """Get all dependencies needed for workflow creation"""
    try:
        # Get email sending times
        sending_times = EmailSendingTime.objects.all()
        sending_times_data = []
        for st in sending_times:
            sending_times_data.append({
                "id": st.id,
                "name": st.name,
                "delay_time": st.delay_time,
                "time_type": st.time_type,
                "display_name": f"{st.delay_time} {st.time_type}{'s' if int(st.delay_time) > 1 else ''}"
            })
        
        # Get active email templates
        templates = EmailTemplate.objects.filter(active=True)
        templates_data = []
        for template in templates:
            templates_data.append({
                "id": template.id,
                "name": template.name,
                "subject": template.subject,
                "created_at": template.created_at.strftime("%Y-%m-%d %H:%M:%S"),
                "active": template.active
            })
        
        return JsonResponse({
            "status": "success",
            "data": {
                "email_sending_times": sending_times_data,
                "email_templates": templates_data,
                "sending_reasons": [
                    {"value": "subscription", "label": "Subscription"},
                    {"value": "add_to_cart", "label": "Add to Cart"}, 
                    {"value": "checkout", "label": "Checkout"}
                ]
            }
        })
    except Exception as e:
        return JsonResponse({
            "status": "error",
            "message": f"Error fetching dependencies: {str(e)}"
        }, status=400)
@require_http_methods(["DELETE"])
def delete_workflow(request, workflow_id):
    try:
        workflow = WorkFlow.objects.get(id=workflow_id)
        workflow.delete()
        return JsonResponse({
            "status": "success",
            "message": "Workflow deleted successfully"
        })
    except WorkFlow.DoesNotExist:
        return JsonResponse({
            "status": "error",
            "message": "Workflow not found"
        }, status=404)
    except Exception as e:
        return JsonResponse({
            "status": "error",
            "message": f"Error deleting workflow: {str(e)}"
        }, status=400)
    

@require_http_methods(["GET"])
def get_workflow_statistics(request):
    try:
        # Get period parameter (default to 7 days)
        period = int(request.GET.get("period", 6))
        
        # Get counts for different email statuses
        processing_count = WorkflowQueue.objects.filter(
            status__in=['pending', 'processing']
        ).count()
        
        sent_count = EmailLog.objects.filter(status='sent').count()
        
        failed_count = EmailLog.objects.filter(
            status__in=['failed', 'error', 'bounced']
        ).count()
        
        # Get other statuses (opened, clicked)
        other_count = EmailLog.objects.filter(
            status__in=['opened', 'clicked']
        ).count()
        
        total_count = processing_count + sent_count + failed_count + other_count
        
        # Get daily statistics for the specified period
        period_days_ago = datetime.now() - timedelta(days=period)
        daily_stats = []
        
        for i in range(period + 1):
            date = period_days_ago + timedelta(days=i)
            date_start = date.replace(hour=0, minute=0, second=0, microsecond=0)
            date_end = date_start + timedelta(days=1)
            
            daily_sent = EmailLog.objects.filter(
                status='sent',
                sent_at__gte=date_start,
                sent_at__lt=date_end
            ).count()
            
            daily_failed = EmailLog.objects.filter(
                status__in=['failed', 'error', 'bounced'],
                sent_at__gte=date_start,
                sent_at__lt=date_end
            ).count()
            
            daily_processing = WorkflowQueue.objects.filter(
                status__in=['pending', 'processing'],
                created_at__gte=date_start,
                created_at__lt=date_end
            ).count()
            
            daily_stats.append({
                'date': date.strftime('%Y-%m-%d'),
                'sent': daily_sent,
                'failed': daily_failed,
                'processing': daily_processing
            })
        
        # Get statistics by sending reason
        reason_stats = AbandonedCartEmail.objects.values('sending_reason').annotate(
            count=Count('id')
        ).order_by('-count')
        
        # Calculate success/failure rates
        total_attempts = sent_count + failed_count
        success_rate = (sent_count / total_attempts * 100) if total_attempts > 0 else 0
        failure_rate = (failed_count / total_attempts * 100) if total_attempts > 0 else 0
        
        response_data = {
            'processing_count': processing_count,
            'sent_count': sent_count,
            'failed_count': failed_count,
            'other_count': other_count,
            'total_count': total_count,
            'success_rate': round(success_rate, 1),
            'failure_rate': round(failure_rate, 1),
            'daily_stats': daily_stats,
            'reason_stats': list(reason_stats),
            'period': period
        }
        
        return JsonResponse({
            "status": "success",
            "message": f"Workflow statistics retrieved successfully for {period} days.",
            "data": response_data
        })
        
    except DatabaseError as e:
        return JsonResponse({
            "status": "error",
            "message": "Database error occurred while fetching statistics.",
            "data": {
                'processing_count': 0,
                'sent_count': 0,
                'failed_count': 0,
                'other_count': 0,
                'total_count': 0,
                'success_rate': 0,
                'failure_rate': 0,
                'daily_stats': [],
                'reason_stats': [],
            }
        }, status=500)
    
    except Exception as e:
        return JsonResponse({
            "status": "error",
            "message": "An unexpected error occurred.",
            "data": {
                'processing_count': 0,
                'sent_count': 0,
                'failed_count': 0,
                'other_count': 0,
                'total_count': 0,
                'success_rate': 0,
                'failure_rate': 0,
                'daily_stats': [],
                'reason_stats': [],
            }
        }, status=500)
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from django.shortcuts import render, get_object_or_404
from django.http import HttpResponse, HttpResponseRedirect, JsonResponse
from django.utils import timezone
from django.db.models import Q, Count
from django.contrib.auth import get_user_model
from django.views.decorators.http import require_http_methods
from datetime import timedelta
import logging

from .models import (
    SMTPConfiguration, EmailCampaign, BlukEmailLog, 
    CampaignRecipient, EmailTemplate
)
from .serializers import (
    SMTPConfigurationSerializer, EmailCampaignSerializer,
    BlukEmailLogSerializer, CampaignRecipientSerializer,
    EmailTemplateSerializer, CreateCampaignSerializer
)
from .email_service import EmailService
from .tasks import send_campaign_emails, retry_failed_emails

logger = logging.getLogger(__name__)
User = get_user_model()

# ==================== Dashboard View ====================
def dashboard_view(request):
    """Dashboard page"""
    return render(request, 'lms_admin/email_automation/bulk_email_send.html')

# ==================== SMTP Configuration Views ====================
@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def smtp_config_list(request):
    """List all SMTP configurations"""
    configs = SMTPConfiguration.objects.all()
    serializer = SMTPConfigurationSerializer(configs, many=True)
    return Response(serializer.data)

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def smtp_config_create(request):
    """Create new SMTP configuration"""
    serializer = SMTPConfigurationSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def smtp_config_detail(request, pk):
    """Get SMTP configuration details"""
    config = get_object_or_404(SMTPConfiguration, pk=pk)
    serializer = SMTPConfigurationSerializer(config)
    return Response(serializer.data)

@api_view(['PUT', 'PATCH'])
# @permission_classes([IsAuthenticated])
def smtp_config_update(request, pk):
    """Update SMTP configuration"""
    config = get_object_or_404(SMTPConfiguration, pk=pk)
    serializer = SMTPConfigurationSerializer(config, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
# @permission_classes([IsAuthenticated])
def smtp_config_delete(request, pk):
    """Delete SMTP configuration"""
    config = get_object_or_404(SMTPConfiguration, pk=pk)
    config.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def smtp_config_test(request, pk):
    """Test SMTP connection"""
    config = get_object_or_404(SMTPConfiguration, pk=pk)
    success, message = EmailService.test_smtp_connection(config)
    
    if success:
        return Response({
            'status': 'success',
            'message': message
        })
    else:
        return Response({
            'status': 'error',
            'message': message
        }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def smtp_config_active(request):
    """Get active SMTP configurations"""
    configs = SMTPConfiguration.objects.filter(is_active=True)
    serializer = SMTPConfigurationSerializer(configs, many=True)
    return Response(serializer.data)

# ==================== Email Campaign Views ====================
@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def campaign_list(request):
    """List all campaigns"""
    campaigns = EmailCampaign.objects.all().order_by('-created_at')
    
    # Apply filters
    email_type = request.GET.get('email_type')
    status_filter = request.GET.get('status')
    search = request.GET.get('search')
    
    if email_type:
        campaigns = campaigns.filter(email_type=email_type)
    if status_filter:
        campaigns = campaigns.filter(status=status_filter)
    if search:
        campaigns = campaigns.filter(
            Q(title__icontains=search) | Q(subject__icontains=search)
        )
    
    serializer = EmailCampaignSerializer(campaigns, many=True)
    return Response(serializer.data)

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def campaign_create(request):
    """Create new campaign and trigger email sending"""
    serializer = CreateCampaignSerializer(data=request.data)
    
    if not serializer.is_valid():
        print("bad request", serializer.errors)
        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Extract batch IDs
    batch_ids = serializer.validated_data.pop('batch_ids')
    print(batch_ids)
    email_type = serializer.validated_data['email_type']
    print(email_type)
    # Auto-assign SMTP config based on email type
    if email_type in ['marketing', 'announcement']:
        smtp_type = 'marketing_promotional'
    else:
        smtp_type = 'other'
    
    smtp_config = SMTPConfiguration.objects.filter(
        smtp_type=smtp_type,
        is_active=True
    ).first()
    print(smtp_config)
    if not smtp_config:
        return Response({
            'error': f'No active SMTP configuration found for {smtp_type}'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Validate email content
    is_valid, errors = EmailService.validate_email_content(
        serializer.validated_data['subject'],
        serializer.validated_data['body']
    )
    print(is_valid)
    print(errors)
    if not is_valid:
        return Response({
            'error': 'Email validation failed',
            'details': errors
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Create campaign
    campaign = EmailCampaign.objects.create(
        **serializer.validated_data,
        smtp_config=smtp_config,
        status='sending'
    )
    
    # Trigger Celery task to send emails
    try:
        send_campaign_emails(campaign.id, batch_ids)
        
        logger.info(f"Campaign created and email task triggered: {campaign.title}")
        
        return Response({
            'status': 'success',
            'message': 'Campaign created and emails are being sent',
            'campaign': EmailCampaignSerializer(campaign).data
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        # If task fails, mark campaign as failed
        campaign.status = 'failed'
        campaign.save()
        
        logger.error(f"Failed to trigger email task: {str(e)}")
        print(e)
        
        return Response({
            'error': 'Failed to start email sending',
            'details': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def campaign_detail(request, pk):
    """Get campaign details"""
    campaign = get_object_or_404(EmailCampaign, pk=pk)
    serializer = EmailCampaignSerializer(campaign)
    return Response(serializer.data)

@api_view(['PUT', 'PATCH'])
# @permission_classes([IsAuthenticated])
def campaign_update(request, pk):
    """Update campaign"""
    campaign = get_object_or_404(EmailCampaign, pk=pk)
    serializer = EmailCampaignSerializer(campaign, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
# @permission_classes([IsAuthenticated])
def campaign_delete(request, pk):
    """Delete campaign"""
    campaign = get_object_or_404(EmailCampaign, pk=pk)
    campaign.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def campaign_pause(request, pk):
    """Pause ongoing campaign"""
    campaign = get_object_or_404(EmailCampaign, pk=pk)
    
    if campaign.status != 'sending':
        return Response({
            'error': 'Only sending campaigns can be paused'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    campaign.status = 'paused'
    campaign.save()
    
    return Response({
        'status': 'success',
        'message': 'Campaign paused'
    })

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def campaign_resume(request, pk):
    """Resume paused campaign"""
    campaign = get_object_or_404(EmailCampaign, pk=pk)
    
    if campaign.status != 'paused':
        return Response({
            'error': 'Only paused campaigns can be resumed'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Get batch IDs from existing recipients
    batch_ids = list(campaign.recipients.values_list('batch_id', flat=True).distinct())
    
    if not batch_ids:
        return Response({
            'error': 'No recipients found for this campaign'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    campaign.status = 'sending'
    campaign.save()
    
    # Trigger task again
    send_campaign_emails(campaign.id, batch_ids)
    
    return Response({
        'status': 'success',
        'message': 'Campaign resumed'
    })

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def campaign_retry_failed(request, pk):
    """Retry failed emails in campaign"""
    campaign = get_object_or_404(EmailCampaign, pk=pk)
    
    failed_count = campaign.logs.filter(status='failed').count()
    
    if failed_count == 0:
        return Response({
            'message': 'No failed emails to retry'
        })
    
    # Trigger retry task
    retry_failed_emails(campaign.id)
    
    return Response({
        'status': 'success',
        'message': f'Retrying {failed_count} failed emails'
    })

@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def campaign_stats(request, pk):
    """Get detailed campaign statistics"""
    campaign = get_object_or_404(EmailCampaign, pk=pk)
    
    logs = campaign.logs.all()
    
    stats = {
        'total_recipients': campaign.total_recipients,
        'total_sent': logs.filter(status__in=['sent', 'opened', 'clicked']).count(),
        'total_failed': logs.filter(status='failed').count(),
        'total_opened': logs.filter(status='opened').count(),
        'total_clicked': logs.filter(status='clicked').count(),
        'total_pending': logs.filter(status='pending').count(),
        'open_rate': 0.0,
        'click_rate': 0.0,
        'failure_rate': 0.0,
    }
    
    if stats['total_sent'] > 0:
        stats['open_rate'] = round((stats['total_opened'] / stats['total_sent']) * 100, 2)
        stats['click_rate'] = round((stats['total_clicked'] / stats['total_sent']) * 100, 2)
    
    if campaign.total_recipients > 0:
        stats['failure_rate'] = round((stats['total_failed'] / campaign.total_recipients) * 100, 2)
    
    # Batch statistics
    batch_stats = logs.values('batch_number').annotate(
        sent=Count('id', filter=Q(status__in=['sent', 'opened', 'clicked'])),
        failed=Count('id', filter=Q(status='failed')),
        pending=Count('id', filter=Q(status='pending'))
    ).order_by('batch_number')
    
    stats['batch_statistics'] = list(batch_stats)
    
    return Response(stats)

@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def dashboard_stats(request):
    """Get dashboard statistics"""
    # Overall stats
    total_campaigns = EmailCampaign.objects.count()
    total_sent = BlukEmailLog.objects.filter(
        status__in=['sent', 'opened', 'clicked']
    ).count()
    total_opened = BlukEmailLog.objects.filter(status='opened').count()
    total_clicked = BlukEmailLog.objects.filter(status='clicked').count()
    total_failed = BlukEmailLog.objects.filter(status='failed').count()
    
    # Calculate rates
    open_rate = round((total_opened / total_sent * 100) if total_sent > 0 else 0, 2)
    click_rate = round((total_clicked / total_sent * 100) if total_sent > 0 else 0, 2)
    
    # Recent campaigns
    recent_campaigns = EmailCampaign.objects.all().order_by('-created_at')[:5]
    
    # Campaign statistics
    campaign_stats = EmailCampaign.objects.annotate(
        sent_count=Count('logs', filter=Q(logs__status__in=['sent', 'opened', 'clicked'])),
        opened_count=Count('logs', filter=Q(logs__status='opened')),
        clicked_count=Count('logs', filter=Q(logs__status='clicked')),
        failed_count=Count('logs', filter=Q(logs__status='failed'))
    ).values(
        'id', 'title', 'email_type', 'status', 'created_at',
        'sent_count', 'opened_count', 'clicked_count', 'failed_count'
    ).order_by('-created_at')[:10]
    
    # Performance trend (last 30 days)
    thirty_days_ago = timezone.now() - timedelta(days=30)
    daily_stats = BlukEmailLog.objects.filter(
        created_at__gte=thirty_days_ago
    ).extra(
        select={'day': 'date(created_at)'}
    ).values('day').annotate(
        sent=Count('id', filter=Q(status__in=['sent', 'opened', 'clicked'])),
        opened=Count('id', filter=Q(status='opened')),
        clicked=Count('id', filter=Q(status='clicked')),
        failed=Count('id', filter=Q(status='failed'))
    ).order_by('day')
    
    return Response({
        'total_campaigns': total_campaigns,
        'total_sent': total_sent,
        'total_opened': total_opened,
        'total_clicked': total_clicked,
        'total_failed': total_failed,
        'open_rate': open_rate,
        'click_rate': click_rate,
        'recent_campaigns': EmailCampaignSerializer(recent_campaigns, many=True).data,
        'campaign_stats': list(campaign_stats),
        'performance_trend': list(daily_stats)
    })

# ==================== Email Log Views ====================
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def email_logs_list(request):
    """List email logs with optional filters"""
    logs = BlukEmailLog.objects.all().order_by('-created_at')
    
    # Apply filters
    campaign_id = request.GET.get('campaign_id')
    status_filter = request.GET.get('status')
    user_id = request.GET.get('user_id')
    
    if campaign_id:
        logs = logs.filter(campaign_id=campaign_id)
    if status_filter:
        logs = logs.filter(status=status_filter)
    if user_id:
        logs = logs.filter(user_id=user_id)
    
    # Pagination
    limit = int(request.GET.get('limit', 50))
    offset = int(request.GET.get('offset', 0))
    
    total_count = logs.count()
    logs = logs[offset:offset + limit]
    
    serializer = BlukEmailLogSerializer(logs, many=True)
    
    return Response({
        'count': total_count,
        'results': serializer.data
    })

@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def email_log_detail(request, pk):
    """Get email log details"""
    log = get_object_or_404(BlukEmailLog, pk=pk)
    serializer = BlukEmailLogSerializer(log)
    return Response(serializer.data)

# ==================== Email Template Views ====================
@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def template_list(request):
    """List all email templates"""
    templates = EmailTemplate.objects.all().order_by('-created_at')
    serializer = EmailTemplateSerializer(templates, many=True)
    return Response(serializer.data)

@api_view(['POST'])
# @permission_classes([IsAuthenticated])
def template_create(request):
    """Create new email template"""
    serializer = EmailTemplateSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def template_detail(request, pk):
    """Get template details"""
    template = get_object_or_404(EmailTemplate, pk=pk)
    serializer = EmailTemplateSerializer(template)
    return Response(serializer.data)

@api_view(['PUT', 'PATCH'])
# @permission_classes([IsAuthenticated])
def template_update(request, pk):
    """Update email template"""
    template = get_object_or_404(EmailTemplate, pk=pk)
    serializer = EmailTemplateSerializer(template, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
# @permission_classes([IsAuthenticated])
def template_delete(request, pk):
    """Delete email template"""
    template = get_object_or_404(EmailTemplate, pk=pk)
    template.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)

@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def template_active(request):
    """Get active templates"""
    templates = EmailTemplate.objects.filter(is_active=True)
    serializer = EmailTemplateSerializer(templates, many=True)
    return Response(serializer.data)

# ==================== Batch API ====================
@api_view(['GET'])
# @permission_classes([IsAuthenticated])
def get_batch(request):
    """Get all batches for email selection"""
    from live_course.models import Batch
    
    batches = Batch.objects.all().prefetch_related('live_class_enrollments')
    
    # Add enrollment count to each batch
    batch_data = []
    for batch in batches:
        batch_dict = {
            'id': batch.id,
            'name': batch.name,
            'batch_type': getattr(batch, 'batch_type', 'N/A'),
            'enrollment_count': batch.live_class_enrollments.count()
        }
        batch_data.append(batch_dict)
    
    return Response(batch_data)

# ==================== Tracking Views ====================
def track_email_open(request, tracking_id):
    """Track email opens"""
    try:
        email_log = BlukEmailLog.objects.get(tracking_id=tracking_id)
        email_log.mark_as_opened()
        logger.info(f"Email opened: {tracking_id}")
    except BlukEmailLog.DoesNotExist:
        logger.warning(f"Tracking ID not found: {tracking_id}")
    
    # Return 1x1 transparent GIF pixel
    pixel = b'\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00\x21\xf9\x04\x01\x00\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00\x3b'
    return HttpResponse(pixel, content_type='image/gif')

def track_email_click(request, tracking_id):
    """Track email link clicks"""
    try:
        email_log = BlukEmailLog.objects.get(tracking_id=tracking_id)
        email_log.mark_as_clicked()
        logger.info(f"Email clicked: {tracking_id}")
    except BlukEmailLog.DoesNotExist:
        logger.warning(f"Tracking ID not found: {tracking_id}")
    
    # Redirect to original URL
    original_url = request.GET.get('url', '/')
    return HttpResponseRedirect(original_url)
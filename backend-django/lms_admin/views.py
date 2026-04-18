# Import Important packages & functions
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.http import JsonResponse
from django.core import serializers
import json
from decimal import Decimal
from django.conf import settings
import requests
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from rest_framework.permissions import IsAuthenticated
from rest_framework.authentication import  TokenAuthentication
from django.db.models import Q,OuterRef, Subquery
from django.http import JsonResponse
from django.db.models import Count, Sum, Prefetch
from django.views.decorators.http import require_POST
from django.views.decorators.csrf import csrf_exempt
from django.db.models import Sum, Count
from collections import defaultdict
from django.core.paginator import Paginator
from django.db.models import Q
from django.http import JsonResponse
from django.template.loader import render_to_string

# Models Import 
from courses.models import Course, CourseSection, Lesson,Coupon
from orders.models import Enrollment,Payment,SubscriptionPlan,UserSubscription, SubscriptionHistory,CountryWiseSubscriptionPrice, OrderItem,Order
from users.models import User, UserProfile
from orders.utils import send_order_success_emails, send_stripe_subscription_email,send_subscription_email
from .utils import convert_currency

# Forms Import
from .forms import CategoryForm, CourseForm, CourseSectionForm, LessonForm, ConsoleLogin
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import ClientReview
from .serializers import ClientReviewSerializer
from django.utils import timezone
from datetime import datetime, time


# Utility function Import
from .utils import convert_youtube_duration,send_student_email,convert_currency, get_course_price
from .decorator import superadmin_required
def lms_login(request):
    if request.method == 'POST':
        form = ConsoleLogin(request.POST)
        if form.is_valid():
            email = form.cleaned_data['email']
            password = form.cleaned_data['password']
            user = authenticate(request, username=email, password=password)
            if user is not None:
                if user.is_superadmin:
                    login(request, user)
                    return redirect('lms_admin')
                else:
                    messages.error(request, "Only superadmins are allowed to log in here.")
            else:
                messages.error(request, 'Invalid email or password.')
        else:
            print('form is not valid')
            for field, errors in form.errors.items():
                for error in errors:
                    messages.error(request, f"{field}: {error}")
            return redirect('lms_login')
    else:
        form = ConsoleLogin()
    return render(request, 'lms_admin/lms_login.html', {'form': form})

@superadmin_required
def lms_logout(request):
    if request.user.is_authenticated:
        logout(request)
        messages.success(request, 'You have been logged out successfully.')
        return redirect('lms_login')
    else:
        messages.error(request, 'You are not logged in.')
    return redirect('lms_login')


@superadmin_required
def lms_admin(request):
    completed_course_by_students = Enrollment.objects.filter(course_status='completed').count()
    enrolled_course_by_students = Enrollment.objects.filter(course_status__in=['completed', 'enrolled', 'in_progress']).count()
    in_progress_course_by_students = Enrollment.objects.filter(course_status='in_progress').count()

    context = {
        'completed_course_by_students': completed_course_by_students,
        'enrolled_course_by_students': enrolled_course_by_students,
        'in_progress_course_by_students': in_progress_course_by_students,
    }
    return render(request, 'lms_admin/index.html', context)


@superadmin_required
def all_courses(request):
    courses = Course.objects.all()

    # Filtering (search)
    search_query = request.GET.get('q', '')
    if search_query:
        courses = courses.filter(
            Q(title__icontains=search_query) |
            Q(subtitle__icontains=search_query) |
            Q(category__category_name__icontains=search_query) 
        )

    # Sorting
    sort_option = request.GET.get('sort', '')
    if sort_option == 'newest':
        courses = courses.order_by('-created_at')
    elif sort_option == 'oldest':
        courses = courses.order_by('created_at')

    # Pagination
    paginator = Paginator(courses, 8)  # 8 items per page
    page_number = request.GET.get('page')
    page_obj = paginator.get_page(page_number)

    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        html = render_to_string('lms_admin/courses/course-table.html', {'page_obj': page_obj})
        return JsonResponse({'html': html})

    context = {
        'count': courses.count(),
        'page_obj': page_obj,
    }
    return render(request, 'lms_admin/courses/all-courses.html', context)

@superadmin_required
def add_new_course(request):
    if request.method == 'POST':
        course_form = CourseForm(request.POST, request.FILES)
        if course_form.is_valid():
            # course_form.save(commit=False)
            # course_form.total_course_duration = '00:00:10'
            course = course_form.save()

            # Add a curriculum section
            section = CourseSection()
            section.course = course
            section.title = 'Introduction'
            section.section_description = 'Welcome to the course'
            section.save()

            # Add a curriculum lesson
            lesson = Lesson()
            lesson.course = course
            lesson.course_section = section
            lesson.lesson_title = 'Introduction'
            lesson.save()
            messages.success(request, 'Course created successfully')
            return redirect('add_new_course')
        else:
            for field, errors in course_form.errors.items():
                for error in errors:
                    messages.error(request, f"{field}: {error}")

            return redirect('add_new_course')
    else:
        course_form = CourseForm()
        context = {
            'course_form': course_form,
        }
        return render(request, 'lms_admin/courses/add-new-course.html', context)
    

@superadmin_required
def edit_course(request, pk):
    try:
        course = get_object_or_404(Course, pk=pk)
    except Course.DoesNotExist:
        return redirect('admin_all_courses')
    
    if request.method == 'POST':
        course_form = CourseForm(request.POST, request.FILES, instance=course)
        if course_form.is_valid():
            course_form.save()
            messages.success(request, 'Course updated successfully')
            return redirect('edit_course', course.id)
        else:
            for field, errors in course_form.errors.items():
                for error in errors:
                    messages.error(request, f"{field}: {error}")

            return redirect('edit_course', course.id)
        
    else:
        course_form = CourseForm(instance=course)
        context = {
            'course_form': course_form,
            'course': course,
        }
        return render(request, 'lms_admin/courses/edit-course.html', context)


@superadmin_required
def delete_course(request, pk):
    try:
        course = get_object_or_404(Course, pk=pk)
        course.delete()
        return redirect('admin_all_courses')
    except Course.DoesNotExist:
        return redirect('admin_all_courses')


@superadmin_required
def edit_course_curriculum(request, pk):
    try:
        course = get_object_or_404(Course, pk=pk)
    except Course.DoesNotExist:
        return redirect('admin_all_courses')
    
    if request.method == 'POST':
        return
    else:
        section_form = CourseSectionForm()
        sections = CourseSection.objects.filter(course=course).order_by('order')
        sections_with_lessons = {section: section.lessons.all().order_by('order') for section in sections}
        lesson_form = LessonForm()
        context = {
            'course': course,
            'section_form': section_form,
            'sections': sections,
            'sections_with_lessons': sections_with_lessons,
            'lesson_form': lesson_form,
        }
        return render(request, 'lms_admin/courses/edit-course-curriculum.html', context)


@superadmin_required
def add_curriculum_section(request):
    if request.method == 'POST':
        section_form = CourseSectionForm(request.POST)
        if section_form.is_valid():
            course_id = request.POST['course_id']
            course = Course.objects.get(pk=course_id)
            section = section_form.save(commit=False)
            section.course = course
            section.save()
            section_data = serializers.serialize('json', [section])
            return JsonResponse({'status': 'success', 'message': 'Section added successfully!', 'section': section_data})
        else:
            print('form invalid')
            return JsonResponse({'status': 'failed', 'message': 'Invalid form'})


@superadmin_required
def edit_curriculum_section(request, pk=None, course_id=None):
    if request.method == 'POST':
        section = get_object_or_404(CourseSection, pk=pk, course_id=course_id) if pk else None
        title = request.POST['title']
        section_description = request.POST['section_description']
        section.title = title
        section.section_description = section_description
        section.save()
        section_data = serializers.serialize('json', [section])
        return JsonResponse({'status': 'success', 'message': 'Section updated successfully!', 'section': section_data})

    else:
        section = get_object_or_404(CourseSection, pk=pk, course_id=course_id)
        section_data = serializers.serialize('json', [section])
        return JsonResponse({'section': section_data})
    


@superadmin_required
def delete_curriculum_section(request, pk=None, course_id=None):
    if request.method == 'POST':
        section = get_object_or_404(CourseSection, pk=pk, course_id=course_id) if pk else None
        section_id = section.pk
        section.delete()
        return JsonResponse({'status': 'success', 'section_id': section_id, 'message': 'Section deleted successfully!'})
    else:
        return JsonResponse({'status': 'failed', 'message': 'Invalid request!'})


@superadmin_required
def update_section_order(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            order_data = data.get('order', [])

            if not order_data:
                return JsonResponse({'success': False, 'error': 'No order provided'})

            for order, item in enumerate(order_data, start=1):
                section_id = item.get('sectionId')
                
                # Retrieve the section instance
                section = get_object_or_404(CourseSection, pk=section_id)
                # Update the order of the section
                section.order = order
                section.save()
            # Normalize the order of lessons within each section
            normalize_lesson_order(section)
                
            return JsonResponse({'success': True})
        except Exception as e:
            return JsonResponse({'success': False, 'error': str(e)})

    return JsonResponse({'success': False, 'error': 'Invalid request method'})


@superadmin_required
def add_curriculum_lesson(request):
    if request.method == 'POST':
        lesson_form = LessonForm(request.POST, request.FILES)
        if lesson_form.is_valid():
            section_id = request.POST.get('lessonSectionID')
            course_section = CourseSection.objects.get(id=section_id)
            course = course_section.course
            lesson = lesson_form.save(commit=False)
            lesson.course = course
            lesson.course_section = course_section
            lesson.save()
            lesson_data = serializers.serialize('json', [lesson])
            return JsonResponse({'status': 'success', 'message': 'Lesson added successfully!', 'lesson': lesson_data})
        else:
            massage = ''
            for field, errors in lesson_form.errors.items():
                for error in errors:
                    massage = error

            return JsonResponse({'success': False,'status': 'failed', 'message': massage})
        

@superadmin_required
def edit_curriculum_lesson(request, pk=None, section_id=None):
    course_section = CourseSection.objects.get(pk=section_id)
    course = course_section.course
    lesson = get_object_or_404(Lesson, pk=pk, course_section_id=section_id, course_id=course.id)
    if request.method == 'POST':
        lesson_form = LessonForm(request.POST, request.FILES, instance=lesson)
        if lesson_form.is_valid():
            lesson = lesson_form.save(commit=False)
            lesson.course = course
            lesson.course_section = course_section
            lesson.save()
            lesson_data = serializers.serialize('json', [lesson])
            return JsonResponse({'status': 'success', 'message': 'Lesson updated successfully!', 'lesson': lesson_data})
        else:
            print(lesson_form.errors)
            massage = ''
            for field, errors in lesson_form.errors.items():
                for error in errors:
                    massage = error

            return JsonResponse({'success': False,'status': 'failed', 'message': massage})
    else:
        lesson_data = serializers.serialize('json', [lesson])
        return JsonResponse({'lesson': lesson_data})


@superadmin_required
def delete_curriculum_lesson(request, pk=None, section_id=None):
    if request.method == 'POST':
        course_section = CourseSection.objects.get(pk=section_id)
        course = course_section.course
        lesson = get_object_or_404(Lesson, pk=pk, course_section_id=section_id, course_id=course.id)
        lesson_id = lesson.pk
        lesson.delete()
        return JsonResponse({'status': 'success', 'lesson_id': lesson_id, 'message': 'Lesson deleted successfully!'})
    else:
        return JsonResponse({'status': 'failed', 'message': 'Invalid request!'})
    

@superadmin_required
def fetch_youtube_data(request):
    video_id = request.GET.get('video_id')
    api_key = settings.YOUTUBE_API
    url = f'https://www.googleapis.com/youtube/v3/videos?id={video_id}&key={api_key}&part=contentDetails'
    try:
        response = requests.get(url)
        data = response.json()
        
        duration_str = data['items'][0]['contentDetails']['duration']
        duration = convert_youtube_duration(duration_str)
        return JsonResponse({'status': 'success', 'duration': duration})
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)})

@superadmin_required    
def all_students(request):
    search_query = request.GET.get('q', '')
    per_page = request.GET.get('per_page', 20)
    page = request.GET.get('page')

    # Base queryset: all active students
    students = User.objects.filter(
        Q(role=User.STUDENT) | Q(role=User.SUBSCRIBER) | Q(role=User.CUSTOMER),
        is_active=True
    )

    if search_query:
        students = students.filter(
            Q(first_name__icontains=search_query) |
            Q(last_name__icontains=search_query) |
            Q(email__icontains=search_query) |
            Q(username__icontains=search_query)
        )

    students = students.order_by('-date_joined')

    # Prefetch enrollments and courses
    students = students.prefetch_related(
        Prefetch('enrollment_set', queryset=Enrollment.objects.select_related('course')),
        'payment_set',  # Add payment prefetch
        'order_set__orderitem_set__course',  # Add order prefetch
        'usersubscription_set__plan'  # Add subscription prefetch
    )

    paginator = Paginator(students, per_page)
    students_page = paginator.get_page(page)

    # Prepare data for each student
    student_data = []
    for student in students_page:
        enrollments = student.enrollment_set.all()
        total_enrolled_courses = enrollments.count()

        total_progress = 0
        course_count = 0
        courses = []

        for enrollment in enrollments:
            course = enrollment.course
            progress = course.calculate_progress(student)
            total_progress += progress
            course_count += 1

            courses.append({
                'title': course.title,
                'slug': course.slug,
                'image': course.course_image.url if course.course_image else '',
                'progress': round(progress, 0),
            })

        average_progress = round(total_progress / course_count, 2) if course_count > 0 else 0

        # Get payment history
        payments = student.payment_set.filter(payment_status__in=['completed', 'success', 'paid'])
        orders = student.order_set.filter(is_ordered=True, order_status='Completed')
        subscriptions = student.usersubscription_set.all()

        # Calculate payment breakdown by currency
        payment_breakdown = defaultdict(lambda: {'total': 0, 'count': 0, 'transactions': []})
        
        # Process individual payments
        for payment in payments:
            currency = payment.currency or 'USD'
            amount = float(payment.total)
            payment_breakdown[currency]['total'] += amount
            payment_breakdown[currency]['count'] += 1
            payment_breakdown[currency]['transactions'].append({
                'id': payment.transaction_id,
                'amount': amount,
                'date': payment.created_at.strftime('%Y-%m-%d'),
                'method': payment.payment_method,
                'type': 'Course Purchase'
            })

        # Process orders
        for order in orders:
            if order.payment:
                currency = order.payment.currency  or 'USD'  # Default currency for orders
            else: 
                currency = 'USD'
            amount = float(order.total) if order.total else 0
            payment_breakdown[currency]['total'] += amount
            payment_breakdown[currency]['count'] += 1
            payment_breakdown[currency]['transactions'].append({
                'id': f"ORD-{order.order_number}",
                'amount': amount,
                'date': order.order_date.strftime('%Y-%m-%d'),
                'method': 'Order',
                'type': 'Course Bundle'
            })

        # Process subscriptions
        for sub in subscriptions:
            if sub.plan:
                # Get subscription payments from SubscriptionHistory
                sub_history = SubscriptionHistory.objects.filter(
                    subscription=sub, 
                    status__in=['active', 'renewed']
                )
                for history in sub_history:
                    currency = history.currency
                    amount = float(history.amount)
                    payment_breakdown[currency]['total'] += amount
                    payment_breakdown[currency]['count'] += 1
                    payment_breakdown[currency]['transactions'].append({
                        'id': history.transaction_id or f"SUB-{sub.id}",
                        'amount': amount,
                        'date': history.created_at.strftime('%Y-%m-%d'),
                        'method': history.payment_method,
                        'type': f'Subscription - {history.plan_name}'
                    })

        # Convert to regular dict and calculate INR totals
        payment_data = {}
        inr_total = 0
        
        for currency, data in payment_breakdown.items():
            if currency == 'INR':
                inr_total += data['total']
            else:
                # Convert to INR (you can use your convert_currency function here)
                conversion_result = convert_currency(data['total'], currency, 'INR')
                if 'converted_amount' in conversion_result:
                    inr_total += conversion_result['converted_amount']
            
            payment_data[currency] = data

        student_data.append({
            'student': student,
            'enrolled_courses_count': total_enrolled_courses,
            'average_progress': average_progress,
            'courses': json.dumps(courses),
            'payment_data': json.dumps(payment_data),  # Add payment data
            'inr_total': round(inr_total, 2),  # Add INR total
        })

    context = {
        'student_data': student_data,
        'count': paginator.count,
        'search_query': search_query,
        'per_page': per_page,
        'page_obj': students_page,
    }

    return render(request, 'lms_admin/students/students.html', context)

@superadmin_required
def normalize_lesson_order_view(request, course_id):
    # Your util function does the normalization
    normalize_lesson_order(course_id)
    return JsonResponse({'success': True, 'message': 'Lesson order normalized.'})

@superadmin_required
def normalize_lesson_order(course_id):
    sections = CourseSection.objects.filter(course_id=course_id).order_by('order')

    for section in sections:
        lessons = Lesson.objects.filter(course_section=section).order_by('order')
        for idx, lesson in enumerate(lessons, start=1):
            if lesson.order != idx:
                lesson.order = idx
                lesson.save(update_fields=['order'])   




class ClientReviewListView(APIView):
    def get(self, request):
        reviews = ClientReview.objects.all().order_by('-created_at')
        paginator = Paginator(reviews, 6)  # 6 items per page

        page_number = request.GET.get('page', 1)
        page_obj = paginator.get_page(page_number)

        serializer = ClientReviewSerializer(page_obj, many=True, context={'request': request})
        
        response = {
            'count': paginator.count,
            'num_pages': paginator.num_pages,
            'current_page': page_obj.number,
            'next_page': page_obj.next_page_number() if page_obj.has_next() else None,
            'previous_page': page_obj.previous_page_number() if page_obj.has_previous() else None,
            'results': serializer.data
        }

        return Response(response)


@csrf_exempt
@require_POST
def send_message_to_student(request):
    email = request.POST.get('recipientEmail')
    subject = request.POST.get('messageSubject')
    message = request.POST.get('messageBody')

    try:
        data = {
            'email': email,
            'message': message,
            'subject': subject,
            'from_mail':settings.DEFAULT_FROM_EMAIL
        }
        send_student_email(data)
        return JsonResponse({'success': True})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)})


@superadmin_required
def email(request):
    return render(request, 'lms_admin/email_automation/email_home.html')

@superadmin_required
def abon_doned(request):
    return render(request, 'lms_admin/email_automation/aboarduser.html')

@superadmin_required
def sending_times(request):
    return render(request, 'lms_admin/email_automation/sendingTimes.html')

@superadmin_required
def email_templates(request):
    return render(request, 'lms_admin/email_automation/email_template.html')

@superadmin_required
def workflows(request):
    return render(request, 'lms_admin/email_automation/workflows.html')


def get_available_courses(request):
    user_id= request.GET.get('user_id')
    if not user_id:
        return JsonResponse({"courses": []})
    
    try:
        user = User.objects.get(id = user_id)
    except User.DoesNotExist:
        return JsonResponse({"courses": []})
    
    enrolled_courses = Enrollment.objects.filter(user = user).values_list('course_id', flat=True)
    # Get courses the user is NOT enrolled in
    available_courses = Course.objects.exclude(id__in=enrolled_courses)

    # Return as JSON
    courses_data = [{"id": c.id, "title": c.title} for c in available_courses]
    return JsonResponse({"courses": courses_data})


@superadmin_required
def course_enroll(request):
    if request.method == "POST":
        user_id = request.POST.get('user')
        course_ids = request.POST.getlist("courses")
        transaction_id = request.POST.get("transaction_id")
        payment_method = request.POST.get("payment_method", "Stripe")
        country_code = request.POST.get("country_code","IN")
        coupon_code = request.POST.get("coupon", "").strip()
        
        try:
            user = User.objects.get(id =user_id)
        except User.DoesNotExist:
            messages.error(request, "Invalid user selected")
            return redirect('course_enroll')
        
        discount_percentage = Decimal("0")
        applied_coupon = None
        if coupon_code:
            try:
                coupon = Coupon.objects.get(code__iexact=coupon_code)
                # Check both expire_code and expiry_date
                if coupon.expire_code:
                    messages.warning(request, f"Coupon '{coupon_code}' has been deactivated.")
                elif coupon.expiry_date and timezone.now() > coupon.expiry_date:
                    messages.warning(request, f"Coupon '{coupon_code}' has expired.")
                else:
                    discount_percentage = Decimal(coupon.discount_percentage or 0)
                    applied_coupon = coupon
            except Coupon.DoesNotExist:
                messages.warning(request, f"Coupon '{coupon_code}' does not exist.")
        
        profile = getattr(user, 'userprofile', None)

        order = Order.objects.create(
            user = user,
            email = user.email,
            full_name=f"{user.first_name} {user.last_name}",
            phone_number = user.phone_number if user.phone_number else None,
            country=profile.country if profile else None,
            state=profile.state if profile else None,
            city=profile.city if profile else None,
            pin_code=profile.pin_code if profile else None,
            address=profile.address_line_1 if profile else None,
            is_ordered=True,
            order_status='Completed',
            order_date=timezone.now(),
            coupon=applied_coupon.code if applied_coupon else None,
            discount_percentage=discount_percentage
        )
        total_price = 0
        enrolled_courses = []

        for course_id in course_ids:
            course = Course.objects.get(id=course_id)
            enrolled_courses.append(course)

            price, currency = get_course_price(course, country_code)

            print(price, currency)

            order_item = OrderItem.objects.create(
                order = order,
                course=course,
                price = price
            )

            # also create enrollment
            Enrollment.objects.create(
                user=user,
                course=course,
                order_item=order_item,
                status="Approved",
                course_status=Enrollment.ENROLLED,
                is_manual_enrollment=True
            )
            total_price += price

        
         # Apply coupon discount
        if discount_percentage > 0:
            discount_amount = round(total_price * discount_percentage / 100, 2)
        else:
            discount_amount = Decimal("0")
        
        # update order total
        final_total = total_price - discount_amount
        order.total = final_total
        order.save()

        if currency.upper() != "INR":
            converted_amount = convert_currency(final_total, currency, "INR")
            converted_amount = converted_amount.get("converted_amount")
        else:
            converted_amount =  final_total

        converted_amount = Decimal(str(round(float(converted_amount), 2)))

        profile, created = UserProfile.objects.get_or_create(user=user)
        profile.money_spent += converted_amount
        profile.paying_customer = True
        profile.save()
        
        payment = Payment.objects.create(
            user=user,
            transaction_id=transaction_id,
            payment_method=payment_method,
            total=final_total,
            currency=currency,
            payment_status="Success"
        )

        # link order with payment
        order.payment = payment
        order.save(update_fields=["payment"])
        send_order_success_emails(user, order, enrolled_courses, country_code)

        messages.success(request, "Enrollment created successfully!")
        return redirect('course_enroll')  

     
    # always render template
    enrollments = Enrollment.objects.filter(is_manual_enrollment=True).order_by('-enrollment_date')
    courses = Course.objects.all()
    users = User.objects.all()

    context = {
        'enrollments': enrollments,
        'courses': courses,
        'users': users,
    }
    return render(request, 'lms_admin/enroll/course_enroll.html', context)

@superadmin_required
def subscription_enroll(request):
    users = User.objects.all()
    plans = SubscriptionPlan.objects.all()
    subscriptions = UserSubscription.objects.filter(is_manual_subscription=True).order_by("-created_at")

    #  SEARCH BY EMAIL 
    email_query = request.GET.get("email", "").strip()
    if email_query:
        subscriptions = subscriptions.filter(user__email__icontains=email_query)
    if email_query:
        latest_sub_qs = UserSubscription.objects.filter(
            user=OuterRef("user")
        ).order_by("-created_at")
        
        subscriptions = UserSubscription.objects.filter(
            id=Subquery(latest_sub_qs.values("id")[:1]),
            user__email__icontains=email_query
        )

    if request.method == "POST":
        subscription_id = request.POST.get("subscription_id")  # hidden field for edit
        user_id = request.POST.get("user")
        plan_id = request.POST.get("plan")
        start_date_str = request.POST.get("start_date")
        end_date_str = request.POST.get("end_date")
        payment_method = request.POST.get("payment_method", "Stripe")
        transaction_id = request.POST.get("transaction_id")
        country = request.POST.get("country", "US")
        status = request.POST.get("is_active", "True")

        # Convert status to boolean
        status_bool = True if status == "True" else False
        # Or, if you want a string label:
        status_label = "active" if status_bool else "cancelled"
        # Fetch user and plan
        user = User.objects.get(id=user_id)
        plan = SubscriptionPlan.objects.get(id=plan_id)

        start_date = timezone.make_aware(
            datetime.strptime(start_date_str, "%Y-%m-%d"), 
            timezone.get_current_timezone()
        )

        end_date = None
        if end_date_str:
            end_date = timezone.make_aware(
                datetime.strptime(end_date_str, "%Y-%m-%d"), 
                timezone.get_current_timezone()
        )
        # Get price for country or default
        try:
            country_price = CountryWiseSubscriptionPrice.objects.get(subscription_plan=plan, country_code=country)
            amount = country_price.amount
            currency = country_price.currency
        except CountryWiseSubscriptionPrice.DoesNotExist:
            amount = plan.subscription_data.get("price", 0) if plan.subscription_data else 0
            currency = 'USD'



        send_activated_email = False
        send_updated_email = False


        
        # Fetch subscription if updating
        subscription = None
        if subscription_id:
            subscription = UserSubscription.objects.get(id=subscription_id)

        # Initialize Payment IDs first
        stripe_customer_id = None
        stripe_subscription_id = None
        razorpay_customer_id = None
        razorpay_subscription_id = None

        # Assign "manual" only if None
        if subscription:
            if payment_method == "Stripe":
                stripe_customer_id = subscription.stripe_customer_id or "manual"
                stripe_subscription_id = subscription.stripe_subscription_id or "manual"
            else:
                razorpay_customer_id = subscription.razorpay_customer_id or "manual"
                razorpay_subscription_id = subscription.razorpay_subscription_id or "manual"
        else:
            # If no subscription found, set everything to "manual"
            if payment_method == "Stripe":
                stripe_customer_id = stripe_subscription_id = "manual"
            else:
                razorpay_customer_id = razorpay_subscription_id = "manual"


        # Instant return if subscription already has same end_date and history transaction_id
        
        if subscription_id:
            subscription_end_local = (
                subscription.end_date.astimezone(timezone.get_current_timezone()).date()
                if subscription and subscription.end_date
                else end_date.date()
            )
        if subscription and subscription.end_date and subscription_end_local == end_date.date():
            history_qs = SubscriptionHistory.objects.filter(subscription=subscription, transaction_id=transaction_id)
            if history_qs.exists():
                history = history_qs.first()  # or loop through if multiple
                history.payment_method = payment_method
                history.currency = currency
                history.status = status_label
                history.save()

                if subscription_id:
                    # Update existing subscription
                    user_subscription = UserSubscription.objects.get(id=subscription_id)
                    user_subscription.is_active = status
                    user_subscription.save()

                messages.info(request, "This subscription with the same end date and transaction already exists. No action taken.")
                return redirect("subscription_enroll")
            
        # Determine email type AFTER instant return check
        if subscription:
            # If end_date or transaction_id is missing → treat as activated
            if not subscription.end_date or not transaction_id:
                send_activated_email = True
            # If data changed → updated
            elif (subscription.end_date != end_date) or not SubscriptionHistory.objects.filter(subscription=subscription, transaction_id=transaction_id).exists():
                send_updated_email = True
            else:
                send_activated_email = True
        else:
            # First-time subscription → activated
            send_activated_email = True



        if subscription_id:
            # Update existing subscription
            subscription = UserSubscription.objects.get(id=subscription_id)
            subscription.user = user
            subscription.plan = plan
            subscription.start_date = start_date
            subscription.end_date = end_date
            subscription.is_active = status
            subscription.stripe_customer_id = stripe_customer_id
            subscription.stripe_subscription_id = stripe_subscription_id
            subscription.razorpay_customer_id = razorpay_customer_id
            subscription.razorpay_subscription_id = razorpay_subscription_id
            subscription.save()

            # Always create a new subscription history if subscription is extended or updated
            SubscriptionHistory.objects.create(
                user=user,
                subscription=subscription,
                plan_name=plan.name,
                payment_method=payment_method,
                amount=amount,
                currency=currency,
                status="renewed",
                transaction_id=transaction_id
            )


            messages.success(request, f"Subscription updated successfully! ")
        else:
            # Create new subscription
            subscription = UserSubscription.objects.create(
                user=user,
                plan=plan,
                start_date=start_date,
                end_date=end_date,
                is_active=status,
                stripe_customer_id=stripe_customer_id,
                stripe_subscription_id=stripe_subscription_id,
                razorpay_customer_id=razorpay_customer_id,
                razorpay_subscription_id=razorpay_subscription_id,
                is_manual_subscription=True,
                auto_renew=False,
            )

            SubscriptionHistory.objects.create(
                user=user,
                subscription=subscription,
                plan_name=plan.name,
                payment_method=payment_method,
                amount=amount,
                currency=currency,
                status=status_label,
                transaction_id=transaction_id
            )

            messages.success(request, f"Subscription created successfully!")

        if currency.upper() != "INR":
            converted_amount = convert_currency(amount, currency, "INR")
            converted_amount = converted_amount.get("converted_amount")
        else:
            converted_amount = amount

        converted_amount = Decimal(str(round(float(converted_amount), 2)))

        profile, created = UserProfile.objects.get_or_create(user=user)
        profile.money_spent += converted_amount
        profile.paying_customer = True
        profile.save()


        if payment_method == 'Razorpay' or payment_method == 'other':
            if send_updated_email:
                send_subscription_email("subscription.charged",user,subscription,amount,currency,plan.plan_type)
            elif send_activated_email:
                send_subscription_email("subscription.activated",user,subscription,amount,currency,plan.plan_type)
        else:
            if send_updated_email:
                send_stripe_subscription_email(
                    event="customer.subscription.updated",
                    user=user,
                    subscription=subscription,
                    amount=country_price.amount,
                    currency=currency,
                    subscription_type=plan.plan_type
                )
            elif send_activated_email:
                 send_stripe_subscription_email(
                    event="checkout.session.completed",
                    user=user,
                    subscription=subscription,
                    amount=country_price.amount,
                    currency=currency,
                    subscription_type=plan.plan_type
                )
        

        return redirect("subscription_enroll")

    context = {
        "users": users,
        "plans": plans,
        "subscriptions": subscriptions,
        "email_query": email_query,  # for keeping the input filled
    }
    return render(request, "lms_admin/enroll/subscription_enroll.html", context)

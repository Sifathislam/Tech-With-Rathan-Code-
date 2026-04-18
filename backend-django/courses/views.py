from django.shortcuts import render
from rest_framework import generics
from .models import Course, CourseSection, Lesson,StudentProgress, CourseCertificate,StudentReviews
from .serializers import CourseSerializer,ApplyCouponSerializer, ContactMessageSerializer, CourseCertificateSerializer,StudentReviewsSerializer
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from django.db.models import Prefetch
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Case, When, Value, IntegerField
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.permissions import IsAuthenticated
from orders.models import Enrollment
from django.db import transaction
from .utils import send_contact_email
from pptx import Presentation
import subprocess
import sys
from docx.shared import Pt
import uuid
import os
from django.conf import settings
from django.core.files import File
from datetime import datetime
from rest_framework.pagination import PageNumberPagination
from django.db.models import Case, When, Value, IntegerField, Q, Count
class CourseList(generics.ListAPIView):
    serializer_class = CourseSerializer

    def get_queryset(self):
        return Course.objects.filter(is_active=True).annotate(
            course_priority=Case(
                When(course_type='free', then=Value(1)),
                When(course_type='paid', then=Value(2)),
                default=Value(3),
                output_field=IntegerField(),
            )
        ).order_by('course_priority')
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

class CourseDetail(generics.RetrieveUpdateDestroyAPIView):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer
    lookup_field = 'slug'

    def get_object(self):
        section_prefetch = Prefetch(
            'sections',
            queryset=CourseSection.objects.order_by('order'),
        )
        lesson_prefetch = Prefetch(
            'sections__lessons',
            queryset=Lesson.objects.order_by('order'),
        )
        queryset = self.get_queryset().prefetch_related(section_prefetch, lesson_prefetch)
        return queryset.get(slug=self.kwargs['slug'])
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    @method_decorator(ensure_csrf_cookie)
    def get(self, request, *args, **kwargs):
        course = self.get_object()

        # All lessons in course, ordered globally
        all_lessons = Lesson.objects.filter(
            course=course
        ).order_by('course_section__order', 'order')

        # lesson_id -> global order mapping
        lesson_id_to_global_number = {lesson.id: idx + 1 for idx, lesson in enumerate(all_lessons)}

        # Pass the mapping into the serializer context
        serializer = self.get_serializer(
            course,
            context={**self.get_serializer_context(), 'lesson_id_to_global_number': lesson_id_to_global_number}
        )
        return Response(serializer.data)
    
class LessonCompleteView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]


    def post(self, request):
        try:
            data = request.data
            lesson_uuid = data.get("lesson_uuid")

            if not lesson_uuid:
                return Response({"error": "Lesson UUID is required"}, status=status.HTTP_400_BAD_REQUEST)
            
            # Get the lesson and student
            lesson = Lesson.objects.get(uuid=lesson_uuid)
            student = request.user

            # Get or create the progress record with proper defaults
            student_progress, created = StudentProgress.objects.get_or_create(
                lesson=lesson,
                student=student,
                defaults={'completed': True}  # Set completed=True if creating new
            )

            # Only update if it's an existing record
            if not created:
                student_progress.completed = True
                student_progress.save()

            return Response({
                "success": True,
                "message": "Progress updated",
                "completed": student_progress.completed
            }, status=status.HTTP_200_OK)

        except Lesson.DoesNotExist:
            return Response({"error": "Lesson not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        
class CourseCompleteView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def post(self, request, slug, course_id):
        try:
            student = request.user
            
            course = Course.objects.prefetch_related(
                Prefetch(
                    'sections__lessons',
                    queryset=Lesson.objects.all()
                )
            ).get(slug=slug, id=course_id)

            enrollment = Enrollment.objects.filter(course=course, user=student).first()
            
            with transaction.atomic():
                # Mark enrollment as completed
                enrollment.course_status = 'completed'
                enrollment.save()
                
                # Get all lessons in the course
                lessons = Lesson.objects.filter(course_section__course=course)
                
                # Create StudentProgress records for all lessons
                for lesson in lessons:
                    StudentProgress.objects.update_or_create(
                        student=student,
                        lesson=lesson,
                        defaults={'completed': True}
                    )

            return Response({
                "success": True,
                "message": "Course and all lessons marked as completed",
            }, status=status.HTTP_200_OK)

        except Course.DoesNotExist:
            return Response({"error": "Course not found"}, status=status.HTTP_404_NOT_FOUND)
        except Enrollment.DoesNotExist:
            return Response({"error": "Enrollment not found"}, status=status.HTTP_403_FORBIDDEN)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)




class CourseRestartView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, slug, course_id):
        try:
            if not slug or not course_id:
                return Response({"error": "Course Slug and Id are required"}, status=status.HTTP_400_BAD_REQUEST)
            
            course = Course.objects.get(slug=slug, id=course_id)
            student = request.user
            enrollment = Enrollment.objects.filter(course=course, user=student).first()
            
            # Update course status back to in_progress
            enrollment.course_status = 'in_progress'
            enrollment.save()

            # Set all lesson progress to completed = False
            lessons = Lesson.objects.filter(course=course)
            for lesson in lessons:
                StudentProgress.objects.update_or_create(
                    student=student,
                    lesson=lesson,
                    defaults={'completed': False}
                )

            return Response({
                "success": True,
                "message": "Course progress reset successfully."
            }, status=status.HTTP_200_OK)

        except Course.DoesNotExist:
            return Response({"error": "Course not found"}, status=status.HTTP_404_NOT_FOUND)
        except Enrollment.DoesNotExist:
            return Response({"error": "Enrollment not found"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        


class ApplyCouponView(APIView):
    def post(self, request):
        serializer = ApplyCouponSerializer(data=request.data)
        if serializer.is_valid():
            coupon = serializer.validated_data['coupon']

            return Response({
                'message': f"Coupon applied successfully.You received a {coupon.discount_percentage}% discount.",
                "discount_percentage": coupon.discount_percentage
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    


class ContactMessageView(APIView):
    def post(self, request):
        serializer = ContactMessageSerializer(data=request.data)
        if serializer.is_valid():
            instance = serializer.save()  
            data = {
                'name': instance.name,
                'email': instance.email,
                'role': instance.role,
                'specify': instance.specify,
                'message': instance.message,
            }
            send_contact_email(data)

            return Response({'detail': 'Message sent successfully'}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)



class UserCertificateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user

        certificate = CourseCertificate.objects.filter(
            student=user,
            course__course_type='paid'
        )

        serializer = CourseCertificateSerializer(
            certificate,
            many=True,
            context={'request': request}
        )
        return Response(serializer.data)


class CourseCertificateCreateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        student = request.user
        course_id = request.data.get("course")

        if not course_id:
            return Response({"error": "Course ID is required"}, status=status.HTTP_400_BAD_REQUEST)

        # Check if course exists
        try:
            course = Course.objects.get(id=course_id)
        except Course.DoesNotExist:
            return Response({"error": "Course not found"}, status=status.HTTP_404_NOT_FOUND)

        # Prevent duplicate certificates
        if CourseCertificate.objects.filter(student=student, course=course).exists():
            return Response({"error": "Certificate already exists"}, status=status.HTTP_400_BAD_REQUEST)

        validate_number = str(uuid.uuid4())

        # Load PPTX template
        template_path = os.path.join(settings.BASE_DIR, "templates", "twr-demo-certificate1.pptx")
        prs = Presentation(template_path)
        for slide in prs.slides:
            for shape in slide.shapes:
                if not shape.has_text_frame:
                    continue
                for paragraph in shape.text_frame.paragraphs:
                    for run in paragraph.runs:

                        # STUDENT NAME
                        if "student_name" in run.text:
                            student_name = f"{student.first_name} {student.last_name}".strip() or student.username
                            run.text = run.text.replace("student_name", student_name)

                            run.font.name = "Benedict"
                            base_size = 80
                            if len(student_name) > 20:
                                new_size = max(40, base_size - (len(student_name) - 20) * 2)
                            else:
                                new_size = base_size
                            run.font.size = Pt(new_size)
                            run.font.bold = False
                            run.font.italic = False

                        # COURSE TITLE
                        elif "course_title" in run.text:
                            run.text = run.text.replace("course_title", course.title)
                            run.font.name = "Noticia Text"
                            run.font.bold = False
                            run.font.italic = True
                            run.font.size = Pt(16)  # adjust as needed

                        # COMPLETED DATE
                        elif "completed_date" in run.text:
                            run.text = run.text.replace("completed_date", datetime.now().strftime("%b. %d, %Y"))
                            run.font.name = "Noticia Text Bold"
                            run.font.bold = True
                            run.font.italic = False
                            run.font.size = Pt(15)  # adjust as needed

                        # COURSE LENGTH
                        elif "course_length" in run.text:
                            total_duration_of_course = course.formatted_total_video_duration()
                            h, m, _ = total_duration_of_course.split(":")
                            formatted_duration = f"{int(h)}"
                            run.text = run.text.replace("course_length", formatted_duration)
                            run.font.name = "Noticia Text Bold"
                            run.font.bold = True
                            run.font.italic = False
                            run.font.size = Pt(15)

        # Save temporary PPTX file
        temp_pptx_path = os.path.join(settings.MEDIA_ROOT, f"temp_{uuid.uuid4()}.pptx")
        prs.save(temp_pptx_path)

        # Convert PPTX → PDF
        output_dir = settings.MEDIA_ROOT
        try:
            if sys.platform.startswith("win"):  # Windows
                soffice_path = r"C:\Program Files\LibreOffice\program\soffice.exe"
                subprocess.run(
                    [soffice_path, "--headless", "--convert-to", "pdf", temp_pptx_path, "--outdir", output_dir],
                    check=True
                )
            else:  # Linux
                subprocess.run(
                    ["soffice", "--headless", "--convert-to", "pdf", temp_pptx_path, "--outdir", output_dir],
                    check=True
                )
        except subprocess.CalledProcessError as e:
            return Response({"error": f"LibreOffice conversion failed: {str(e)}"},
                            status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # Find converted PDF path
        temp_pdf_path = temp_pptx_path.replace(".pptx", ".pdf")

        if not os.path.exists(temp_pdf_path):
            return Response({"error": "PDF was not generated"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # Save PDF to model
        certificate_instance = CourseCertificate(student=student, course=course, validate_number=validate_number)
        with open(temp_pdf_path, "rb") as f:
            certificate_instance.certificate_pdf.save(
                f"{course.title.replace(' ', '_')}_{student.username}_certificate.pdf",
                File(f),
            )
        certificate_instance.save()

        # Cleanup temporary files
        os.remove(temp_pptx_path)
        os.remove(temp_pdf_path)

        return Response(
            {
                "message": "Certificate generated successfully",
                "certificate_id": certificate_instance.id,
                "certificate_url": request.build_absolute_uri(certificate_instance.certificate_pdf.url),
                "validate_number": validate_number,
            },
            status=status.HTTP_201_CREATED,
        )
        

import requests          
# Reviews function
class UdemyTaughtCoursesAPIView(APIView):
    def get(self, request, *args, **kwargs):
        udemy_token = settings.UDEMY_INSTRUCTOR_API
        if not udemy_token:
            return Response(
                {"detail": "Udemy token not configured."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        url = "https://www.udemy.com/instructor-api/v1/taught-courses/courses/"
        headers = {
            "Authorization": f"Bearer {udemy_token}",
            "Accept": "application/json",
        }

        try:
            resp = requests.get(url, headers=headers, timeout=10)
        except requests.RequestException as e:
            return Response(
                {"detail": "Error connecting to Udemy API", "error": str(e)},
                status=status.HTTP_502_BAD_GATEWAY
            )

        if resp.status_code != 200:
            return Response(
                {
                    "detail": "Udemy API returned non-200 status",
                    "status_code": resp.status_code,
                    "body": resp.text,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        data = resp.json()
        courses = data.get("results", [])  # Extract course list

        # Debug print each course
        for single in courses:
            print("Course Title:", single.get("title"))
            print("Slug:", single.get("published_title"))
            print("Instructor:", single.get("visible_instructors", [{}])[0].get("title"))

        return Response(courses, status=status.HTTP_200_OK)

from datetime import datetime, timedelta, timezone
class UdemyCourseReviewsAPIView(APIView):
    """
    Fetch reviews from the last 15 days for all Udemy courses and save them in DB.
    """

    def get(self, request, *args, **kwargs):
        courses = Course.objects.all()
        total_saved = 0
        total_skipped = 0
        errors = []

        udemy_token = getattr(settings, "UDEMY_INSTRUCTOR_API", None)
        if not udemy_token:
            return Response(
                {"detail": "Udemy token not configured."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        headers = {
            "Authorization": f"Bearer {udemy_token}",
            "Content-Type": "application/json",
        }

        for course in courses:
            if not course.udemy_course_id:
                continue  # Skip non-Udemy courses

            url = (
    f"https://www.udemy.com/instructor-api/v1/taught-courses/reviews/"
    f"?course={course.udemy_course_id}&ordering=-created&page_size=100&page=1"
)
            try:
                while url:
                    resp = requests.get(url, headers=headers)

                    if resp.status_code != 200:
                        errors.append({
                            "course": course.title,
                            "course_id": course.udemy_course_id,
                            "status_code": resp.status_code,
                            "body": resp.text,
                        })
                        break

                    data = resp.json()
                    reviews = data.get("results", [])

                    for r in reviews:
                        try:
                            obj, created = StudentReviews.objects.update_or_create(
                                review_id=r.get("id"),
                                defaults={
                                    "course": course,
                                    "content": r.get("content", ""),
                                    "rating": r.get("rating", 0.0),
                                    "created": r.get("created"),
                                    "review_modified": r.get("user_modified"),
                                    "reviewer_name": r.get("user", {}).get("name", "Anonymous"),
                                },
                            )
                            if created:
                                total_saved += 1
                                print("saved ==>", total_saved)
                            else:
                                total_skipped += 1
                                print("total skipped ==>", total_skipped)
                        except Exception as e:
                            errors.append({
                                "course": course.title,
                                "review_id": r.get("id"),
                                "error": str(e),
                            })

                    # Stop if next page exists
                    url = data.get("next")

            except requests.RequestException as e:
                errors.append({
                    "course": course.title,
                    "course_id": course.udemy_course_id,
                    "error": str(e),
                })

        return Response(
            {
                "saved": total_saved,
                "skipped_existing": total_skipped,
                "errors": errors,
            },
            status=status.HTTP_200_OK,
        )

class CourseReviewsAPIView(APIView):
    def get(self, request, *args, **kwargs):
        course_id = request.query_params.get("course_id")
        search = request.query_params.get("search", "").strip()
        rating_filter = request.query_params.get("rating")  

        if not course_id:
            return Response({"error": "course_id parameter is required."}, status=400)

        # Base queryset: all reviews for the course
        reviews = StudentReviews.objects.filter(course_id=course_id)

        # Apply search filter
        if search:
            reviews = reviews.filter(Q(content__icontains=search) | Q(reviewer_name__icontains=search))

        # Apply rating filter if provided (ignore 1 & 2)
        if rating_filter:
            try:
                rating_filter_int = int(rating_filter)
                if rating_filter_int > 2:
                    reviews = reviews.filter(rating=rating_filter_int)
                else:
                    # Force empty queryset for 1 & 2 stars
                    reviews = StudentReviews.objects.none()
            except ValueError:
                pass

        # Annotate text presence
        reviews = reviews.annotate(
            has_text=Case(
                When(content__isnull=False, content__exact="", then=Value(0)),
                When(content__isnull=False, then=Value(1)),
                default=Value(0),
                output_field=IntegerField()
            )
        ).order_by("-rating", "-has_text", "-created")

        total_reviews = reviews.count()

        # Pagination
        paginator = PageNumberPagination()
        paginator.page_size = 5
        paginated_reviews = paginator.paginate_queryset(reviews, request, view=self)
        serializer = StudentReviewsSerializer(paginated_reviews, many=True)

        # Rating distribution: calculate from ALL reviews, but 1 & 2 always 0%
        all_reviews = StudentReviews.objects.filter(course_id=course_id)
        total_all_reviews = all_reviews.count()
        rating_counts = all_reviews.values('rating').annotate(count=Count('id'))

        rating_distribution = []
        for star in range(5, 0, -1):
            if star in [1, 2]:
                percentage = 0  # force 1 & 2 stars to 0%
            else:
                count = next((item['count'] for item in rating_counts if int(item['rating']) == star), 0)
                percentage = round((count / total_all_reviews) * 100) if total_all_reviews > 0 else 0
            rating_distribution.append({"stars": star, "percentage": percentage})

        return paginator.get_paginated_response({
            "reviews": serializer.data,
            "total_comments": total_reviews,
            "rating_distribution": rating_distribution,
            "message": "No reviews found." if total_reviews == 0 else ""
        })
class AllCoursesReviewsAPIView(APIView):

    def get(self, request, *args, **kwargs):
        search = request.query_params.get("search", "").strip()
        rating_filter = request.query_params.get("rating")

        # Get all reviews from active paid courses that have reviews
        reviews = StudentReviews.objects.filter(
            course__is_active=True
        ).exclude(
            course__course_type='free'
        ).select_related('course')

        # Apply search filter
        if search:
            reviews = reviews.filter(
                Q(content__icontains=search) |
                Q(reviewer_name__icontains=search)
            )

        # Apply rating filter (ignore 1 & 2)
        if rating_filter:
            try:
                rating_filter_int = int(rating_filter)
                if rating_filter_int > 2:
                    reviews = reviews.filter(rating=rating_filter_int)
                else:
                    reviews = StudentReviews.objects.none()
            except ValueError:
                pass

        # Annotate text presence and order by rating (5* first), then text presence, then latest
        reviews = reviews.annotate(
            has_text=Case(
                When(Q(content__isnull=True) | Q(content__exact=""), then=Value(0)),
                default=Value(1),
                output_field=IntegerField()
            )
        ).order_by("-rating", "-has_text", "-created")  # 5* first, then with text, then latest

        # Get first 8 unique course reviews (prioritizing 5* and latest)
        seen_courses = set()
        unique_reviews = []
        remaining_reviews = []
        
        for review in reviews:
            if len(unique_reviews) < 8 and review.course_id not in seen_courses:
                unique_reviews.append(review)
                seen_courses.add(review.course_id)
            else:
                remaining_reviews.append(review)
        
        # Combine: first 8 unique, then the rest
        ordered_reviews = unique_reviews + remaining_reviews
        
        total_reviews = len(ordered_reviews)

        # Manual pagination
        page = int(request.query_params.get('page', 1))
        page_size = 10
        start_index = (page - 1) * page_size
        end_index = start_index + page_size
        
        paginated_reviews = ordered_reviews[start_index:end_index]
        
        # Serialize with course information
        serializer = StudentReviewsSerializer(paginated_reviews, many=True)
        
        # Add course information to each review
        reviews_data = []
        for i, review_data in enumerate(serializer.data):
            review_obj = paginated_reviews[i]
            reviews_data.append({
                **review_data,
                "course_id": review_obj.course.id,
                "course_title": review_obj.course.title
            })

        # Calculate overall rating distribution across ALL paid courses
        all_reviews = StudentReviews.objects.filter(
            course__is_active=True
        ).exclude(
            course__course_type='free'
        )
        total_all_reviews = all_reviews.count()
        rating_counts = all_reviews.values('rating').annotate(count=Count('id'))

        rating_distribution = []
        for star in range(5, 0, -1):
            if star in [1, 2]:
                percentage = 0
            else:
                count = next(
                    (item['count'] for item in rating_counts if int(item['rating']) == star), 0
                )
                percentage = round((count / total_all_reviews) * 100) if total_all_reviews > 0 else 0
            rating_distribution.append({"stars": star, "percentage": percentage})

        # Calculate pagination metadata
        total_pages = (total_reviews + page_size - 1) // page_size
        has_next = page < total_pages
        has_previous = page > 1
        
        # Build next and previous URLs
        next_url = None
        previous_url = None
        if has_next:
            next_url = request.build_absolute_uri(f"?page={page + 1}")
            if search:
                next_url += f"&search={search}"
            if rating_filter:
                next_url += f"&rating={rating_filter}"
        
        if has_previous:
            previous_url = request.build_absolute_uri(f"?page={page - 1}")
            if search:
                previous_url += f"&search={search}"
            if rating_filter:
                previous_url += f"&rating={rating_filter}"

        return Response({
            "count": total_reviews,
            "next": next_url,
            "previous": previous_url,
            "results": {
                "reviews": reviews_data,
                "total_comments": total_reviews,
                "rating_distribution": rating_distribution,
                "message": "No reviews found." if total_reviews == 0 else ""
            }
        })
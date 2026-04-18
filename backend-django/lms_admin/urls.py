from django.urls import path
from . import views


urlpatterns = [
    # path('', views.lms_admin, name='lms_admin'),
    path('login/', views.lms_login, name='lms_login'),
    path('logout/', views.lms_logout, name='lms_logout'),
    path('', views.lms_admin, name='lms_admin'),
    path('courses/', views.all_courses, name='admin_all_courses'),
    path('courses/add/', views.add_new_course, name='add_new_course'),
    path('courses/edit/<int:pk>/', views.edit_course, name='edit_course'),
    path('courses/delete/<int:pk>/', views.delete_course, name='delete_course'),
    path('courses/edit/<int:pk>/curriculum/', views.edit_course_curriculum, name='edit_course_curriculum'),
    path('courses/add/section/', views.add_curriculum_section, name='add_curriculum_section'),
    path('courses/edit/section/<int:pk>/<int:course_id>/', views.edit_curriculum_section, name='edit_curriculum_section'),
    path('courses/delete/section/<int:pk>/<int:course_id>/', views.delete_curriculum_section, name='delete_curriculum_section'),
    path('update_section_order/', views.update_section_order, name='update_section_order'),
    path('normalize_lesson_order/<int:course_id>/', views.normalize_lesson_order_view, name='normalize_lesson_order'),
    path('courses/add/lesson/', views.add_curriculum_lesson, name='add_curriculum_lesson'),
    path('courses/edit/lesson/<int:pk>/<int:section_id>/', views.edit_curriculum_lesson, name='edit_curriculum_lesson'),
    path('courses/delete/lesson/<int:pk>/<int:section_id>/', views.delete_curriculum_lesson, name='delete_curriculum_lesson'),

    path('fetch-youtube-data/', views.fetch_youtube_data, name='fetch_youtube_data'),

    # Students
    path('students/', views.all_students, name='all_students'),
    path('send-message/', views.send_message_to_student, name='send_message_to_student'),

    path('email/', views.email, name='email-automation'),
    path('abondoned/', views.abon_doned, name='abondoned'),
    path('sending-time/', views.sending_times, name='sending-time'),
    path('email-templates/', views.email_templates, name='email-templates'),
    path('workflows/', views.workflows, name='workflows'),
    path('enroll/course/', views.course_enroll, name='course_enroll'),
    path('enroll/subscription/', views.subscription_enroll, name='subscription_enroll'),
    path('get-available-courses/', views.get_available_courses, name='get_available_courses'),
]
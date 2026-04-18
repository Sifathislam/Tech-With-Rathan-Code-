from django.urls import path
from courses import views as CourseViews
from users import views as UserViews
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from . import views
from carts import views as CartViews
from orders import views as OrderViews
from instructors import views as InstructorsViews
from  emails import views as EmailViews
from lms_admin.views import ClientReviewListView
from emails  import tasks  as taskpy
from live_course import views as LiveClassViews
# done 
urlpatterns = [
    # Course 
    path('courses/', CourseViews.CourseList.as_view(), name='course_list'),
    path('courses/<slug:slug>/', CourseViews.CourseDetail.as_view(), name='course_detail'),
    path('course-complete/<slug:slug>/<int:course_id>/', CourseViews.CourseCompleteView.as_view(), name='course_Complete'),
    path('course-restart/<slug:slug>/<int:course_id>/', CourseViews.CourseRestartView.as_view(), name='course_restart'),
    path('coupon/', CourseViews.ApplyCouponView.as_view(), name='apply-coupon'),
    path('certificates/', CourseViews.UserCertificateAPIView.as_view(), name='user-certificates'),
    path('create/certificates/', CourseViews.CourseCertificateCreateAPIView.as_view(), name='create-certificates'),
    path('contact/', CourseViews.ContactMessageView.as_view(), name='contact'),
    path('client-reviews/', ClientReviewListView.as_view(), name='client-review-list'),
    
    # lesson 
    path('complete-lesson/', CourseViews.LessonCompleteView.as_view(),name='course_complete'),
    
    # Reviews
    path("udemy/taught-courses/", CourseViews.UdemyTaughtCoursesAPIView.as_view(), name="udemy-taught-courses"),
    path("udemy/reviews/", CourseViews.UdemyCourseReviewsAPIView.as_view(), name="udemy-course-reviews"),
    path("reviews/", CourseViews.CourseReviewsAPIView.as_view(), name="course-reviews"),
    path("reviews-subscription-page/", CourseViews.AllCoursesReviewsAPIView.as_view(), name="course-reviews"),
    
    # Registration
    # path('register/', UserViews.register, name='register'),
    path('register/', UserViews.registerView.as_view(), name='register'),
    path('activate/<uidb64>/<token>/', UserViews.activate, name='activate'),
    path("verify-recaptcha/", UserViews.VerifyRecaptchaAPIView.as_view(), name="verify-recaptcha"),

     path('rest-auth/google/', UserViews.GoogleLogin.as_view(), name='google_login'),

    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', UserViews.LogoutView.as_view(), name='logout'),

    # * User Foget Password APIs 
    path('forget-password-request/', UserViews.ForgetPasswordAPIView.as_view(), name='forget_password_request'),
    path('resetpassword_validate/<uidb64>/<token>/', UserViews.resetpassword_validate, name='resetpassword_validate'),
    path('reset-password/', UserViews.ResetPasswordAPIView.as_view(), name='reset_password'),
    path("save-ip/",  UserViews.SaveUserIPAPIView.as_view(), name="save-ip"),

    path('carts/', CartViews.CartListView.as_view(), name='cart_list'),
    path('carts/<int:pk>/', CartViews.CartDetailView.as_view(), name='cart_detail'),
    path('cart-items/', CartViews.CartItemListCreateView.as_view(), name='car_item_list'),
    path('cart-items/<int:pk>/', CartViews.CartItemDetailView.as_view(), name='cart_item_detail'),

    path('add-to-cart/', CartViews.add_to_cart, name='add_to_cart'),
    # path('cart-count/', CartViews.cart_count, name='cart_count'),

    path('get-cart-items/<str:cart_id>/', CartViews.get_cart_items, name='get_cart_items'),
    path('calculate-total/', CartViews.calculate_total, name='calculate_total'),

    path('create-order/', OrderViews.OrderCreateView.as_view(), name='create_order'),

    path('fetchCountries/', views.fetchCountries, name='fetchCountries'),
    path('fetchStates/<str:country_name>/', views.fetchStates, name='fetchStates'),

    # path('api/initiate-rzp-payment/', views.initiate_rzp_payment, name='initiate_rzp_payment'),
    path('user-details/', UserViews.UserDetailsView.as_view(), name='user_details'),
    path('edit-user-details/', UserViews.EditUserDetailsView.as_view(), name='user_details'),
    path('payments/update/', OrderViews.PaymentUpdateView.as_view(), name='payment_update'),
    path('orders/<int:order_no>/', OrderViews.get_order_items, name='get_order_items'),
    path('order-history/<int:user_id>/', OrderViews.UserOrderList.as_view(), name='order_history'),

    path('student/courses/<int:user_id>/', OrderViews.UserEnrollmentsList.as_view(), name='user-enrollments'),
    path('check-enrollment/<int:course_id>/', OrderViews.CheckEnrollmentView.as_view(), name='check-enrollment'),
    path('free-enroll/<int:course_id>/', OrderViews.FreeCourseEnrollmentView.as_view(), name='free-enrollment'),

    # Instructor 
    path('instructor-detail/', InstructorsViews.InstructorDetailView.as_view(), name='instructor-detail'),


    # Subscription section 
    path('membership-plan/', OrderViews.SubscriptionPlanListView.as_view(), name='membership-plan'),
    path('membership-subscription-api/', OrderViews.SubscriptionCreationAPIView.as_view(), name='subscription_api'),
    path("subscription/stripe/webhook/", OrderViews.SubscriptionStripeWebhookView.as_view(), name="subscription-stripe-webhook"),
    path('subscription/course/', OrderViews.UserSubscriptionCoursesView.as_view(), name='subscription-course'),
    path('subscription-history/', OrderViews.SubscriptionHistoryView.as_view(), name='subscription-history'),
    path('cancel-subscription/', OrderViews.CancelSubscriptionAPIView.as_view(), name='cancel-subscription'),
    path('user/subscription-detail/', OrderViews.SubscriptionDetailView.as_view(), name='user-subscription-detail'),
    path('user/subscription_finder/', OrderViews.SubscriptionActivationFinder.as_view(), name='subscription_activate_finder'), 
    path('subscription-lifetime/', OrderViews.LifeTimeSubscription.as_view(), name='subscription-lifetime'),
    path('update-lifetime-subscription/', OrderViews.UpdateLifetimeSubscription.as_view(), name='update-lifetime-subscription'),

    

    path("razorpay-subscription-verify/",OrderViews.RazorpaySubscriptionVerifyAPIView.as_view(), name="razorpay_subscription_verify"),
    path("razorpay-webhook/", OrderViews.RazorpayWebhookAPIView.as_view(), name="razorpay_webhook"),

    # path('test_customer_api/', OrderViews.call_customer_create, name='cusomer_creater'),



    # Emails section 
    path("emails/add-delay-time/", EmailViews.add_delay_time, name="add_delay_time"),
    path("emails/get-all-delay-times/",EmailViews.get_all_delay_times, name="get_all_delay_times"),
    path('emails/delay-times/edit/<int:pk>/', EmailViews.edit_delay_time, name='edit_delay_time'),
    path('emails/delay-times/delete/<int:pk>/', EmailViews.delete_delay_time, name='delete_delay_time'),
    path("emails/get-time-choices/", EmailViews.get_time_choices, name="get_time_choices"),


    path("emails/create-abandoned-email/", EmailViews.create_abandoned_cart_email, name="create_abandoned_cart_email"),
    path("emails/abandoned-emails/", EmailViews.get_abandoned_cart_emails, name="get_abandoned_cart_emails"),
    path("emails/delete-abandoned-emails/", EmailViews.delete_abandoned_cart_email, name="delete_abandoned_cart_emails"),

    path('emails/workflow-stats/', EmailViews.get_workflow_statistics, name='get_workflow_statistics'),



    path('emails/email-templates/', EmailViews.list_email_templates, name='list_email_templates'),
    path('emails/email-templates/create/', EmailViews.create_email_template, name='create_email_template'),
    path('emails/email-templates/<int:template_id>/', EmailViews.get_email_template, name='get_email_template'),
    path('emails/email-templates/<int:template_id>/update/', EmailViews.update_email_template, name='update_email_template'),
    path('emails/email-templates/<int:template_id>/delete/', EmailViews.delete_email_template, name='delete_email_template'),


    # Workflow 
    path('emails/workflow-all/', EmailViews.get_all_workflow, name='get_all_workflow'),
    
    # New visual workflow URLs
    path('emails/visual-workflow/create/', EmailViews.create_visual_workflow, name='create_visual_workflow'),
    path('emails/visual-workflow/<int:workflow_id>/update/', EmailViews.update_visual_workflow, name='update_visual_workflow'),
    path('emails/workflow/<int:workflow_id>/delete/', EmailViews.delete_workflow, name='delete_workflow'),

    # Bulk Email 
    # Dashboard
    path('bulk-email/dashboard/', EmailViews.dashboard_view, name='email_dashboard'),
    
    # SMTP Configuration
    path('smtp-configs/', EmailViews.smtp_config_list, name='smtp_config_list'),
    path('smtp-configs/create/', EmailViews.smtp_config_create, name='smtp_config_create'),
    path('smtp-configs/<int:pk>/', EmailViews.smtp_config_detail, name='smtp_config_detail'),
    path('smtp-configs/<int:pk>/update/', EmailViews.smtp_config_update, name='smtp_config_update'),
    path('smtp-configs/<int:pk>/delete/', EmailViews.smtp_config_delete, name='smtp_config_delete'),
    path('smtp-configs/<int:pk>/test/', EmailViews.smtp_config_test, name='smtp_config_test'),
    path('smtp-configs/active/', EmailViews.smtp_config_active, name='smtp_config_active'),
    
    # Email Campaigns
    path('campaigns/', EmailViews.campaign_list, name='campaign_list'),
    path('campaigns/create/', EmailViews.campaign_create, name='campaign_create'),
    path('campaigns/<int:pk>/', EmailViews.campaign_detail, name='campaign_detail'),
    path('campaigns/<int:pk>/update/', EmailViews.campaign_update, name='campaign_update'),
    path('campaigns/<int:pk>/delete/', EmailViews.campaign_delete, name='campaign_delete'),
    path('campaigns/<int:pk>/pause/', EmailViews.campaign_pause, name='campaign_pause'),
    path('campaigns/<int:pk>/resume/', EmailViews.campaign_resume, name='campaign_resume'),
    path('campaigns/<int:pk>/retry-failed/', EmailViews.campaign_retry_failed, name='campaign_retry_failed'),
    path('campaigns/<int:pk>/stats/', EmailViews.campaign_stats, name='campaign_stats'),
    path('campaigns/dashboard-stats/', EmailViews.dashboard_stats, name='dashboard_stats'),
    
    # Email Logs
    path('email-logs/', EmailViews.email_logs_list, name='email_logs_list'),
    path('email-logs/<int:pk>/', EmailViews.email_log_detail, name='email_log_detail'),
    
    # Email Templates
    path('templates/', EmailViews.template_list, name='template_list'),
    path('templates/create/', EmailViews.template_create, name='template_create'),
    path('templates/<int:pk>/', EmailViews.template_detail, name='template_detail'),
    path('templates/<int:pk>/update/', EmailViews.template_update, name='template_update'),
    path('templates/<int:pk>/delete/', EmailViews.template_delete, name='template_delete'),
    path('templates/active/', EmailViews.template_active, name='template_active'),
    
    # Batches
    path('get-batch/', EmailViews.get_batch, name='get_batch'),
    
    # Tracking
    path('track/open/<uuid:tracking_id>/', EmailViews.track_email_open, name='track_email_open'),
    path('track/click/<uuid:tracking_id>/', EmailViews.track_email_click, name='track_email_click'),
    # Live Class Url section 
    path("live-classes/", LiveClassViews.LiveClassListAPIView.as_view(), name="live-class-list"),
    path('live-classes/order/create/', LiveClassViews.LiveClassOrderView.as_view(), name='create-order'),
    path('live-classes/payment/verify/', LiveClassViews.PaymentVerificationView.as_view(), name='verify-payment'),
    path('live-classes/coupon/', LiveClassViews.ApplyLiveClassCouponView.as_view(), name='live-class-coupon'),
    path('live-classes/payment/failure/', LiveClassViews.PaymentFailureView.as_view(), name='payment-failure'),
    path('live-classes/enrolled-classes/', LiveClassViews.EnrolledClassesView.as_view(), name='enrolled-classes'),
    path('live-classes/order-history/', LiveClassViews.OrderHistoryView.as_view(), name='order-history'),
    path('live-classes/curriculum/<int:live_class_id>/', LiveClassViews.LiveClassCurriculumAPIView.as_view(), name='liveclass-curriculum'),
    path('live-classes/promise-steps/', LiveClassViews.PromiseStepListAPIView.as_view(), name='promise-steps-api'),
    path('live-classes/lessons/all/', LiveClassViews.GetAllLessonsAPIView.as_view(), name='get_all_lessons'),
    path('live-classes/lessons/upcoming/', LiveClassViews.GetUpcomingLessonsAPIView.as_view(), name='get_upcoming_lessons'),
    path('live-classes/lessons/recording/<slug:slug>/', LiveClassViews.GetLessonRecordingAPIView.as_view(), name='lesson-recording'),
    path('live-classes/assignments/<int:assignment_id>/', LiveClassViews.GetAssignmentDetailAPIView.as_view()),
    path('live-classes/assignments/<int:assignment_id>/submit/', LiveClassViews.SubmitAssignmentAPIView.as_view()),
    path('live-classes/reviews/', LiveClassViews.StudentReviewWithPhotoView.as_view()),
    
    
    
    path('razorpay/plan_detail_view/', OrderViews.plan_detail_view),
    
    
]
from rest_framework.generics import ListAPIView
from .models import LiveClass,Payment,PromiseStep,RecordedClass,AssignmentSubmission,Assignment,StudentReview
from .serializers import LiveClassSerializer,ApplyLiveClassCouponSerializer,StudentReviewSerializer, EnrolledClassSerializer,OrderHistorySerializer,LiveClassCurriculumSerializer, PromiseStepSerializer,StudentLiveClassLessonSerializer,BatchInfoSerializer,LessonResourceSerializer,AssignmentSerializer,AssignmentSubmissionSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from api.razorpay_integration import initiate_payment
from django.db import transaction
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from .models import (
    LiveClass, Batch, Addon, LiveClassOrder, 
    LiveClassCountryWisePrice, AddonCountryWisePrice,
    LiveClassEnrollment, EnrollmentStatus, Payment,
    PaymentMethod, PaymentStatus, LiveClassCoupon, Curriculum,StudentLiveClassLesson,StudentLiveClass
)
from django.contrib.auth import get_user_model
import stripe
from django.conf import settings
from users.models import UserIPAddress
from .utils import calculate_total, get_country_code,generate_order_number
from .email_utils import (
    send_payment_success_email,
    send_enrollment_confirmation_email,
    send_payment_failed_email, 
    send_admin_enrollment_success_email,
    send_admin_enrollment_failed_email
)
from decimal import Decimal
from django.utils.timezone import now
from .payments_configuration import verify_razorpay_payment, verify_stripe_payment
from django.db.models import Prefetch
from .models import PromiseOption,PromiseStep
from collections import defaultdict
from rest_framework.parsers import MultiPartParser, FormParser
from django.utils import timezone
from rest_framework.permissions import AllowAny

User = get_user_model()
stripe.api_key = settings.STRIPE_SECRET_KEY


class LiveClassListAPIView(APIView):
    serializer_class = LiveClassSerializer

    def get(self, request):
        latest_class = LiveClass.objects.prefetch_related("batches").order_by("-created_at").first()
        if not latest_class:
            return Response({"detail": "No active live class found."}, status=status.HTTP_404_NOT_FOUND)

        serializer = self.serializer_class(latest_class, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class LiveClassOrderView(APIView):
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request):
        data = request.data
        print(data)
        
        # Validate required fields
        required = ['live_class_id', 'batch_id', 'payment_method', 'ip','promise_option_id']
        if not all(data.get(field) for field in required):
            print("issue is here 65")
            return Response(
                {"error": "live_class_id, batch_id, payment_method, and ip are required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate payment method
        payment_method = data['payment_method'].lower()
        if payment_method not in [choice[0] for choice in PaymentMethod.choices]:
            print("issue is here 73")
            return Response(
                {"error": f"Invalid payment method. Choose from: {', '.join([choice[0] for choice in PaymentMethod.choices])}"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            # Get objects
            user = request.user
            live_class = LiveClass.objects.get(id=data['live_class_id'], active=True)
            batch = Batch.objects.get(id=data['batch_id'], live_class=live_class, active=True)
            ip = data['ip']
            ip_data = UserIPAddress.objects.filter(ip_address=ip).order_by('-created_at').first()
            print(ip_data)
            promise_option_id = data.get('promise_option_id')
            try:
                promise_option = PromiseOption.objects.get(id=promise_option_id)
            except PromiseOption.DoesNotExist:
                print("issue is here 90")
                return Response(
                    {"error": "Invalid promise option selected"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Handle coupon validation with proper error handling
            discount_percentage = 0
            coupon_code = data.get('coupon_code')
            
            if coupon_code:
                try:
                    coupon = LiveClassCoupon.objects.get(code=coupon_code)
                    discount_percentage = coupon.discount_percentage
                    print("discount percentage ==>", discount_percentage)
                except LiveClassCoupon.DoesNotExist:
                    print("issue is here 105")
                    return Response(
                        {"error": "Invalid or expired coupon code"},
                        status=status.HTTP_400_BAD_REQUEST
                    )

            # Validate batch hasn't started
            # if batch.start_date < timezone.now().date():
            #     print("issue is here 112")
            #     return Response(
            #         {"error": "Cannot enroll in a batch that has already started"},
            #         status=status.HTTP_400_BAD_REQUEST
            #     )
            
            # Get addons
            addon_ids = data.get('addon', [])
            addons = list(Addon.objects.filter(id__in=addon_ids, active=True))
            
            if len(addons) != len(addon_ids):
                print("issue is here  122")
                return Response(
                    {"error": "One or more addons are invalid or inactive"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get country code and calculate total
            country_code = "IN" if (ip_data and getattr(ip_data, 'country_code', None) == "IN") else "US"
            total_amount = calculate_total(live_class, batch, addons, country_code, discount_percentage)
            print(total_amount)
            # Create order
            order = LiveClassOrder.objects.create(
                user=user,
                live_class=live_class,
                batch=batch,
                promise_option=promise_option,  
                total=total_amount,
                is_paid=False,
                order_number=generate_order_number()
            )
            order.addons.set(addons)
            
            # Create enrollment
            enrollment = LiveClassEnrollment.objects.create(
                user=user,
                live_class=live_class,
                batch=batch,
                order=order,
                status=EnrollmentStatus.PENDING
            )
            enrollment.addons.set(addons)
            
            # Get price breakdown for price_info
            price = LiveClassCountryWisePrice.objects.filter(
                live_class=live_class,
                country_code=country_code
            ).first()

            if not price:
                raise ValueError(f"Price not configured for country: {country_code}")

            base_amount = (
                price.weekend_amount if batch.batch_type == "weekend" else price.weekday_amount
            )

            addon_prices = AddonCountryWisePrice.objects.filter(
                addon__in=addons,
                country_code=country_code
            )
            addon_total = sum(p.amount for p in addon_prices)
            subtotal = base_amount + addon_total
            
            discount_amount = 0
            if discount_percentage > 0:
                discount_amount = (Decimal(discount_percentage) / Decimal(100)) * subtotal
                
            price_info = {
                "live_class_base_price": float(base_amount),
                "addon_total": float(addon_total),
                "subtotal": float(subtotal),
                "discount_percentage": int(discount_percentage),
                "discount_amount": round(float(discount_amount), 2),
                "total": float(total_amount),
                "currency": "INR" if (ip_data and getattr(ip_data, 'country_code', None) == "IN") else "USD"

            }
            
            # Create initial payment record
            payment = Payment.objects.create(
                order=order,
                payment_method=payment_method,
                amount=total_amount,
                status=PaymentStatus.PENDING,
                price_info=price_info
            )
            
            if payment_method == "stripe":
                line_items = [{
                    'price_data': {
                        'currency': "inr" if (ip_data and getattr(ip_data, 'country_code', None) == "IN") else "usd",
                        'product_data': {
                            'name': live_class.title,
                        },
                        'unit_amount': int(total_amount * 100),
                    },
                    'quantity': 1,
                }]
                
                customer = stripe.Customer.create(
                    email=request.user.email,
                    name=request.user.get_full_name() if hasattr(request.user, 'get_full_name') else request.user.username,
                )

                checkout_session = stripe.checkout.Session.create(
                    payment_method_types=['card'],
                    line_items=line_items,
                    mode='payment',
                    success_url=f"{settings.SITE_FRONTEND_URL}django-live/enroll/success?session_id={{CHECKOUT_SESSION_ID}}",
                    cancel_url=f"{settings.SITE_FRONTEND_URL}django-live/enroll/failed?session_id={{CHECKOUT_SESSION_ID}}",
                    metadata={
                        "order_number": order.order_number,
                        "user_id": user.id
                    },
                    customer=customer.id, 
                )
                
                return Response({
                    "success": True,
                    "message": "Order created successfully. Please complete payment.",
                    "order_id": order.order_number,
                    "total": str(order.total),
                    "enrollment_id": enrollment.id,
                    "status": enrollment.status,
                    "payment_id": payment.id,
                    'stripe_session_id': checkout_session.id,
                }, status=status.HTTP_201_CREATED)
                
            elif payment_method == "razorpay":
                rzp_order = initiate_payment(
                    total_amount,
                    "INR" if (ip_data and getattr(ip_data, 'country_code', None) == "IN") else "USD"
                )
                 
                return Response({
                    "success": True,
                    "message": "Order created successfully. Please complete payment.",
                    "order_id": order.order_number,
                    "total": str(order.total),
                    "enrollment_id": enrollment.id,
                    "status": enrollment.status,
                    "payment_id": payment.id,
                    'rzp_order': rzp_order,
                }, status=status.HTTP_201_CREATED)
            
            return Response({
                "success": True,
                "message": "Order created successfully",
                "order_id": order.order_number,
                "total": str(order.total),
                "enrollment_id": enrollment.id,
                "status": enrollment.status,
                "payment_id": payment.id,
            }, status=status.HTTP_201_CREATED)
            
        except (User.DoesNotExist, LiveClass.DoesNotExist, Batch.DoesNotExist):
            return Response(
                {"error": "Invalid user, live class, or batch ID"},
                status=status.HTTP_404_NOT_FOUND
            )
        except ValueError as e:
            print("value error of 400", e)
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            print(e)
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class PaymentVerificationView(APIView):
    """Verify and confirm payment from Stripe/Razorpay"""
    permission_classes = [IsAuthenticated]
   
    @transaction.atomic
    def post(self, request):
        data = request.data
        payment_method = data.get('payment_method', '').lower()
        ip = data.get('ip', '')
        ip_data = UserIPAddress.objects.filter(ip_address=ip).order_by('-created_at').first()
        print("line 278", ip_data)
        
        if not payment_method:
            return Response(
                {"error": "payment_method is required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            # Verify payment based on method
            if payment_method == 'stripe':
                session_id = data.get('session_id')
                if not session_id:
                    return Response(
                        {"error": "session_id is required for Stripe"},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                
                verification = verify_stripe_payment(session_id)
                
            elif payment_method == 'razorpay':
                required = ['razorpay_payment_id', 'razorpay_order_id', 'razorpay_signature']
                if not all(data.get(field) for field in required):
                    return Response(
                        {"error": "razorpay_payment_id, razorpay_order_id, and razorpay_signature are required"},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                
                verification = verify_razorpay_payment(
                    data['razorpay_payment_id'],
                    data['razorpay_order_id'],
                    data['razorpay_signature']
                )
            else:
                return Response(
                    {"error": "Invalid payment method. Use 'stripe' or 'razorpay'"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            print("verification ==>", verification)
            
            # Get order details FIRST (before checking verification success)
            order_id = verification.get('order_id')
            if not order_id:
                return Response(
                    {"error": "Order ID not found in payment verification"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            order = LiveClassOrder.objects.select_related('user', 'live_class', 'batch').get(order_number=order_id)
            payment = Payment.objects.get(order=order, payment_method=payment_method)
            enrollment = LiveClassEnrollment.objects.get(order=order)
            
            transaction_id = verification.get('transaction_id', 'N/A')
            amount_paid = verification.get('amount', order.total)
            print("ipdata", ip_data)
            currency_symbol = '₹' if (ip_data and getattr(ip_data, 'country_code', None) == "IN") else '$'

            
            # NOW check verification result (with all variables defined)
            if not verification.get('success'):
                # Update payment status to failed
                payment.status = PaymentStatus.FAILED
                payment.transaction_id = transaction_id
                payment.save()
                
                # Send payment failed email
                try:
                    send_payment_failed_email(
                        user=order.user,
                        order=order,
                        live_class=order.live_class,
                        amount=str(amount_paid),
                        currency=currency_symbol,
                        transaction_id=transaction_id
                    )
                except Exception as e:
                    print(f"Failed to send payment failed email: {str(e)}")
                print(verification)
                
                # Send admin failed email
                try:
                    send_admin_enrollment_failed_email(
                        user=order.user,
                        order=order,
                        batch=order.batch,
                        live_class=order.live_class,
                        amount=str(amount_paid),
                        currency=currency_symbol,
                        transaction_id=transaction_id
                    )
                except Exception as e:
                    print(f"Failed to send admin failed email: {str(e)}")
                
                return Response(
                    {"error": verification.get('error', 'Payment verification failed')},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            print("verification  ===> ", verification)
            
            # Get order and payment
            order_id = verification.get('order_id')
            transaction_id = verification.get('transaction_id')
            amount_paid = round(verification.get("amount"),2)
            
            
            order = LiveClassOrder.objects.select_related('user', 'live_class', 'batch').get(order_number=order_id)
            payment = Payment.objects.get(order=order, payment_method=payment_method)
            enrollment = LiveClassEnrollment.objects.get(order=order)
            
            # Get addons from the order
            addons_data = []
            if order.addons.exists():
                for addon in order.addons.all():
                    addon_price = AddonCountryWisePrice.objects.filter(
                        addon=addon,
                        country_code="IN" if (ip_data and getattr(ip_data, 'country_code', None) == "IN") else 'US'
                    ).first()
                    
                    addons_data.append({
                        "id": addon.id,
                        "title": addon.title,
                        "description": addon.description,
                        "price": str(addon_price.amount) if addon_price else None,
                        "currency": addon_price.currency if addon_price else None
                    })
            
            user = request.user

            # Check if already processed
            if payment.status == PaymentStatus.SUCCESS:
                return Response({
                    "success": True,
                    "message": "Payment already confirmed",
                    "order_id": order.order_number,
                    "amount_paid": amount_paid,
                    "discount_amount":payment.price_info.get('discount_amount',0),
                    "discount_percentage":payment.price_info.get('discount_percentage',0),
                    'symbol': currency_symbol,
                    "enrollment_id": enrollment.id,
                    "status": enrollment.status,
                    "name": f"{user.first_name} {user.last_name}",
                    "email": user.email,
                    "live_class": {
                        "id": order.live_class.id,
                        "title": order.live_class.title
                    },
                    "batch": {
                        "id": order.batch.id,
                        "name": order.batch.name,
                        "start_date": order.batch.start_date
                    },
                    'addons': addons_data if addons_data else None
                }, status=status.HTTP_200_OK)
            
            # Update payment
            payment.transaction_id = transaction_id
            payment.status = PaymentStatus.SUCCESS
            payment.updated_at = timezone.now()
            payment.save()
            
            # Update order
            order.is_paid = True
            order.paid_at = timezone.now()
            order.save()
            
            # Send payment success email
            try:
                print("currcy symbol 445==>", currency_symbol)
                send_payment_success_email(
                    user=order.user,
                    order=order,
                    batch=order.batch,
                    live_class=order.live_class,
                    addons=addons_data,
                    amount=str(amount_paid),
                    currency=currency_symbol,
                    transaction_id=transaction_id,
                    payment=payment
                )
            except Exception as e:
                print(f"Failed to send payment success email: {str(e)}")
            
            # Activate enrollment
            enrollment.status = EnrollmentStatus.COMPLETED
            enrollment.enrolled_at = timezone.now()
            enrollment.save()
            
            # Send enrollment confirmation email
            try:
                send_enrollment_confirmation_email(
                    user=order.user,
                    enrollment=enrollment,
                    batch=order.batch,
                    live_class=order.live_class,
                    addons=addons_data,
                    amount=str(amount_paid),
                    currency=currency_symbol,
                    payment=payment,
                )
            except Exception as e:
                print(f"Failed to send enrollment confirmation email: {str(e)}")
            
            # Send admin enrollment success email
            try:
                send_admin_enrollment_success_email(
                    user=order.user,
                    order=order,
                    batch=order.batch,
                    live_class=order.live_class,
                    addons=addons_data,
                    amount=str(amount_paid),
                    currency=currency_symbol,
                    transaction_id=transaction_id,
                    payment=payment
                    
                )
            except Exception as e:
                print(f"Failed to send admin success email: {str(e)}")
            
            return Response({
                "success": True,
                "message": "Payment verified and enrollment activated successfully",
                "order_id": order.order_number,
                "amount_paid": amount_paid,
                "discount_amount":payment.price_info.get('discount_amount',0),
                "discount_percentage":payment.price_info.get('discount_percentage',0),
                'symbol': currency_symbol,
                "enrollment_id": enrollment.id,
                "status": enrollment.status,
                "enrolled_at": enrollment.enrolled_at,
                "name": f"{user.first_name} {user.last_name}",
                "email": user.email,
                "live_class": {
                    "id": order.live_class.id,
                    "title": order.live_class.title
                },
                "batch": {
                    "id": order.batch.id,
                    "name": order.batch.name,
                    "start_date": order.batch.start_date
                },
                'addons': addons_data if addons_data else None
            }, status=status.HTTP_200_OK)
            
        except LiveClassOrder.DoesNotExist:
            return Response(
                {"error": "Order not found"},
                status=status.HTTP_404_NOT_FOUND
            )
        except Payment.DoesNotExist:
            return Response(
                {"error": "Payment record not found"},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            print(f"Error in payment verification: {str(e)}")
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        


class ApplyLiveClassCouponView(APIView):
    def post(self, request):
        serializer = ApplyLiveClassCouponSerializer(data=request.data)
        if serializer.is_valid():
            coupon = serializer.validated_data['coupon']
            

            return Response({
                'message': f"Coupon applied successfully.You received a {coupon.discount_percentage}% discount.",
                "discount_percentage": coupon.discount_percentage
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    
    
# Add this new view to your views.py

class PaymentFailureView(APIView):
    """Handle payment failure notifications"""
    permission_classes = [IsAuthenticated]
   
    @transaction.atomic
    def post(self, request):
        data = request.data
        order_id = data.get('order_id')
        payment_method = data.get('payment_method', '').lower()
        transaction_id = data.get('transaction_id', 'N/A')
        ip = data.get('ip', '')
        
        if not order_id:
            return Response(
                {"error": "order_id is required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            order = LiveClassOrder.objects.select_related('user', 'live_class', 'batch').get(order_number=order_id)
            ip_data = UserIPAddress.objects.filter(ip_address=ip).order_by('-created_at').first()
            currency_symbol = '₹' if (ip_data and getattr(ip_data, 'country_code', None) == "IN") else '$'
            
            # Get or create payment record
            payment, created = Payment.objects.get_or_create(
                order=order,
                payment_method=payment_method,
                defaults={
                    'amount': order.total,
                    'status': PaymentStatus.FAILED,
                    'transaction_id': transaction_id
                }
            )
            
            # Update if already exists
            if not created:
                payment.status = PaymentStatus.FAILED
                payment.transaction_id = transaction_id
                payment.save()
            
            # Update enrollment status
            try:
                enrollment = LiveClassEnrollment.objects.get(order=order)
                enrollment.status = EnrollmentStatus.FAILED
                enrollment.save()
            except LiveClassEnrollment.DoesNotExist:
                pass
            
            # Send payment failed email
            try:
                send_payment_failed_email(
                    user=order.user,
                    order=order,
                    live_class=order.live_class,
                    amount=str(order.total),
                    currency=currency_symbol,
                    transaction_id=transaction_id
                )
            except Exception as e:
                print(f"Failed to send payment failed email: {str(e)}")
            
            # Send admin failed email
            try:
                send_admin_enrollment_failed_email(
                    user=order.user,
                    order=order,
                    batch=order.batch,
                    live_class=order.live_class,
                    amount=str(order.total),
                    currency=currency_symbol,
                    transaction_id=transaction_id
                )
            except Exception as e:
                print(f"Failed to send admin failed email: {str(e)}")
            
            return Response({
                "success": True,
                "message": "Payment failure recorded and notifications sent"
            }, status=status.HTTP_200_OK)
            
        except LiveClassOrder.DoesNotExist:
            return Response(
                {"error": "Order not found"},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            print(f"Error in payment failure handling: {str(e)}")
            return Response(
                {"error": f"An error occurred: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
            
            
class EnrolledClassesView(APIView):
    """
    API View to get all enrolled live classes for the authenticated user
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # Get all enrollments for the user with related data
            enrollments = LiveClassEnrollment.objects.filter(
                user=request.user, 
                status="completed"
            ).select_related(
                'live_class',
                'batch'
            ).prefetch_related(
                'addons'
            ).order_by('-created_at')
            print("print enrollment",enrollments)
            
            # Serialize the data
            serializer = EnrolledClassSerializer(enrollments, many=True)
            
            return Response({
                'success': True,
                'data': serializer.data,
                'count': enrollments.count()
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({
                'success': False,
                'message': 'Failed to fetch enrolled classes',
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OrderHistoryView(APIView):
    """
    API View to get all live class order history for the authenticated user
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # Get all paid orders for the user with related data
            orders = LiveClassOrder.objects.filter(
                user=request.user,
                is_paid=True  # Only show paid orders
            ).select_related(
                'live_class',
                'batch'
            ).prefetch_related(
                'addons',
                Prefetch(
                    'payments',
                    queryset=Payment.objects.order_by('-created_at')
                )
            ).order_by('-created_at')
            
            # Serialize the data
            serializer = OrderHistorySerializer(orders, many=True)
            
            return Response({
                'success': True,
                'data': serializer.data,
                'count': orders.count()
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({
                'success': False,
                'message': 'Failed to fetch order history',
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            
            
class LiveClassCurriculumAPIView(APIView):
    def get(self, request, live_class_id):
        curriculums = Curriculum.objects.filter(live_class_id=live_class_id).order_by('week_number')
        if not curriculums.exists():
            return Response(
                {"message": "No curriculum found for this live class."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = LiveClassCurriculumSerializer(curriculums, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    
    
class PromiseStepListAPIView(APIView):
    """
    API to fetch all promise steps with their options
    """
    def get(self, request, *args, **kwargs):
        steps = PromiseStep.objects.prefetch_related('options').all()
        serializer = PromiseStepSerializer(steps, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

class GetAllLessonsAPIView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        batch_id = request.query_params.get('batch_id')
        
        # Check user's enrollments
        enrollments = LiveClassEnrollment.objects.filter(
            user=user,
            status='completed'
        )
        
        if not enrollments.exists():
            return Response({
                'message': 'No active enrollments found',
                'data': []
            }, status=status.HTTP_200_OK)
        
        # Get batches from enrollments
        enrolled_batch_ids = enrollments.values_list('batch_id', flat=True)
        
        # Filter lessons based on enrollment
        lessons_query = StudentLiveClassLesson.objects.filter(
            student_live_class__batch_id__in=enrolled_batch_ids
        ).select_related(
            'student_live_class',
            'student_live_class__batch',
            'student_live_class__batch__live_class',
            'recorded_class'
        ).prefetch_related(
            'resources',  
            'assignments',
            'assignments__submissions'
        ).order_by(
            'student_live_class__week_number',
            'class_start_time'
        )
        print(lessons_query)
        
        # Additional filter by batch_id if provided
        if batch_id:
            lessons_query = lessons_query.filter(student_live_class__batch_id=batch_id)
            
            if not enrollments.filter(batch_id=batch_id).exists():
                return Response({
                    'error': 'You are not enrolled in this batch'
                }, status=status.HTTP_403_FORBIDDEN)
        
        # Group lessons by batch and week
        batches_data = {}
        
        for lesson in lessons_query:
            batch = lesson.student_live_class.batch
            batch_id = batch.id
            week_number = lesson.student_live_class.week_number
            
            if batch_id not in batches_data:
                batches_data[batch_id] = {
                    'batch': batch,
                    'weeks': defaultdict(lambda: {
                        'week_number': '',
                        'week_title': '',
                        'days': defaultdict(list),
                        'assignments': {}
                    })
                }
            
            week_data = batches_data[batch_id]['weeks'][week_number]
            week_data['week_number'] = week_number
            week_data['week_title'] = lesson.student_live_class.title
            
            # Collect assignments for this week (avoid duplicates)
            for assignment in lesson.assignments.all():
                if assignment.id not in week_data['assignments']:
                    week_data['assignments'][assignment.id] = assignment
            
            # Group by date
            lesson_date = lesson.class_start_time.date()
            week_data['days'][lesson_date].append(lesson)
        
        # Format response
        response_data = []
        
        for batch_id, batch_info in batches_data.items():
            # Get order number for this batch
            order = LiveClassOrder.objects.filter(
                user=user,
                batch_id=batch_id,
                is_paid=True
            ).first()
            
            # Pass request context to serializer for user_addons
            batch_serializer = BatchInfoSerializer(
                batch_info['batch'],
                context={'request': request}
            )
            
            weeks = []
            for week_number, week_data in sorted(batch_info['weeks'].items()):
                days = []
                for date, lessons in sorted(week_data['days'].items()):
                    days.append({
                        'date': date.isoformat(),
                        'day_name': date.strftime('%A'),
                        'lessons': StudentLiveClassLessonSerializer(
                            lessons, 
                            many=True,
                            context={'request': request}
                        ).data
                    })
                
                # Serialize assignments for this week
                week_assignments = list(week_data['assignments'].values())
                assignments_data = []
                for assignment in week_assignments:
                    assignment_dict = AssignmentSerializer(assignment, context={'request': request}).data
                    user_submission = assignment.submissions.filter(student=request.user).first()
                    assignment_dict['user_submission'] = AssignmentSubmissionSerializer(
                        user_submission, context={'request': request}
                    ).data if user_submission else None
                    assignments_data.append(assignment_dict)
                
                weeks.append({
                    'week_number': week_data['week_number'],
                    'week_title': week_data['week_title'],
                    'days': days,
                    'assignments': assignments_data
                })
            
            response_data.append({
                'batch': batch_serializer.data,
                'order_number': order.order_number if order else None,
                'weeks': weeks
            })
        
        return Response({
            'message': 'Lessons retrieved successfully',
            'data': response_data
        }, status=status.HTTP_200_OK)
class GetUpcomingLessonsAPIView(APIView):

    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        batch_id = request.query_params.get('batch_id')
        
        # Check user's enrollments
        enrollments = LiveClassEnrollment.objects.filter(
            user=user,
            status='completed'
        )
        
        if not enrollments.exists():
            return Response({
                'message': 'No active enrollments found',
                'data': []
            }, status=status.HTTP_200_OK)
        
        # Get batches from enrollments
        enrolled_batch_ids = enrollments.values_list('batch_id', flat=True)
        
        # Get current datetime
        now = timezone.now()
        
        # First, try to get today's remaining lessons (including live ones)
        today_lessons = StudentLiveClassLesson.objects.filter(
            student_live_class__batch_id__in=enrolled_batch_ids,
            class_start_time__date=now.date(),
            class_end_time__gte=now  # Only future lessons today
        ).select_related(
            'student_live_class',
            'student_live_class__batch',
            'student_live_class__batch__live_class'
        ).order_by('class_start_time')
        
        # Additional filter by batch_id if provided
        if batch_id:
            today_lessons = today_lessons.filter(student_live_class__batch_id=batch_id)
            
            if not enrollments.filter(batch_id=batch_id).exists():
                return Response({
                    'error': 'You are not enrolled in this batch'
                }, status=status.HTTP_403_FORBIDDEN)
        
        # If no lessons today, get the next upcoming lessons
        if not today_lessons.exists():
            next_lessons = StudentLiveClassLesson.objects.filter(
                student_live_class__batch_id__in=enrolled_batch_ids,
                class_start_time__gt=now
            ).select_related(
                'student_live_class',
                'student_live_class__batch',
                'student_live_class__batch__live_class'
            ).order_by('class_start_time')
            
            if batch_id:
                next_lessons = next_lessons.filter(student_live_class__batch_id=batch_id)
            
            if not next_lessons.exists():
                return Response({
                    'message': 'No upcoming classes found',
                    'data': []
                }, status=status.HTTP_200_OK)
            
            # Get the earliest date from next lessons
            earliest_date = next_lessons.first().class_start_time.date()
            
            # Get all lessons on that earliest date
            upcoming_lessons = next_lessons.filter(
                class_start_time__date=earliest_date
            )
        else:
            upcoming_lessons = today_lessons
            earliest_date = now.date()
        
        # Group by batch and organize data similar to all lessons API
        batches_data = {}
        
        for lesson in upcoming_lessons:
            batch = lesson.student_live_class.batch
            current_batch_id = batch.id
            week_number = lesson.student_live_class.week_number
            
            if current_batch_id not in batches_data:
                batches_data[current_batch_id] = {
                    'batch': batch,
                    'lessons_by_week': defaultdict(list)
                }
            
            batches_data[current_batch_id]['lessons_by_week'][week_number].append(lesson)
        
        # Format response similar to all lessons API
        response_data = []
        
        for current_batch_id, batch_info in batches_data.items():
            batch_serializer = BatchInfoSerializer(batch_info['batch'])
            
            # Organize lessons by week
            weeks_data = []
            for week_number, lessons in sorted(batch_info['lessons_by_week'].items()):
                week_title = lessons[0].student_live_class.title if lessons else ''
                
                weeks_data.append({
                    'week_number': week_number,
                    'week_title': week_title,
                    'lessons': StudentLiveClassLessonSerializer(lessons, many=True).data
                })
            
            response_data.append({
                'batch': batch_serializer.data,
                'weeks': weeks_data,
                'total_lessons': sum(len(w['lessons']) for w in weeks_data)
            })
            
        return Response({
            'message': 'Upcoming lessons retrieved successfully',
            'date': earliest_date.isoformat(),
            'day': earliest_date.strftime('%A'),
            'is_today': earliest_date == now.date(),
            'data': response_data
        }, status=status.HTTP_200_OK)
        
class GetLessonRecordingAPIView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request, slug):
        try:
            lesson = StudentLiveClassLesson.objects.select_related(
                'recorded_class',
                'student_live_class__batch'
            ).prefetch_related(
                'resources',
                'assignments__submissions'
            ).get(slug=slug)
            
            # Check if user is enrolled
            enrollment = LiveClassEnrollment.objects.filter(
                user=request.user,
                batch=lesson.student_live_class.batch,
                status='completed'
            ).exists()
            
            if not enrollment:
                return Response({
                    'error': 'You are not enrolled in this batch'
                }, status=status.HTTP_403_FORBIDDEN)
            
            # Check if recording exists and is available
            if not hasattr(lesson, 'recorded_class') or not lesson.recorded_class.is_available:
                return Response({
                    'error': 'Recording not available'
                }, status=status.HTTP_404_NOT_FOUND)
            
            recording = lesson.recorded_class
            
            # Get assignments with user's submission status
            assignments_data = []
            for assignment in lesson.assignments.all():
                assignment_dict = AssignmentSerializer(assignment, context={'request': request}).data
                # Check if user has submitted
                user_submission = assignment.submissions.filter(student=request.user).first()
                assignment_dict['user_submission'] = AssignmentSubmissionSerializer(
                    user_submission, context={'request': request}
                ).data if user_submission else None
                assignments_data.append(assignment_dict)
            
            return Response({
                'id': recording.id,
                'class_name': recording.class_name,
                'video_url': recording.video_url,
                'duration_minutes': recording.duration_minutes,
                'uploaded_at': recording.uploaded_at,
                'is_available': recording.is_available,
                'resources': LessonResourceSerializer(
                    lesson.resources.all(), 
                    many=True, 
                    context={'request': request}
                ).data,
                'assignments': assignments_data,
            }, status=status.HTTP_200_OK)
            
        except StudentLiveClassLesson.DoesNotExist:
            return Response({
                'error': 'Lesson not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GetAssignmentDetailAPIView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request, assignment_id):
        try:
            assignment = Assignment.objects.select_related(
                'student_live_class_lesson__student_live_class__batch'
            ).prefetch_related('submissions').get(id=assignment_id)
            
            # Check enrollment
            enrollment = LiveClassEnrollment.objects.filter(
                user=request.user,
                batch=assignment.student_live_class_lesson.student_live_class.batch,
                status='completed'
            ).exists()
            
            if not enrollment:
                return Response({
                    'error': 'You are not enrolled in this batch'
                }, status=status.HTTP_403_FORBIDDEN)
            
            # Get user's submission if exists
            user_submission = assignment.submissions.filter(student=request.user).first()
            
            assignment_data = AssignmentSerializer(assignment, context={'request': request}).data
            assignment_data['user_submission'] = AssignmentSubmissionSerializer(
                user_submission, context={'request': request}
            ).data if user_submission else None
            
            return Response(assignment_data, status=status.HTTP_200_OK)
            
        except Assignment.DoesNotExist:
            return Response({
                'error': 'Assignment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class SubmitAssignmentAPIView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def post(self, request, assignment_id):
        try:
            assignment = Assignment.objects.select_related(
                'student_live_class_lesson__student_live_class__batch'
            ).get(id=assignment_id)
            
            # Check enrollment
            enrollment = LiveClassEnrollment.objects.filter(
                user=request.user,
                batch=assignment.student_live_class_lesson.student_live_class.batch,
                status='completed'
            ).exists()
            
            if not enrollment:
                return Response({
                    'error': 'You are not enrolled in this batch'
                }, status=status.HTTP_403_FORBIDDEN)
            
            # Check if already submitted
            existing_submission = AssignmentSubmission.objects.filter(
                assignment=assignment,
                student=request.user
            ).first()
            
            if existing_submission:
                return Response({
                    'error': 'You have already submitted this assignment'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create submission
            submission_file = request.FILES.get('submission_file')
            submission_text = request.data.get('submission_text', '')
            
            if not submission_file and not submission_text:
                return Response({
                    'error': 'Please provide either a file or text submission'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create the submission - signal will automatically trigger emails
            submission = AssignmentSubmission.objects.create(
                assignment=assignment,
                student=request.user,
                submission_file=submission_file,
                submission_text=submission_text,
                is_late=timezone.now() > assignment.due_date
            )
            
            return Response({
                'message': 'Assignment submitted successfully. Confirmation email has been sent.',
                'submission': AssignmentSubmissionSerializer(
                    submission, context={'request': request}
                ).data
            }, status=status.HTTP_201_CREATED)
            
        except Assignment.DoesNotExist:
            return Response({
                'error': 'Assignment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StudentReviewWithPhotoView(ListAPIView):
    serializer_class = StudentReviewSerializer
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_queryset(self):
        return StudentReview.objects.filter(photo__isnull=False).exclude(photo="")
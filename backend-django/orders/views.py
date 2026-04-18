from django.shortcuts import render
from rest_framework import generics, status
from emails.models import AbandonedCartEmail
from .models import Order, OrderItem, Enrollment, Payment, SubscriptionHistory,SubscriptionPlan,UserSubscription,CountryWiseSubscriptionPrice
from .serializers import OrderItemSerializer, OrderSerializer,EnrollmentSerializer,OrderListSerializer, SubscriptionPlanSerializer,SubscriptionHistorySerializer,UserSubscriptionSerializer
import uuid
from django.utils import timezone
from rest_framework.response import Response
from api.razorpay_integration import initiate_payment
from users.serializers import UserSerializer
from users.models import UserProfile, UserIPAddress
from courses.models import Course, Coupon
from courses.serializers import CourseSerializer
from rest_framework.views import APIView
from .utils import enroll_in_course, get_ord_items,customer_creator_razorpay,customer_creator_stripe,send_stripe_subscription_email,get_plan_info
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import login, authenticate
from rest_framework.decorators import api_view
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
import stripe
from django.conf import settings
from .utils import  send_order_success_emails,get_or_create_stripe_price,verify_razorpay_signature,create_user_subscription, send_free_course_enrollment_email,send_subscription_email
from django.core.exceptions import ObjectDoesNotExist
from users.models import User
from datetime import datetime, timedelta,timezone as dt_timezone
from rest_framework.status import HTTP_200_OK, HTTP_400_BAD_REQUEST
# from django.utils import timezone
from django.utils import timezone as django_timezone
import razorpay
from django.conf import settings   
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.db.models import F
import json
from courses.models import CountryWiseCoursePrice
from .tasks import process_razorpay_webhook
from lms_admin.utils import convert_currency
from decimal import Decimal
client = razorpay.Client(auth=(settings.RAZORPAY_API_KEY, settings.RAZORPAY_API_SECRET))

stripe.api_key = settings.STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET = settings.STRIPE_WEBHOOK_SECRET

class OrderCreateView(generics.CreateAPIView):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer
    
    def perform_create(self, serializer):
        serializer.save(order_status='Pending')
        return serializer.instance
    
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ip = request.query_params.get("ip") 


        new_user_created = False
        
        if not request.user.is_authenticated:
            user_data = request.data
            user_serializer = UserSerializer(data=user_data)
            user_serializer.is_valid(raise_exception=True)
            user = user_serializer.save()
            user.is_active = True
            user.save()
            serializer.validated_data['user'] = user

            # Login the user
            password = user_data.get('password')
            user = authenticate(request, email=user.email, password=password)
            if user is not None:
                login(request, user)
                refresh = RefreshToken.for_user(user)
                new_user_created = True
            

            # Assign all the cart items to the user

        else:
            user = request.user
            serializer.validated_data['user'] = request.user

        # Create or update the UserProfile
        user_profile, created = UserProfile.objects.get_or_create(user=user)
        user_profile.address_line_1 = request.data.get('address')
        user_profile.country = request.data.get('country')
        user_profile.state = request.data.get('state')
        user_profile.city = request.data.get('city')
        user_profile.pin_code = request.data.get('pin_code')
        user_profile.save()

        # Update the user's phone number 
        phone_number = request.data.get("phone_number")
        if phone_number:
            user.phone_number = phone_number
            user.save()
        
        order = self.perform_create(serializer)

        course_ids = request.data.getlist('courses')
        print("ids", course_ids)
        discount_percent = 0
        total = 0

        ip_obj = UserIPAddress.objects.filter(ip_address=ip).order_by('-created_at').first() if request else None
        country_code = ip_obj.country_code if ip_obj else None
        for course_id in course_ids:
            course = Course.objects.get(id=course_id)
            price_obj = None
            if country_code:
                price_obj = CountryWiseCoursePrice.objects.filter(
                    course=course, country_code=country_code
                ).first()

            order_item = OrderItem.objects.create(order=order, course=course, price=price_obj.amount if price_obj else course.sale_price)
            total += float(price_obj.amount if price_obj else course.sale_price)

        # Select payment method 
        coupon_code = request.data.get('coupon_code')
       
        if coupon_code:
            try:
                coupon = Coupon.objects.get(code=coupon_code)

                if coupon.is_valid():
               
                    discount_percent = coupon.discount_percentage
                else:
                    return Response({"error": "Coupon invalid or expired"}, status=status.HTTP_400_BAD_REQUEST)
            except Coupon.DoesNotExist:
                return Response({"error": "Coupon does not exist"}, status=status.HTTP_400_BAD_REQUEST)
        print("before apply the discount type of total", type(total))      
        if discount_percent > 0:
            total -= total * discount_percent / 100
            print("type of total", type(total))  

        payment_method = request.data.get('payment_method')
       
        if discount_percent == 100:
            order.total = total
            order.order_status = 'Completed'
            order.is_ordered = True
            order.coupon = coupon_code
            order.discount_percentage = discount_percent
            order.save()

            # Enroll user into the courses
            for course_id in course_ids:
                course = Course.objects.get(id=course_id)
                Enrollment.objects.create(user=order.user, course=course)
            
            courses = Course.objects.filter(id__in=course_ids)
            send_order_success_emails(order.user, order, courses,country_code if country_code=='IN' else 'US')

            custom_response_data = {
                'status': 'success',
                'message': f'Order completed with {discount_percent}% discount',
                'order': {
                    'order_id': order.pk,
                    'order_number': order.order_number,
                    'order_status': order.order_status,
                    'total': order.total,
                    'full_name': order.full_name,
                    'email': order.email,
                    'phone_number': order.phone_number,
                    'address': order.address,
                    'payment_method': "Full_Discount",
 
                },
            }

            if new_user_created:
                custom_response_data['tokens'] = {
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                }

            headers = self.get_success_headers(serializer.data)
            return Response(custom_response_data, status=status.HTTP_201_CREATED, headers=headers)
            

        if payment_method == 'RazorPay':
            if discount_percent and discount_percent > 0:
                order.discount_percentage = discount_percent
                order.coupon = coupon_code
                order.save()
            # Create razorpay order
            currency_code = price_obj.currency if price_obj else course.currency_code
            rzp_order = initiate_payment(total, currency_code)

            custom_response_data = {
                'status': 'success',
                'message': 'Order created successfully',
                'order': {
                    'order_id': order.pk,
                    'order_number': order.order_number,
                    'order_status': order.order_status,
                    'total': order.total,
                    'full_name': order.full_name,
                    'email': order.email,
                    'phone_number': order.phone_number,
                    'address': order.address,
                    'payment_method':payment_method,
                    'currency': currency_code,
                    },
                'rzp_order': rzp_order,
            }
            if new_user_created:
                custom_response_data['tokens'] = {
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                }
            headers = self.get_success_headers(serializer.data)
            return Response(custom_response_data, status=status.HTTP_201_CREATED, headers=headers)

        elif payment_method == 'Stripe':
            try:
                line_items = []
                for course_id in course_ids:
                    course = Course.objects.get(id=course_id)
                    price_obj = None
                    if country_code:
                        price_obj = CountryWiseCoursePrice.objects.filter(
                            course=course, country_code=country_code
                        ).first()

                    if price_obj:
                        base_price = float(price_obj.amount)
                        currency = price_obj.currency
                    else:
                        base_price = float(course.sale_price or course.regular_price)
                        currency = course.currency_code
                    # Apply discount if any
                    if discount_percent > 0:
                        discount_amount = base_price * discount_percent / 100
                        base_price -= discount_amount
                        order.coupon = coupon_code
                        order.discount_percentage = discount_percent
                        order.save()

                    unit_amount = int(base_price * 100)

                    line_items.append({
                        'price_data': {
                            'currency': currency,
                            'product_data': {
                                'name': course.title,
                            },
                            'unit_amount': unit_amount,
                        },
                        'quantity': 1,
                    })


                user_profile = UserProfile.objects.get(user=request.user)

                customer_address = {
                    "line1": order.address,
                    "line2": order.address,
                    "city": order.city,
                    "postal_code": order.pin_code,
                    "state": order.state,
                    "country": order.country,
                }
            
                customer = stripe.Customer.create(
                        email=request.user.email,
                        name=request.user.full_name(),
                        address=customer_address
                    )

                checkout_session = stripe.checkout.Session.create(
                    payment_method_types=['card'],
                    line_items=line_items,
                    mode='payment',
                    success_url=f"{settings.SITE_FRONTEND_URL}order/success/?session_id={{CHECKOUT_SESSION_ID}}&order_no={order.order_number}",
                    cancel_url=f"{settings.SITE_FRONTEND_URL}order/failure/?session_id={{CHECKOUT_SESSION_ID}}&order_id={order.order_number}",
                    metadata={
                        "order_number": order.order_number,
                        "user_id": request.user.id
                    },
                    # customer_email=request.user.email,  # Ensure customer's email is included
                    customer=customer.id, 
                )

                custom_response_data = {
                    'status': 'success',
                    'message': 'Stripe session created',
                    'stripe_session_id': checkout_session.id,
                    'order_number': order.order_number,
                    'order': {
                    'order_id': order.pk,
                    'order_number': order.order_number,
                    'order_status': order.order_status,
                    'total': order.total,
                    'full_name': order.full_name,
                    'email': order.email,
                    'phone_number': order.phone_number,
                    'address': order.address,
                    'payment_method':payment_method,
                    'currency': price_obj.currency if price_obj else course.currency_code,
                    },
                }

                if new_user_created:
                    custom_response_data['tokens'] = {
                        'refresh': str(refresh),
                        'access': str(refresh.access_token),
                    }
                
                headers = self.get_success_headers(serializer.data)
                return Response(custom_response_data, status=status.HTTP_201_CREATED, headers=headers)

            except Exception as e:
                print(e)
                return Response({"error": str(e)}, status=400)
        else:
            if new_user_created:
                custom_response_data['tokens'] = {
                        'refresh': str(refresh),
                        'access': str(refresh.access_token),
                    }
            custom_response_data = {
                'status': 'failed',
                'payment_method': 'Please select a payment method',
            }
            headers = self.get_success_headers(serializer.data)
            return Response(custom_response_data, status=status.HTTP_400_BAD_REQUEST, headers=headers)


    
class PaymentUpdateView(APIView):
    def post(self, request, *args, **kwargs):
        payment_method = request.data.get('payment_method')
        email = request.user.email
        AbandonedCartEmail.objects.filter(email=email, sending_reason='checkout').delete()
        latest_ip = UserIPAddress.objects.filter(user=request.user).order_by('-created_at').first() if request else None
        country_code = latest_ip.country_code if latest_ip else None

        if payment_method == 'Stripe':
            session_id = request.data.get('session_id')
            if not session_id:
                return Response({"error": "Session ID is required"}, status=status.HTTP_400_BAD_REQUEST)

            try:
                session = stripe.checkout.Session.retrieve(session_id)

                # Create payment record
                payment = Payment.objects.create(
                    user=request.user,
                    payment_method='Stripe',
                    transaction_id=session.payment_intent if session.payment_intent else f'Payment_Failed_{session_id}',
                    total=session.amount_total / 100,
                    currency=session.currency,
                    payment_status='Success' if session.payment_status == 'paid' else 'Failed',
                    payment_data=session
                )

                # Update order status
                try:
                    order = Order.objects.get(order_number=request.data.get('order_number'))
                    user_profile = UserProfile.objects.get(user=request.user)
                    order.payment = payment
                    order.order_status = 'Completed' if session.payment_status == 'paid' else 'Failed'
                    order.is_ordered = session.payment_status == 'paid'
                    order.save()

                    # user_profile.money_spent+=order.total
                    if session.currency != 'INR':
                        converted_amount_dict = convert_currency(order.total, session.currency,'INR')
                        if 'converted_amount' in converted_amount_dict:
                            converted_amount = converted_amount_dict['converted_amount']
                        user_profile.money_spent+=Decimal(str(round(float(converted_amount), 2)))
                    else:
                        user_profile.money_spent+=order.total

                    user_profile.paying_customer = True
                    user_profile.order_count+=1
                    user_profile.save()


                    order_items = OrderItem.objects.filter(order=order)

                    if order.is_ordered:
                        enroll_in_course(request.user, order.orderitem_set.all(), 'Approved')

                        #  Send email
                        courses = [item.course for item in order_items]
                    send_order_success_emails(request.user, order, courses,country_code if country_code=='IN'else 'US')

                    return Response({"detail": "Payment updated successfully.",'payment_id':payment.transaction_id}, status=status.HTTP_200_OK)

                except Order.DoesNotExist:
                    return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)

            except stripe.error.StripeError as e:
                return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        elif payment_method == 'RazorPay':
            try:
                payment = Payment.objects.create(
                    user=request.user,
                    transaction_id=request.data.get('payment_id'),
                    payment_method='Razorpay',
                    payment_data=request.data,
                    total=request.data.get('total'),
                    payment_status=request.data.get('payment_status'),
                    currency=request.data.get('currency'),
                )
                
                try:
                    order = Order.objects.get(order_number=request.data.get('order_number'))
                    order_items = OrderItem.objects.filter(order=order)
                    user_profile = UserProfile.objects.get(user=request.user)
                    main_currency = request.data.get('currency')
                    main_currency = main_currency[0] if isinstance(main_currency, (list, tuple)) else main_currency
                    order.payment = payment
                    print(main_currency)
                    if payment.payment_status == 'Success':
                        order.order_status = 'Completed'
                        order.is_ordered = True
                        if main_currency != 'INR':
                            converted_amount_dict = convert_currency(order.total, main_currency,'INR')
                            if 'converted_amount' in converted_amount_dict:
                                converted_amount = converted_amount_dict['converted_amount']
                            user_profile.money_spent+=Decimal(str(round(float(converted_amount), 2)))
                            print(converted_amount)
                        else:
                            user_profile.money_spent+=Decimal(str(round(float(order.total), 2)))
                        user_profile.order_count+=1
                        user_profile.paying_customer=True
                        user_profile.save()

                        enroll_in_course(request.user, order_items, 'Approved')
                        #  Send email
                        courses = [item.course for item in order_items]
                        send_order_success_emails(request.user, order, courses,country_code if country_code=='IN'else 'US')
                    else:
                        order.order_status = 'Failed'
                        order.is_ordered = False
                    order.save()

                    return Response({"detail": "Payment updated successfully."}, status=status.HTTP_200_OK)

                except Order.DoesNotExist:
                    return Response({"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND)

            except Exception as e:
                return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        # Fallback response if payment method is missing or unsupported
        return Response({"error": "Invalid or missing payment method"}, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def get_order_items(request, order_no):
    try:
        order = Order.objects.get(order_number=order_no, user=request.user, is_ordered=True)
    except Order.DoesNotExist:
        return Response({"message": "Order not found"}, status=status.HTTP_404_NOT_FOUND)
    
    order_items = get_ord_items(order)
    if not order_items:
        return Response({"message": "No order items found"}, status=status.HTTP_404_NOT_FOUND)
    order_meta = {
        'order_number': order.order_number,
        'transaction_id': order.payment.transaction_id if order.payment and order.payment.transaction_id else "N/A",
        'total_paid': order.payment.total if order.payment else "N/A",
        'currency': order.payment.currency if order.payment else "",
        'coupon': order.coupon if order.coupon else "N/A",
    }
    serializer = OrderItemSerializer(order_items, many=True)
    return Response({
        "message": "success",
        "order_items": serializer.data,
        "order_details": order_meta,
    }, status=status.HTTP_200_OK)


class UserEnrollmentsList(generics.ListAPIView):
    serializer_class = EnrollmentSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user_id = self.kwargs['user_id']
        course_status = self.request.query_params.get('course_status', None)
        search_query = self.request.query_params.get('search', None)
        
        queryset = Enrollment.objects.filter(user_id=user_id, course_status__in=['enrolled', 'completed','in_progress'])
        
        if course_status:
            queryset = queryset.filter(course_status=course_status)

        if search_query:
            queryset = queryset.filter(
                Q(course__title__icontains=search_query) |
                Q(course__subtitle__icontains=search_query) |
                Q(course__slug__icontains=search_query) |
                Q(course__category__category_name__icontains=search_query)
            )
        # Ensure distinct courses are fetched
        queryset = queryset.distinct('course_id') 

        return queryset

class CheckEnrollmentView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self, request, course_id):
        user = request.user
        course_enrollment = Enrollment.objects.filter(user=user, course_id=course_id).first()
        
        if not course_enrollment:
             # No match -> silently fail with no content
            return Response( status=status.HTTP_200_OK)
        course_status = course_enrollment.course_status
        return Response({'course_status': course_status}, status=status.HTTP_200_OK)
    
class FreeCourseEnrollmentView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request, course_id):
        try:
            course = Course.objects.get(id=course_id, course_type='free')
        except Course.DoesNotExist:
            return Response({"error": "Free course not found"}, status=status.HTTP_404_NOT_FOUND)

        # Check existing enrollment
        if Enrollment.objects.filter(user=request.user, course=course).exists():
            return Response({"error": "Already enrolled"}, status=status.HTTP_400_BAD_REQUEST)

        # Create enrollment
        Enrollment.objects.create(
            user=request.user,
            course=course,
            status='Approved',
            course_status='enrolled'
        )
        course.total_enrolled += 1
        course.save()
        send_free_course_enrollment_email(request.user, course)
        return Response({"success": True, "message": "Enrolled successfully"}, status=status.HTTP_201_CREATED)
    

class SubscriptionPlanListView(generics.ListAPIView):
    queryset = SubscriptionPlan.objects.all()
    serializer_class = SubscriptionPlanSerializer

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context
    
    
class UserOrderList(generics.ListAPIView):
    serializer_class = OrderListSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user_id = self.kwargs['user_id']
        search_query = self.request.query_params.get('search', None)
        order_id = self.request.query_params.get('order_id', None)
        queryset = Order.objects.filter(user_id=user_id,is_ordered=True)
        
        if search_query:
            queryset = queryset.filter(
                Q(orderitem_set__course__title__icontains=search_query) |
                Q(orderitem_set__course__slug__icontains=search_query) |
                Q(order_number__icontains=search_query) 
            )
        elif order_id:
            queryset = Order.objects.filter(user_id=user_id, order_number=order_id)

        return queryset.order_by('-order_date')
    
def create_checkout_session(user, country_price, auto_renew=True, switch=False, discount_amount=None):
    customer_id = customer_creator_stripe(user)
    print("customer id ==>", customer_id)
    if not customer_id:
        return None, "Stripe customer creation failed."

    try:
        # Get or create Stripe price
        print("before create price id")
        stripe_price_id = get_or_create_stripe_price(country_price)
        print("stripe price id ==>", stripe_price_id)

        discounts = []

        # If switch=True and discount_amount provided → apply dynamic one-time discount
        if switch and discount_amount:
            # Convert amount to cents (Stripe expects integer)
            amount_off_cents = int(float(discount_amount) * 100)

            coupon = stripe.Coupon.create(
                amount_off=amount_off_cents,
                currency=country_price.currency.lower(),
                duration="once"   # Only apply to the first invoice
            )
            discounts = [{"coupon": coupon.id}]
            print(f"Applied one-time discount of ${discount_amount} for first month")

        session = stripe.checkout.Session.create(
            success_url=f"{settings.SITE_FRONTEND_URL}subscription/",
            cancel_url=f"{settings.SITE_FRONTEND_URL}subscribe/",
            payment_method_types=["card"],
            mode="subscription",
            customer=customer_id,
            line_items=[{
                "price": stripe_price_id,
                "quantity": 1
            }],
            discounts=discounts,
            billing_address_collection='required',
            metadata={
                "user_id": str(user.id),
                "plan_id": str(country_price.subscription_plan.id),
                "auto_renew": str(auto_renew).lower(),
                "country_code": country_price.country_code,
            },
        )

        return session, None

    except stripe.error.StripeError as e:
        print("Stripe Error:", str(e))
        return None, str(e)

class SubscriptionCreationAPIView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        user = request.user
        plan_id = request.data.get("plan_id")
        payment_method = request.data.get("payment_method")  
        auto_renew = request.data.get("auto_renew", True)
        ip = request.query_params.get("ip")  # <-- IP sent from frontend
        

        

        if not plan_id or not payment_method:
            return Response({"error": "plan_id and payment_method are required."}, status=HTTP_400_BAD_REQUEST)
        try:
            plan = SubscriptionPlan.objects.get(id=plan_id)
        except SubscriptionPlan.DoesNotExist:
            return Response({"error": "Invalid plan_id."}, status=HTTP_400_BAD_REQUEST)
        
        latest_ip = UserIPAddress.objects.filter(ip_address=ip).order_by("-created_at").first()
        if latest_ip and latest_ip.country_code:
            country_code = latest_ip.country_code.upper()
        else:
            return Response(
                {"error": "Country code not found for user."},
                status=HTTP_400_BAD_REQUEST,
            )

        # Find country-wise price or fallback to base plan price
        try:
            country_price = CountryWiseSubscriptionPrice.objects.get(
                subscription_plan=plan, country_code=country_code
            )
        except CountryWiseSubscriptionPrice.DoesNotExist:
            country_price = CountryWiseSubscriptionPrice.objects.get(
                subscription_plan=plan,
                country_code="US",
            )


        #  Stripe subscription
        if payment_method.lower() == 'stripe':
            now = django_timezone.now()
            old_subscription = UserSubscription.objects.filter(
                    Q(user=user) &
                    Q(start_date__isnull=False) &     
                    Q(start_date__lte=now) &           
                    (
                        Q(end_date__isnull=True) |     
                        Q(end_date__gt=now)            
                    )
                ).select_related('plan').order_by('-created_at').first()


            print(old_subscription)


            discount_amount = 0
            switch = False

            if old_subscription:
                switch = True  # Mark as switching plan

                if old_subscription.end_date:
                    remaining_days = (old_subscription.end_date - now).days
                    if remaining_days > 0:
                        # Fetch the old subscription plan price (country-wise)
                        try:
                            old_country_price = CountryWiseSubscriptionPrice.objects.get(
                                subscription_plan=old_subscription.plan,
                                country_code=country_code,
                            )
                        except CountryWiseSubscriptionPrice.DoesNotExist:
                            old_country_price = CountryWiseSubscriptionPrice.objects.filter(
                                subscription_plan=old_subscription.plan,
                                country_code="US",
                            ).first()
                        print(old_country_price)
                        if old_country_price:
                            print(old_country_price)
                            print(remaining_days)
                            # Calculate discount (remaining days × per-day rate)
                            print(old_country_price.amount)
                            daily_rate = old_country_price.amount / 30
                            print(daily_rate)
                            discount_amount = round(daily_rate * remaining_days, 2)
                session, error = create_checkout_session(user, country_price, auto_renew=auto_renew,switch=switch,discount_amount=discount_amount)
            else:
                session, error = create_checkout_session(user, country_price, auto_renew=auto_renew,switch=switch,discount_amount=0)

            if error:
                print(error)
                return Response({"error": error}, status=HTTP_400_BAD_REQUEST)
            return Response({"checkout_url": session.url}, status=HTTP_200_OK)
        
        elif payment_method.lower() == 'razorpay':
                    try:
                        customer_id = customer_creator_razorpay(user)

                        if customer_id is None:
                            return Response({"error": "Razorpay customer creation failed."}, status=HTTP_400_BAD_REQUEST)
                    
                        razorpay_subscription = client.subscription.create({
                            "plan_id": country_price.razorpay_plan_id,
                            "customer_notify": 1,
                            "total_count": 355 if plan.plan_type == 'monthly' else 100,
                            "customer_id": customer_id
                        })
                        user_subscription = UserSubscription.objects.create(
                            user=user,
                            plan=plan,
                            razorpay_customer_id=customer_id,
                            razorpay_subscription_id=razorpay_subscription['id'],
                            is_active=False,  # not yet active
                            auto_renew=True,
                            start_date=None,
                            end_date=None,
                        )
                        return Response({
                            "success": True,
                            "message": "Razorpay subscription created.",
                            "subscription_id": razorpay_subscription['id'],
                            "short_url": razorpay_subscription['short_url']
                        }, status=HTTP_200_OK)

                    except razorpay.errors as e:
                        print(e)
                        return Response({"error": f"Razorpay error: {str(e)}"}, status=HTTP_400_BAD_REQUEST)
                            
class SubscriptionStripeWebhookView(APIView):
    def post(self, request, *args, **kwargs):
        payload = request.body
        sig_header = request.META.get("HTTP_STRIPE_SIGNATURE")

        try:
            event = stripe.Webhook.construct_event(
                payload=payload,
                sig_header=sig_header,
                secret=STRIPE_WEBHOOK_SECRET,
            )
        except (ValueError, stripe.error.SignatureVerificationError) as e:
            print("Webhook signature error:", e)
            return Response(status=HTTP_400_BAD_REQUEST)
        
        if event["type"] == "checkout.session.completed":
            session = event["data"]["object"]
            user_id = session["metadata"].get("user_id")
            plan_id = session["metadata"].get("plan_id")
            country_code = session["metadata"].get("country_code")
            auto_renew = session["metadata"].get("auto_renew") == "true"
            email = session.get("customer_email") or session.get("customer_details", {}).get("email")

            AbandonedCartEmail.objects.filter(email=email, sending_reason="subscription").delete()

            if not user_id or not plan_id:
                return Response({"error": "Missing metadata"}, status=HTTP_400_BAD_REQUEST)

            try:
                user = User.objects.get(id=user_id)
                plan = SubscriptionPlan.objects.get(id=plan_id)
            except (User.DoesNotExist, SubscriptionPlan.DoesNotExist) as e:
                print("Webhook processing error:", e)
                return Response(status=HTTP_400_BAD_REQUEST)

            try:
                stripe_subscription = stripe.Subscription.retrieve(session['subscription'])

                start_date = datetime.fromtimestamp(stripe_subscription["current_period_start"], tz=dt_timezone.utc)
                end_date = datetime.fromtimestamp(stripe_subscription["current_period_end"], tz=dt_timezone.utc)

                if not auto_renew:
                    stripe.Subscription.modify(stripe_subscription.id, cancel_at_period_end=True)
                now = django_timezone.now()
                old_subscriber = UserSubscription.objects.filter(
                    Q(user=user) &
                    Q(start_date__isnull=False) &     
                    Q(start_date__lte=now) &           
                    (
                        Q(end_date__isnull=True) |     
                        Q(end_date__gt=now)            
                    )
                ).select_related('plan').order_by('-created_at').first()


                print(old_subscriber)


                if old_subscriber:
                    if plan.plan_type == old_subscriber.plan.plan_type:
                        return Response(
                            {"error": "You can't switch to your current plan again. Please choose a different plan."}, 
                            status=HTTP_400_BAD_REQUEST
                        )
                    else:
                        user_subscription = UserSubscription.objects.create(
                        user=user,
                        plan=plan,
                        stripe_customer_id=session["customer"],
                        stripe_subscription_id=stripe_subscription.id,
                        auto_renew=auto_renew,
                        is_active=True,
                        start_date=start_date,
                        end_date=end_date,
                        previous_subscription=old_subscriber.plan.plan_type,
                        is_switched_plan=True
                        )
                        old_subscriber.after_subscription = plan.plan_type
                        old_subscriber.save()
                        if old_subscriber.stripe_subscription_id: 
                            stripe.Subscription.modify(old_subscriber.stripe_subscription_id, cancel_at_period_end=True)

                            old_subscriber.is_canceled = True
                            old_subscriber.auto_renew = False
                            old_subscriber.is_active = False
                            old_subscriber.is_switched_plan=True
                            old_subscriber.canceled_at = django_timezone.now()
                            old_subscriber.save()


                            latest_history = SubscriptionHistory.objects.filter(
                                user=user,
                                subscription=old_subscriber
                            ).order_by('-created_at').first()

                            if latest_history:
                                latest_history.status = 'cancelled'
                                latest_history.save()
                else:
                    user_subscription = UserSubscription.objects.create(
                        user=user,
                        plan=plan,
                        stripe_customer_id=session["customer"],
                        stripe_subscription_id=stripe_subscription.id,
                        auto_renew=auto_renew,
                        is_active=True,
                        start_date=start_date,
                        end_date=end_date,
                    )

                invoice_id = stripe_subscription.get("latest_invoice")
                if isinstance(invoice_id, dict):
                    invoice_id = invoice_id.get("id")

                invoice = stripe.Invoice.retrieve(invoice_id)
                currency = invoice["currency"].upper()
                amount_paid = invoice.get("amount_paid", 0) / 100



                country_price = CountryWiseSubscriptionPrice.objects.get(
                    subscription_plan=plan, country_code=country_code
                )


                SubscriptionHistory.objects.create(
                    user=user,
                    subscription=user_subscription,
                    plan_name=plan.name,
                    payment_method="Stripe",
                    amount=country_price.amount,
                    currency=currency,  
                    status="active",
                    transaction_id=invoice_id,
                )
                user_profile = UserProfile.objects.get(user=user)
                # user_profile.money_spent+=country_price.amount
                if currency != 'INR':
                    converted_amount_dict = convert_currency(amount_paid, currency,'INR')
                    if 'converted_amount' in converted_amount_dict:
                        converted_amount = converted_amount_dict['converted_amount']
                    user_profile.money_spent+=Decimal(str(round(float(converted_amount), 2)))
                else:
                    user_profile.money_spent+=Decimal(str(round(float(amount_paid), 2)))
                user_profile.paying_customer = True
                user_profile.save()
                # Send subscription activation email
                send_stripe_subscription_email(
                    event="checkout.session.completed",
                    user=user,
                    subscription=user_subscription,
                    amount=country_price.amount,
                    currency=currency,
                    subscription_type=plan.plan_type
                )

            except Exception as e:
                print("Unhandled webhook error:", e)
                return Response(status=HTTP_400_BAD_REQUEST)
            
        elif event["type"] == "customer.subscription.updated":
            subscription_data = event["data"]["object"]
            stripe_subscription_id = subscription_data.get("id")

            try:
                user_subscription = UserSubscription.objects.get(
                    stripe_subscription_id=stripe_subscription_id,
                    is_active=True,
                )
            except UserSubscription.DoesNotExist:
                print(f"Subscription {stripe_subscription_id} not found.")
                return Response(status=400)

            # Update only if field exists
            try:
                current_period_end = subscription_data.get("current_period_end")
                if current_period_end:
                    new_end = datetime.fromtimestamp(current_period_end, tz=dt_timezone.utc)
                    user_subscription.end_date = new_end
                    user_subscription.save()

                    invoice_id = subscription_data.get("latest_invoice")
                    if invoice_id:
                        invoice = stripe.Invoice.retrieve(invoice_id)
                        currency = invoice["currency"].upper() if "currency" in invoice else None
                        amount_paid = invoice['amount_paid',0] / 100

                        SubscriptionHistory.objects.create(
                            user=user_subscription.user,
                            subscription=user_subscription,
                            plan_name=user_subscription.plan.name,
                            payment_method="Stripe",
                            amount=amount_paid,
                            currency=currency,
                            status="renewed",
                            transaction_id=invoice_id,
                        )
                        user_profile = UserProfile.objects.get(user=user)
                        if currency != 'INR':
                            converted_amount_dict = convert_currency(amount_paid, currency,'INR')
                            if 'converted_amount' in converted_amount_dict:
                                converted_amount = converted_amount_dict['converted_amount']
                            user_profile.money_spent+=Decimal(str(round(float(converted_amount), 2)))
                        else:
                            user_profile.money_spent+=Decimal(str(round(float(amount_paid), 2)))
                            
                        user_profile.save()
                        send_stripe_subscription_email(
                                event="checkout.session.updated",
                                user=user,
                                subscription=user_subscription,
                                amount=amount_paid,
                                currency=currency,
                                subscription_type=plan.plan_type
                            )
            except Exception as e:
                print(f"Error processing customer.subscription.updated: {e}")
                return Response(status=HTTP_400_BAD_REQUEST)

        return Response(status=HTTP_200_OK)
    


class RazorpaySubscriptionVerifyAPIView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        data = request.data
        payment_id = data.get("razorpay_payment_id")
        subscription_id = data.get("razorpay_subscription_id")
        signature = data.get("razorpay_signature")

        print("payment_id ==>", payment_id)
        print("subscrtipton ==>", subscription_id)
        print("signature ==>", signature)

        if not (payment_id and subscription_id and signature):
            return Response({"error": "Missing data"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            client.utility.verify_subscription_payment_signature({
                "razorpay_payment_id": payment_id,
                "razorpay_subscription_id": subscription_id,
                "razorpay_signature": signature,
            })
        except razorpay.errors.SignatureVerificationError as e:
            return Response({"error": "Invalid signature"}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"message": "Signature verified. Subscription will be activated after payment authentication."}, status=200)
@method_decorator(csrf_exempt, name='dispatch')
class RazorpayWebhookAPIView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request, *args, **kwargs):
        payload = request.body.decode('utf-8')
        print("payload ==>", payload)
        signature = request.headers.get('X-Razorpay-Signature')
        try:
            client.utility.verify_webhook_signature(payload, signature, settings.RAZORPAY_WEBHOOK_SECRET)
        except razorpay.errors.SignatureVerificationError:
            print("the signatutre is worng")
            return Response({'error': 'Invalid signature'}, status=400)
        
        # Immediately acknowledge Razorpay
        Response({'status': 'Webhook received'}, status=200)
        
        
        # Process later in background
        process_razorpay_webhook.delay(payload)

        return Response({'status': 'Webhook received'}, status=200)
        
        
    
class UserSubscriptionCoursesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        search_query = request.query_params.get('search', None)

        active_sub = UserSubscription.objects.filter(
            user=user,
        ).filter(
            Q(end_date__gte=django_timezone.now()) | Q(end_date__isnull=True)
        ).first()

        if active_sub:
            courses = Course.objects.filter(is_active=True).order_by(F("course_order").asc(nulls_last=True))


            if search_query:
                courses = courses.filter(
                    Q(title__icontains=search_query) |
                    Q(subtitle__icontains=search_query) |
                    Q(slug__icontains=search_query) |
                    Q(category__category_name__icontains=search_query)
                ).order_by(F("course_order").asc(nulls_last=True))

            serialized_courses = CourseSerializer(courses, many=True, context={'request': request}).data

            # Wrap each course dict inside {'course': ...}
            wrapped_courses = [{"course": course} for course in serialized_courses]

            return Response({
                "subscription_active": True,
                "courses": wrapped_courses
            }, status=HTTP_200_OK)
        else:
            return Response({
                "subscription_active": False,
                "courses": []
            }, status=HTTP_200_OK)
    
class SubscriptionDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        now = django_timezone.now()

        # Get latest subscription (active or recently expired)
        latest_subscription = UserSubscription.objects.filter(
            user=request.user,
            start_date__isnull=False,
            start_date__lte=now
        ).select_related('plan').order_by('-created_at').first()

        if not latest_subscription:
            return Response({"subscription_active": False, "pending": False}, status=200)

        # If previous_subscription exists, check if that subscription is still active
        if latest_subscription.previous_subscription:
            previous_plan_type = latest_subscription.previous_subscription

            previous_subscription = UserSubscription.objects.filter(
                user=request.user,
                plan__plan_type__iexact=previous_plan_type,
                start_date__isnull=False,
                start_date__lte=now
            ).filter(
                Q(end_date__isnull=True) | Q(end_date__gt=now)
            ).select_related('plan').order_by('-created_at').first()

            if previous_subscription:
                serializer = UserSubscriptionSerializer(previous_subscription)
                return Response(
                    {**serializer.data, "subscription_active": True, "pending": False},
                    status=200,
                )

        # Check if latest subscription is still active
        if latest_subscription.end_date is None or latest_subscription.end_date > now:
            serializer = UserSubscriptionSerializer(latest_subscription)
            return Response(
                {**serializer.data, "subscription_active": True, "pending": False},
                status=200,
            )

        # Expired subscription
        serializer = UserSubscriptionSerializer(latest_subscription)
        return Response(
            {**serializer.data, "subscription_active": False, "pending": False},
            status=200,
        )






class SubscriptionActivationFinder(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        now = django_timezone.now()

        # Fetch the latest subscription (active or not)
        latest_subscription = (
            UserSubscription.objects.filter(user=request.user)
            .select_related("plan")
            .order_by("-created_at")
            .first()
        )

        # No subscription at all
        if not latest_subscription:
            return Response(
                {"subscription_active": False, "pending": False},
                status=200,
            )

        # Check if the latest one is active and valid (not expired)
        if (
            latest_subscription.is_active
            and (
                latest_subscription.end_date is None
                or latest_subscription.end_date > now
            )
        ):
            serializer = UserSubscriptionSerializer(latest_subscription)
            return Response(
                {**serializer.data, "subscription_active": True, "pending": False},
                status=200,
            )

        # Otherwise inactive or expired
        return Response(
            {"subscription_active": False, "pending": False},
            status=200,
        )






class CancelSubscriptionAPIView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request):
        user = request.user
        subscription_id = request.data.get("subscription_id")

        if not subscription_id:
            return Response({"error": "Subscription ID is required."}, status=HTTP_400_BAD_REQUEST)

        try:
            subscription = UserSubscription.objects.get(id=subscription_id,user=user,is_active=True,is_canceled=False)
        except UserSubscription.DoesNotExist:
            return Response({"error": "No active  subscription found."}, status=HTTP_400_BAD_REQUEST)

        if subscription.stripe_subscription_id: 
                try:
                    # Cancel Stripe subscription at period end
                    stripe.Subscription.modify(subscription.stripe_subscription_id, cancel_at_period_end=True)

                    subscription.is_canceled = True
                    subscription.auto_renew = False
                    subscription.is_active = False
                    subscription.canceled_at = django_timezone.now()
                    subscription.save()


                    latest_history = SubscriptionHistory.objects.filter(
                        user=user,
                        subscription=subscription
                    ).order_by('-created_at').first()

                    if latest_history:
                        latest_history.status = 'cancelled'
                        latest_history.save()
                    
                    return Response({
                        "success": True,
                        "message": "Stripe subscription will be canceled at the end of the current billing period."
                    }, status=HTTP_200_OK)

                except Exception as e:
                    print("Stripe cancel error:", str(e))
                    return Response({"error": "Failed to cancel Stripe subscription."}, status=HTTP_400_BAD_REQUEST)
        if subscription.razorpay_subscription_id:
            try:
                client.subscription.cancel(subscription.razorpay_subscription_id)
                subscription.is_canceled = True
                subscription.auto_renew = False
                subscription.is_active = False
                subscription.canceled_at = django_timezone.now()
                subscription.save()
                latest_history = SubscriptionHistory.objects.filter(
                    user=user,
                    subscription=subscription
                ).order_by('-created_at').first()
                if latest_history:
                    latest_history.status = 'cancelled'
                    latest_history.save()

                return Response({
                    "success": True,
                    "message": "Razorpay subscription canceled."
                }, status=HTTP_200_OK)
            except Exception as e:
                print("Razorpay cancel error:", str(e))
                return Response({"error": "Failed to cancel Razorpay subscription."}, status=HTTP_400_BAD_REQUEST)

        # If neither Stripe nor Razorpay
        return Response({"error": "No payment provider found for this subscription."}, status=HTTP_400_BAD_REQUEST)
            
class SubscriptionHistoryView(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def get(self,request):
        user = request.user
        history = SubscriptionHistory.objects.filter(user = user).order_by('-created_at')
        serializer = SubscriptionHistorySerializer(history, many=True)
        return Response(serializer.data)



class LifeTimeSubscription(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]
    
    def post(self, request):
        user = request.user
        payment_method = request.data.get('payment_method')
        # Get the lifetime plan 
        plan = SubscriptionPlan.objects.filter(plan_type='lifetime').first()
        if not plan:
            return Response({"error": "Lifetime plan not found."}, status=status.HTTP_400_BAD_REQUEST)


        ip = request.query_params.get("ip")  # <-- IP sent from frontend
        latest_ip = UserIPAddress.objects.filter(ip_address=ip).order_by("-created_at").first()
        if latest_ip and latest_ip.country_code:
            country_code = latest_ip.country_code.upper()
        else:
            print("No IP address found for user:", user.id)
            return Response(
                {"error": "Country code not found for user."},
                status=HTTP_400_BAD_REQUEST,
            )

        # Find country-wise price or fallback to base plan price
        try:
            country_price = CountryWiseSubscriptionPrice.objects.get(
                subscription_plan=plan, country_code=country_code
            )
        except CountryWiseSubscriptionPrice.DoesNotExist:
            country_price = CountryWiseSubscriptionPrice.objects.get(
                subscription_plan=plan,
                country_code="US",
            )

        user_info = {
            "user_id": str(user.id),
            "email": user.email,
            "full_name": f"{user.first_name} {user.last_name}"
        }

        if  payment_method.lower() == "stripe":
            try:
                checkout_session = stripe.checkout.Session.create(
                    payment_method_types=['card'],
                    line_items=[{
                        'price_data': {
                            'currency': country_price.currency.lower(),
                            'product_data': {
                                'name': 'One-time Purchase course',
                            },
                            'unit_amount':  int(country_price.amount * 100),  
                        },
                        'quantity': 1,
                    }],
                    mode='payment',
                    success_url=f"{settings.SITE_FRONTEND_URL}subscription/?session_id={{CHECKOUT_SESSION_ID}}",
                    cancel_url=f"{settings.SITE_FRONTEND_URL}subscribe/",
                    metadata=user_info,
                    customer_email=user.email,  # prefill email
                    billing_address_collection='required',  #  require billing address
                )
                return Response({"checkout_url": checkout_session.url}, status=status.HTTP_200_OK)
            except Exception as e:
                return Response({"error": e.user_message or str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

                    # Razorpay Payment
        elif payment_method.lower() == "razorpay":
            try:
                amount = country_price.amount
            except CountryWiseSubscriptionPrice.DoesNotExist:
                amount = 0
            total = amount
            rzp_order = initiate_payment(total, country_price.currency)  # should return a dict from Razorpay API

            custom_response_data = {
                'status': 'success',
                'message': 'Order created successfully',
                'user_info': user_info,
                'order_id': rzp_order.get("id"),
                'amount': total,
                'currency': country_price.currency,
            }
            print("custom_response_data===>", custom_response_data)
            return Response(custom_response_data, status=status.HTTP_200_OK)

        else:
            return Response({"error": "Invalid payment method."}, status=status.HTTP_400_BAD_REQUEST)


import threading

class UpdateLifetimeSubscription(APIView):
    permission_classes = [IsAuthenticated]
    authentication_classes = [JWTAuthentication]

    def post(self, request, *args, **kwargs):
        user = request.user
        payment_method = request.data.get('payment_method')

        # 1. Stripe Payment Success
        if payment_method.lower() == 'stripe':
            session_id = request.data.get('session_id')
            if not session_id:
                return Response({"error": "Session ID is required"}, status=status.HTTP_400_BAD_REQUEST)

            UserSubscriptionexisting = UserSubscription.objects.filter(user=user, plan__plan_type='lifetime', is_active=True).first()
            if UserSubscriptionexisting:
                return Response({"message": "Lifetime subscription already active"}, status=status.HTTP_200_OK)

            try:
                # Retrieve checkout session
                session = stripe.checkout.Session.retrieve(session_id)


                if session.payment_status != "paid":
                    return Response({"error": "Payment not completed"}, status=status.HTTP_400_BAD_REQUEST)
                
                payment_intent = stripe.PaymentIntent.retrieve(session.payment_intent)
                amount_paid = payment_intent.get("amount_received", 0) / 100
                print("just for testing")
                print("amount", amount_paid)
                print("currency",session.currency.upper())
                # Get plan (Lifetime)
                plan = SubscriptionPlan.objects.filter(plan_type='lifetime').first()
                if not plan:
                    return Response({"error": "Plan not found"}, status=status.HTTP_400_BAD_REQUEST)

                # Create/Update subscription
                subscription = UserSubscription.objects.create(
                    user=user,
                    plan=plan,
                    auto_renew=False,   # Lifetime plan, so no auto-renew
                    start_date=django_timezone.now(),
                    end_date=None,      # Lifetime → no expiry
                    stripe_customer_id="stripe",
                    stripe_subscription_id=None,
                    is_active=True
                )

                # Save to history
                SubscriptionHistory.objects.create(
                    user=user,
                    subscription=subscription,
                    plan_name=plan.name,
                    payment_method="Stripe",
                    amount=amount_paid,
                    currency=session.currency.upper(),
                    status="active",
                    transaction_id=session.payment_intent
                )
                user_profile= UserProfile.objects.get(user=user)
                if session.currency.upper() != 'INR':
                    converted_amount_dict = convert_currency(amount_paid, session.currency.upper(),'INR')
                    if 'converted_amount' in converted_amount_dict:
                        converted_amount = converted_amount_dict['converted_amount']
                    user_profile.money_spent+=Decimal(str(round(float(converted_amount), 2)))
                else:
                    user_profile.money_spent+=Decimal(str(round(float(amount_paid), 2)))
                user_profile.paying_customer = True
                user_profile.save()
                # Return success response immediately
                response = Response(
                    {"message": "Subscription activated successfully!"},
                    status=status.HTTP_200_OK
                )

                # Send email in background
                def send_email_task():
                    send_stripe_subscription_email(
                        event="lifetime",
                        user=user,
                        subscription=subscription,
                        amount=amount_paid,
                        currency=session.currency.upper(),
                        subscription_type=plan.plan_type
                    )

                threading.Thread(target=send_email_task).start()

                return response
            except Exception as e:
                print(e)
                return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # 2. Razorpay Payment Success
        elif payment_method.lower() == "razorpay":
            payment_id = request.data.get("payment_id")
            order_id = request.data.get("order_id")
            signature = request.data.get("signature")
            currency = request.data.get("currency")
            amount = request.data.get("total")
            amount = amount * 100
            try:
                amount = float(amount)
            except (TypeError, ValueError):
                amount = 0.0

            # Format: show 2 decimals only if needed
            if amount % 1 == 0:
                formatted_amount = int(amount)
            else:
                formatted_amount = round(amount, 2)

            print(formatted_amount)
            amount = formatted_amount
            
            print("currency",currency)
            print("amount",amount)


            if not payment_id or not order_id or not signature:
                return Response({"error": "Missing payment details"}, status=status.HTTP_400_BAD_REQUEST)

            # Check if lifetime subscription already exists
            UserSubscriptionexisting = UserSubscription.objects.filter(user=user, plan__plan_type="lifetime", is_active=True).first()
            if UserSubscriptionexisting:
                return Response({"message": "Lifetime subscription already active"},status=status.HTTP_200_OK)
            try:
                params_dict = {
                    "razorpay_order_id": order_id,
                    "razorpay_payment_id": payment_id,
                    "razorpay_signature": signature,
                }
                try:
                    client.utility.verify_payment_signature(params_dict)
                except razorpay.errors.SignatureVerificationError:
                    return Response(
                        {"error": "Invalid payment signature"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                plan = SubscriptionPlan.objects.filter(plan_type="lifetime").first()
                if not plan:
                    return Response(
                        {"error": "Plan not found"}, status=status.HTTP_400_BAD_REQUEST
                    )

                subscription = UserSubscription.objects.create(
                    user=user,
                    plan=plan,
                    auto_renew=False,  # Lifetime → no auto-renew
                    start_date=django_timezone.now(),
                    end_date=None,
                    razorpay_customer_id="razorpay",
                    is_active=True,
                )
 
                SubscriptionHistory.objects.create(
                    user=user,
                    subscription=subscription,
                    plan_name=plan.name,
                    payment_method="RazorPay",
                    amount=amount,
                    currency=currency,
                    status="active",
                    transaction_id=payment_id,
                )
                user_profile= UserProfile.objects.get(user=user)
                main_currency = currency[0] if isinstance(currency, (list, tuple)) else currency
                if main_currency != 'INR':
                    converted_amount_dict = convert_currency(amount, main_currency,'INR')
                    if 'converted_amount' in converted_amount_dict:
                        converted_amount = converted_amount_dict['converted_amount']
                    user_profile.money_spent+=Decimal(str(round(float(converted_amount), 2)))
                else:
                    user_profile.money_spent+=Decimal(str(round(float(amount), 2)))                    
                user_profile.paying_customer = True
                user_profile.save()
                send_subscription_email(plan.plan_type,user,subscription,amount,currency,plan.plan_type)
                return Response({"message": "Subscription activated successfully!"},status=status.HTTP_200_OK)

         
            except Exception as e:
                print("Razorpay error:", str(e))
                return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
from django.http import JsonResponse    
def plan_detail_view(request):
    plan_info = get_plan_info('plan_RCipDZWWGpSQPC',client)
    return JsonResponse(plan_info)
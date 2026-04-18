from rest_framework.response import Response
from rest_framework.decorators import api_view
from .serializers import UserSerializer, UserProfileSerializer, GoogleLoginSerializer, UserDetailsSerializer,UserProfileUpdateSerializer
from rest_framework import status, generics
from .models import User, UserProfile,UserIPAddress
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.tokens import TokenError
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.utils.http import urlsafe_base64_decode
from django.contrib.auth.tokens import default_token_generator
from django.http import JsonResponse, HttpResponseRedirect
from django.conf import settings
from urllib.parse import urlencode, urljoin
import re
# Verification email
from django.template.loader import render_to_string
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import EmailMessage
from rest_framework import generics, permissions, parsers
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from dj_rest_auth.registration.views import SocialLoginView
import requests
# @api_view(['POST'])
# def register(request):
#     if request.method == 'POST':
#         serializer = UserSerializer(data=request.data)
#         if serializer.is_valid():
#             serializer.save()
#             return Response(serializer.data, status=status.HTTP_201_CREATED)
#         return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class GoogleLogin(SocialLoginView):
    adapter_class = GoogleOAuth2Adapter
    serializer_class = GoogleLoginSerializer  # Use custom serializer
    
    def get_response(self):
        # Get original response
        response = super().get_response()
        
        # Add JWT tokens
        user = self.user
        refresh = RefreshToken.for_user(user)
        response.data.update({
            'access': str(refresh.access_token),
            'refresh': str(refresh)
        })
        return response

class registerView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh_token")
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response(status=status.HTTP_205_RESET_CONTENT)
        except Exception as e:
            return Response(status=status.HTTP_400_BAD_REQUEST)
        

class UserDetailsView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.is_authenticated:
            print(f"Authenticated user: {user.username}")
        else:
            print("User is not authenticated")
        try:
            user_profile = user.userprofile
            serializer = UserDetailsSerializer(user_profile)
            return Response(serializer.data)
        except UserProfile.DoesNotExist:
            return Response({"detail": "User profile not found"}, status=404)

class EditUserDetailsView(generics.UpdateAPIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileUpdateSerializer
    parser_classes = [parsers.MultiPartParser, parsers.FormParser]  # Add this to support file uploads

    def get_object(self):
        return self.request.user.userprofile


def activate(request, uidb64, token):
    try:
        uid = urlsafe_base64_decode(uidb64).decode()
        user = User._default_manager.get(pk=uid)
    except(TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None

    if user is not None and default_token_generator.check_token(user, token):
        user.is_active = True
        user.save()
        query_params = urlencode({'status': 'success'})
        redirect_url = urljoin(settings.SITE_FRONTEND_URL, f'login?{query_params}')
    else:
        query_params = urlencode({'status': 'failed'})
        redirect_url = urljoin(settings.SITE_FRONTEND_URL, f'register?{query_params}')
    return HttpResponseRedirect(redirect_url)



class ForgetPasswordAPIView(APIView):
   
    def post(self, request):
        email = request.data.get('normalizedEmail') 

        try:
            if User.objects.filter(email=email).exists():
                user = User.objects.get(email=email)
                mail_subject = 'Reset Your Password'
                message = render_to_string('emails/reset_password_email.html', {
                    'user': user,
                    'domain': settings.SITE_URL,
                    'uid': urlsafe_base64_encode(force_bytes(user.pk)),
                    'token': default_token_generator.make_token(user),
                })
                try:
                    to_email = email
                    send_email = EmailMessage(mail_subject, message, to=[to_email])
                    send_email.send()
                except Exception as e:
                    print("Email sending failed")
                    print("Error:", str(e))
                user.password_reset_email_sent=True
                user.save()
                return Response({'message': 'Password reset email sent!'}, status=status.HTTP_200_OK)

            else:
                return Response({'error': 'Account does not exist!'}, status=status.HTTP_400_BAD_REQUEST)
        except ValueError as e:
            # print(e)
            return Response({'error': 'Something went wrong. Please try again!'}, status=status.HTTP_400_BAD_REQUEST)

def resetpassword_validate(request, uidb64, token):
    try:
        uid = urlsafe_base64_decode(uidb64).decode()
        user = User._default_manager.get(pk=uid)
        print(uid)
        print(user)
    except(TypeError, ValueError, OverflowError, User.DoesNotExist):
        user = None
    if user is not None and default_token_generator.check_token(user, token):
        newtoken = default_token_generator.make_token(user)
        query_params = urlencode({'uid':{uid},'token':{newtoken}})
        redirect_url = urljoin(settings.SITE_FRONTEND_URL, f'reset/password?{query_params}')
           
    else:
        query_params = urlencode({'status': 'expired', 'linkExpriedMassage':"The link has expired. Please try again."})
        redirect_url = urljoin(settings.SITE_FRONTEND_URL, f'forget/password?{query_params}')
    return HttpResponseRedirect(redirect_url)



class ResetPasswordAPIView(APIView):
     
    def post(self, request):
        password = request.data.get('password')
        confirm_password = request.data.get('confirmPassword')
        token = request.data.get("token").strip("{}")
        token = token.strip("''")
        try:
            uid_raw = request.data.get('uid')
            # Extract number from the string
            match = re.search(r'\d+', str(uid_raw))
            if match:
                uid = int(match.group())  # Convert extracted number to int
            else:
                return Response({"error": "Invalid UID format"}, status=status.HTTP_400_BAD_REQUEST)

        except ValueError:
            return Response({"error": "UID must be an integer"}, status=status.HTTP_400_BAD_REQUEST)

        if not uid:
            return Response({"error": "UID is required"}, status=status.HTTP_400_BAD_REQUEST)

        try:   
            user = User.objects.get(id=uid)
        except:
            return Response({"error": "User Not Found"}, status=status.HTTP_400_BAD_REQUEST)

        if not default_token_generator.check_token(user, token):
           return Response({'error': 'The link has expired. Please try again.!','status':"expired"}, status=status.HTTP_400_BAD_REQUEST)

        if password == confirm_password:
            try:
                validate_password(password, user)
            except ValidationError as e:
                return Response({'error': e.messages[0]}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(password)
            user.password_reset=True
            user.save()
            return Response({'message': 'Password reset successful!'}, status=status.HTTP_200_OK)
        else:
            return Response({'error': 'Passwords do not match!'}, status=status.HTTP_400_BAD_REQUEST)
        
class SaveUserIPAPIView(APIView):

    def get(self, request, *args, **kwargs):
        # API endpoint
        api_url = "https://api.ipdata.co"
        api_key = getattr(settings, "IP_API_KEY", None)
        server_type = getattr(settings, "SERVER_TYPE", None)


        if not api_key:
            return Response(
                {"error": "API key not configured"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        if server_type == "production":
            # Get client IP first (instead of server IP)
            x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
            if x_forwarded_for:
                client_ip = x_forwarded_for.split(",")[0].strip()
            else:
                client_ip = request.META.get("REMOTE_ADDR")

            try:
                # Call the API with client IP
                response = requests.get(f"{api_url}/{client_ip}?api-key={api_key}")
                if response.status_code in [403, 429]:
                    # fallback response
                    data = {
                        "ip": "172.105.52.126",
                        "country_name": "India",
                        "country_code": "IN",
                        "latitude": 19.074800491333008,
                        "longitude": 72.8855972290039,
                        "currency": {"code": "INR", "name": "Indian Rupee", "native": "₹", "plural": "Indian rupees", "symbol": "Rs"},
                    }
                else:
                    response.raise_for_status()
                    data = response.json()

            except Exception as e:
                print(e)
                return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        else:
            try:
                # Call the API without IP to get server IP info
                response = requests.get(f"{api_url}/?api-key={api_key}")
                if response.status_code in [403, 429]:
                    # fallback response
                    data = {
                        "ip": "172.105.52.126",
                        "country_name": "India",
                        "country_code": "IN",
                        "latitude": 19.074800491333008,
                        "longitude": 72.8855972290039,
                        "currency": {"code": "INR", "name": "Indian Rupee", "native": "₹", "plural": "Indian rupees", "symbol": "Rs"},
                    }
                else:
                    response.raise_for_status()
                    data = response.json()
            except Exception as e:
                return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        # Determine user (None if anonymous)
        user = request.user if request.user.is_authenticated else None

        if user:
            ip_record, created = UserIPAddress.objects.update_or_create(
                user=user,
                ip_address=data.get("ip"),
                defaults={
                    "country_name": data.get("country_name"),
                    "country_code": data.get("country_code"),
                    "latitude": data.get("latitude"),
                    "longitude": data.get("longitude"),
                    "currency": data.get("currency"),
                },
            )
        else:
            ip_record, created = UserIPAddress.objects.update_or_create(
                user=None,
                ip_address=data.get("ip"),
                defaults={
                    "country_name": data.get("country_name"),
                    "country_code": data.get("country_code"),
                    "latitude": data.get("latitude"),
                    "longitude": data.get("longitude"),
                    "currency": data.get("currency"),
                },
            )

        return Response(
            {
                "message": "IP address info saved successfully!",
                "id": ip_record.id,
                "ip": ip_record.ip_address,
                "country": ip_record.country_name,
                "user": user.email if user else "Anonymous",
                "action": "created" if created else "updated",
            },
            status=status.HTTP_201_CREATED,
        )
class VerifyRecaptchaAPIView(APIView):
    """
    Class-based API to verify Google reCAPTCHA token
    """

    def post(self, request, *args, **kwargs):
        token = request.data.get("token")
        if not token:
            return Response(
                {"success": False, "error": "Token missing"},  
                status=status.HTTP_400_BAD_REQUEST
            )

        url = "https://www.google.com/recaptcha/api/siteverify"
        data = {
            "secret": settings.RECAPTCHA_SECRET_KEY,
            "response": token
        }

        try:
            response = requests.post(url, data=data)
            result = response.json()
        except requests.RequestException:
            return Response(
                {"success": False, "error": "Could not verify reCAPTCHA"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        if result.get("success"):
            return Response({"success": True})
        else:
            return Response(
                {"success": False, "error": "reCAPTCHA failed"},
                status=status.HTTP_400_BAD_REQUEST
            )
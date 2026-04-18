from allauth.socialaccount.adapter import DefaultSocialAccountAdapter
from .models import User
import uuid
from allauth.exceptions import ImmediateHttpResponse
from allauth.account.models import EmailAddress
from rest_framework.exceptions import ValidationError
from django.http import JsonResponse

class CustomSocialAccountAdapter(DefaultSocialAccountAdapter):
    
    def pre_social_login(self, request, sociallogin):
        """
        Link social account to existing user if email already exists.
        """
        email = sociallogin.user.email

        if email:
            try:
                existing_user = User.objects.get(email=email)
                existing_user.login_with_google=True
                # Connect this social account to the existing user
                sociallogin.connect(request, existing_user)
            except User.DoesNotExist:
                # No manual account exists, proceed normally
                pass

    def populate_user(self, request, sociallogin, data):
        user = super().populate_user(request, sociallogin, data)
        
        # Generate unique username if empty
        if not user.username:
            email = user.email.split('@')[0]
            user.username = f"{email}{uuid.uuid4().hex[:5]}"
            
        # Populate first/last name from social login
        extra_data = sociallogin.account.extra_data
        user.first_name = extra_data.get('given_name', '')
        user.last_name = extra_data.get('family_name', '')
        user.role = 'student'
        user.login_with_google=True
        user.is_active=True
        
        return user
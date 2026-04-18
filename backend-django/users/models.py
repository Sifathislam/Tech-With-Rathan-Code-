from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager
from django.db.models.fields.related import ForeignKey, OneToOneField
import uuid
from django.utils import timezone

class UserManager(BaseUserManager):
    def create_user(self, first_name, last_name, username, email, password=None):
        if not email:
            raise ValueError('User must have an email address')

        if not username:
            email_username = email.split('@')[0]
            username = email_username + str(uuid.uuid4())[:5]

        user = self.model(
            email = self.normalize_email(email),
            username = username,
            first_name = first_name,
            last_name = last_name,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, first_name, last_name, username, email, password=None):
        user = self.create_user(
            email = self.normalize_email(email),
            username = username,
            password = password,
            first_name = first_name,
            last_name = last_name,
        )
        user.is_admin = True
        user.is_active = True
        user.is_staff = True
        user.is_superadmin = True
        user.save(using=self._db)
        return user
    

class User(AbstractBaseUser):
    SUBSCRIBER = 'subscriber'
    CUSTOMER = 'customer'
    STUDENT = 'student'
    STAFF = 'staff'
    ADMINISTRATOR = 'administrator'
    ROLE_CHOICES = (
        (SUBSCRIBER, 'Subscriber'),
        (CUSTOMER, 'Customer'),
        (STUDENT, 'Student'),
        (STAFF, 'Staff'),
        (ADMINISTRATOR, 'Administrator')
    )
    wp_user_id = models.IntegerField(null=True, blank=True, unique=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    username = models.CharField(max_length=50, unique=True)
    email = models.EmailField(max_length=100, unique=True)
    phone_number = models.CharField(max_length=12, blank=True, null=True)

    # required fields
    date_joined = models.DateTimeField(default=timezone.now)
    last_login = models.DateTimeField(blank=True, null=True)
    created_date = models.DateTimeField(auto_now_add=True)
    modified_date = models.DateTimeField(auto_now=True)
    role = models.CharField(max_length=25, choices=ROLE_CHOICES, default=SUBSCRIBER, blank=True, null=True)
    is_admin = models.BooleanField(default=False)
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=False)
    is_superadmin = models.BooleanField(default=False)
    password_reset_email_sent = models.BooleanField(default=False)
    password_reset = models.BooleanField(default=False)
    login_with_google = models.BooleanField(default=False)


    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'first_name', 'last_name']

    objects = UserManager()

    def __str__(self):
        return self.email

    def has_perm(self, perm, obj=None):
        return self.is_admin

    def has_module_perms(self, app_label):
        return True
    
    def full_name(self):
        return self.first_name+' '+self.last_name
    
    @property
    def city(self):
        if hasattr(self, 'userprofile') and self.userprofile:
            return self.userprofile.city
        return ''
    
    @property
    def money_spent(self):
        if hasattr(self, 'userprofile') and self.userprofile:
            return self.userprofile.money_spent
        return ''
    
    @property
    def address(self):
        if hasattr(self, 'userprofile') and self.userprofile:
            return self.userprofile.address_line_1
        return ''
    
    @property
    def country(self):
        if hasattr(self, 'userprofile') and self.userprofile:
            return self.userprofile.country
        return ''
    
    @property
    def state(self):
        if hasattr(self, 'userprofile') and self.userprofile:
            return self.userprofile.state
        return ''
    
    @property
    def pin_code(self):
        if hasattr(self, 'userprofile') and self.userprofile:
            return self.userprofile.pin_code
        return ''
    

class UserProfile(models.Model):
    user = OneToOneField(User, on_delete=models.CASCADE, blank=True, null=True)
    profile_picture = models.ImageField(upload_to='users/profile_pictures', blank=True, null=True)
    about_me = models.TextField(blank=True, null=True)
    cover_photo = models.ImageField(upload_to='users/cover_photos', blank=True, null=True)
    address_line_1 = models.CharField(max_length=250, blank=True, null=True)
    address_line_2 = models.CharField(max_length=250, blank=True, null=True)
    country = models.CharField(max_length=50, blank=True, null=True)
    state = models.CharField(max_length=50, blank=True, null=True)
    city = models.CharField(max_length=50, blank=True, null=True)
    pin_code = models.CharField(max_length=10, blank=True, null=True)
    order_count = models.IntegerField(default=0)
    money_spent = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    paying_customer = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    modified_at = models.DateTimeField(auto_now=True)

    def full_address(self):
        return f'{self.address_line_1}, {self.address_line_2}'

    def __str__(self):
        return self.user.email

class UserIPAddress(models.Model):
    user = ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    ip_address = models.GenericIPAddressField()
    country_name = models.CharField(max_length=100, blank=True, null=True)
    country_code = models.CharField(max_length=10, blank=True, null=True)
    latitude = models.CharField(max_length=50, blank=True, null=True)
    longitude = models.CharField(max_length=50, blank=True, null=True)
    currency = models.JSONField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        if self.user:
            return f"{self.user.email} - {self.ip_address}"
        return f"Anonymous - {self.ip_address}"
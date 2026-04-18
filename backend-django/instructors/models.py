from django.db import models
from users.models import User
from django_ckeditor_5.fields import CKEditor5Field




class Instructor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    name = models.CharField(max_length=50, blank=True, null=True)
    designation = models.CharField(max_length=100, blank=True, null=True)
    bio = CKEditor5Field('Bio', config_name='extends')
    profile_picture = models.ImageField(upload_to='instructor_profile_pictures/', blank=True)
    contact_number = models.CharField(max_length=20, blank=True)
    facebook_link = models.URLField(max_length=200, blank=True, null=True)
    linkedin_link = models.URLField(max_length=200, blank=True, null=True)
    github_link = models.URLField(max_length=200, blank=True, null=True)
    youtube_link = models.URLField(max_length=200, blank=True, null=True)
    instagram_link = models.URLField(max_length=200, blank=True, null=True)
    joined_on = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.username
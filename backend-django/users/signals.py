from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from .models import User, UserProfile
from allauth.socialaccount.models import SocialApp

@receiver(post_save, sender=User)
def post_save_create_profile_receiver(sender, instance, created, **kwargs):
    print(created)
    if created:
        UserProfile.objects.create(user=instance)
    else:
        try:
            profile = UserProfile.objects.get(user=instance)
            profile.save()
        except:
            # Create the userprofile if not exist
            UserProfile.objects.create(user=instance)


@receiver(pre_save, sender=User)
def pre_save_profile_receiver(sender, instance, **kwargs):
    pass

@receiver(post_save, sender=SocialApp)
def prevent_duplicate_social_apps(sender, instance, created, **kwargs):
    if created:
        # Only after instance is created and saved (has an ID)
        existing_apps = SocialApp.objects.filter(
            provider=instance.provider,
            sites__in=instance.sites.all()
        ).exclude(id=instance.id)
        if existing_apps.exists():
            raise ValueError(f"A SocialApp with provider '{instance.provider}' already exists for one of the selected sites.")
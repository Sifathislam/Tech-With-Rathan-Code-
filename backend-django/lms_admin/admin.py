from django.contrib import admin
from .models import ClientReview

# Register your models here.
class ClientReviewAdmin(admin.ModelAdmin):
    list_display = ('name', 'rating', 'project_url')
    search_fields = ('name', 'review')
    list_filter = ('rating',)

admin.site.register(ClientReview, ClientReviewAdmin)
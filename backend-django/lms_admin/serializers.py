from rest_framework import serializers
from .models import ClientReview

class ClientReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientReview
        fields = ['id', 'name','company', 'rating', 'review', 'project_url', 'client_thumb']

    def get_client_thumb(self, obj):
        request = self.context.get('request')
        if obj.client_thumb and hasattr(obj.client_thumb, 'url'):
            return request.build_absolute_uri(obj.client_thumb.url)
        return None
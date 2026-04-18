from rest_framework import serializers
from .models import (
    SMTPConfiguration, EmailCampaign, BlukEmailLog, 
    CampaignRecipient, EmailTemplate
)
from django.contrib.auth import get_user_model

User = get_user_model()

# ==================== SMTP Configuration Serializer ====================
class SMTPConfigurationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = SMTPConfiguration
        fields = ['id', 'name', 'smtp_type', 'host', 'port', 'username', 
                  'password', 'use_tls', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']
    
    def create(self, validated_data):
        password = validated_data.pop('password', None)
        instance = SMTPConfiguration(**validated_data)
        if password:
            instance.password = password  # Uses property setter for encryption
        instance.save()
        return instance
    
    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.password = password  # Uses property setter for encryption
        instance.save()
        return instance

# ==================== Campaign Recipient Serializer ====================
class CampaignRecipientSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_name = serializers.SerializerMethodField()
    batch_name = serializers.CharField(source='batch.name', read_only=True)
    
    class Meta:
        model = CampaignRecipient
        fields = ['id', 'campaign', 'user', 'user_email', 'user_name', 
                  'batch', 'batch_name', 'added_at']
        read_only_fields = ['added_at']
    
    def get_user_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or obj.user.username

# ==================== Email Campaign Serializer ====================
class EmailCampaignSerializer(serializers.ModelSerializer):
    smtp_config_name = serializers.CharField(source='smtp_config.name', read_only=True)
    
    # Statistics
    total_opened = serializers.SerializerMethodField()
    total_clicked = serializers.SerializerMethodField()
    open_rate = serializers.SerializerMethodField()
    click_rate = serializers.SerializerMethodField()
    
    # Batch IDs for creation
    batch_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False
    )
    
    class Meta:
        model = EmailCampaign
        fields = [
            'id', 'title', 'email_type', 'subject', 'body', 
            'smtp_config', 'smtp_config_name', 'status', 
            'scheduled_at', 'created_at', 'updated_at', 'sent_at', 
            'completed_at', 'batch_size', 'batch_delay',
            'total_recipients', 'total_sent', 'total_failed',
            'total_opened', 'total_clicked', 'open_rate', 'click_rate',
            'batch_ids'
        ]
        read_only_fields = ['created_at', 'updated_at', 'sent_at', 
                           'completed_at', 'total_recipients', 
                           'total_sent', 'total_failed']
    
    def get_total_opened(self, obj):
        return obj.logs.filter(status='opened').count()
    
    def get_total_clicked(self, obj):
        return obj.logs.filter(status='clicked').count()
    
    def get_open_rate(self, obj):
        if obj.total_sent > 0:
            opened = obj.logs.filter(status='opened').count()
            return round((opened / obj.total_sent) * 100, 2)
        return 0.0
    
    def get_click_rate(self, obj):
        if obj.total_sent > 0:
            clicked = obj.logs.filter(status='clicked').count()
            return round((clicked / obj.total_sent) * 100, 2)
        return 0.0

# ==================== Create Campaign Serializer ====================
class CreateCampaignSerializer(serializers.ModelSerializer):
    batch_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=True,
        help_text="List of batch IDs to send emails to"
    )
    
    class Meta:
        model = EmailCampaign
        fields = [
            'title', 'email_type', 'subject', 'body', 
            'batch_size', 'batch_delay', 'batch_ids'
        ]
    
    def validate_batch_ids(self, value):
        """Validate that batch IDs exist"""
        if not value:
            raise serializers.ValidationError("At least one batch must be selected")
        
        # Import here to avoid circular imports
        from live_course.models import Batch
        
        existing_batches = Batch.objects.filter(id__in=value).count()
        if existing_batches != len(value):
            raise serializers.ValidationError("Some batch IDs are invalid")
        
        return value
    
    def validate_batch_size(self, value):
        """Validate batch size"""
        if value < 1 or value > 100:
            raise serializers.ValidationError("Batch size must be between 1 and 100")
        return value
    
    def validate_batch_delay(self, value):
        """Validate batch delay"""
        if value < 30 or value > 600:
            raise serializers.ValidationError("Batch delay must be between 30 and 600 seconds")
        return value

# ==================== Bulk Email Log Serializer ====================
class BlukEmailLogSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_name = serializers.SerializerMethodField()
    campaign_title = serializers.CharField(source='campaign.title', read_only=True)
    
    class Meta:
        model = BlukEmailLog
        fields = [
            'id', 'campaign', 'campaign_title', 'user', 'user_email', 
            'user_name', 'status', 'tracking_id', 'sent_at', 
            'opened_at', 'clicked_at', 'created_at', 'error_message',
            'retry_count', 'batch_number'
        ]
        read_only_fields = ['tracking_id', 'created_at']
    
    def get_user_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or obj.user.username

# ==================== Email Template Serializer ====================
class EmailTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailTemplate
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']

# ==================== Dashboard Stats Serializer ====================
class DashboardStatsSerializer(serializers.Serializer):
    total_campaigns = serializers.IntegerField()
    total_sent = serializers.IntegerField()
    total_opened = serializers.IntegerField()
    total_clicked = serializers.IntegerField()
    total_failed = serializers.IntegerField()
    open_rate = serializers.FloatField()
    click_rate = serializers.FloatField()
    recent_campaigns = EmailCampaignSerializer(many=True)
    campaign_stats = serializers.ListField()
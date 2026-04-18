from django.contrib import admin
from .models import AbandonedCartEmail, EmailSendingTime, EmailTemplate, WorkFlow, WorkflowStep, EmailLog, WorkflowQueue


@admin.register(AbandonedCartEmail)
class AbandonedCartEmailAdmin(admin.ModelAdmin):
    list_display = ("email", "sending_reason", "created_at")
    list_filter = ("sending_reason", "created_at")
    search_fields = ("email", "sending_reason")
    date_hierarchy = "created_at"
    ordering = ("-created_at",)
    list_per_page = 25


@admin.register(EmailSendingTime)
class EmailSendingTimeAdmin(admin.ModelAdmin):
    list_display = ("name", "created_at")
    search_fields = ("name",)
    list_filter = ("created_at",)
    ordering = ("-created_at",)
    list_per_page = 25


@admin.register(EmailTemplate)
class EmailTemplateAdmin(admin.ModelAdmin):
    list_display = ("name", "subject", "active", "created_at")
    search_fields = ("name", "subject")
    list_filter = ("active", "created_at")
    ordering = ("-created_at",)
    list_editable = ("active",)
    list_per_page = 25


class WorkflowStepInline(admin.TabularInline):
    model = WorkflowStep
    extra = 0
    readonly_fields = ('step_order',)


@admin.register(WorkFlow)
class WorkFlowAdmin(admin.ModelAdmin):
    list_display = ('name', 'sending_reason',
                    'is_visual', 'active', 'created_at')
    list_filter = ('is_visual', 'active', 'sending_reason', 'created_at')
    search_fields = ('name',)
    inlines = [WorkflowStepInline]

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related('steps')


@admin.register(WorkflowStep)
class WorkflowStepAdmin(admin.ModelAdmin):
    list_display = ('workflow', 'step_type', 'step_order', 'created_at')
    list_filter = ('step_type', 'workflow__is_visual')
    search_fields = ('workflow__name',)


@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):
    list_display = ('email_record','template','status','sent_at','opened_at','clicked_at',)
    list_filter = ('status','sent_at','opened_at','clicked_at',)
    search_fields = ('email_record__email','template__name','status','error_message',)
    readonly_fields = ('sent_at','opened_at','clicked_at',)
    date_hierarchy = 'sent_at'
    ordering = ('-sent_at',)


@admin.register(WorkflowQueue)
class WorkflowQueueAdmin(admin.ModelAdmin):
    list_display = ('workflow','email_record','next_step','scheduled_at','status','attempts','created_at','updated_at',)
    list_filter = ('status','scheduled_at','created_at',)
    search_fields = ('workflow__name','email_record__email','next_step__name',)
    readonly_fields = ('created_at','updated_at',)
    date_hierarchy = 'scheduled_at'
    ordering = ('scheduled_at',)
from django.contrib import admin
from .models import (
    SMTPConfiguration, EmailCampaign, BlukEmailLog, 
    CampaignRecipient, EmailTemplate,BlukEmailTemplate
)

# ==================== SMTP Configuration Admin ====================
@admin.register(SMTPConfiguration)
class SMTPConfigurationAdmin(admin.ModelAdmin):
    list_display = ['name', 'smtp_type', 'host', 'port', 'username', 'is_active', 'created_at']
    list_filter = ['smtp_type', 'is_active', 'created_at']
    search_fields = ['name', 'host', 'username']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('name', 'smtp_type', 'is_active')
        }),
        ('SMTP Settings', {
            'fields': ('host', 'port', 'username', 'use_tls','_password')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def save_model(self, request, obj, form, change):
        # Handle password separately as it's encrypted
        super().save_model(request, obj, form, change)

# ==================== Email Campaign Admin ====================
@admin.register(EmailCampaign)
class EmailCampaignAdmin(admin.ModelAdmin):
    list_display = ['title', 'email_type', 'status', 'total_recipients', 
                    'total_sent', 'total_failed', 'created_at']
    list_filter = ['email_type', 'status', 'created_at']
    search_fields = ['title', 'subject']
    readonly_fields = ['created_at', 'updated_at', 'sent_at', 'completed_at',
                       'total_recipients', 'total_sent', 'total_failed']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Campaign Information', {
            'fields': ('title', 'email_type', 'subject', 'body')
        }),
        ('Configuration', {
            'fields': ('smtp_config', 'batch_size', 'batch_delay')
        }),
        ('Status', {
            'fields': ('status', 'scheduled_at')
        }),
        ('Statistics', {
            'fields': ('total_recipients', 'total_sent', 'total_failed'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at', 'sent_at', 'completed_at'),
            'classes': ('collapse',)
        }),
    )
    
    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('smtp_config')

# ==================== Campaign Recipient Admin ====================
@admin.register(CampaignRecipient)
class CampaignRecipientAdmin(admin.ModelAdmin):
    list_display = ['campaign', 'user', 'batch', 'added_at']
    list_filter = ['campaign', 'batch', 'added_at']
    search_fields = ['user__email', 'user__first_name', 'user__last_name', 'campaign__title']
    readonly_fields = ['added_at']
    date_hierarchy = 'added_at'
    
    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('campaign', 'user', 'batch')

# ==================== Bulk Email Log Admin ====================
@admin.register(BlukEmailLog)
class BlukEmailLogAdmin(admin.ModelAdmin):
    list_display = ['campaign', 'user', 'status', 'batch_number', 
                    'sent_at', 'opened_at', 'clicked_at']
    list_filter = ['status', 'batch_number', 'created_at']
    search_fields = ['user__email', 'campaign__title', 'tracking_id']
    readonly_fields = ['tracking_id', 'created_at', 'sent_at', 'opened_at', 'clicked_at']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Email Information', {
            'fields': ('campaign', 'user', 'status', 'batch_number')
        }),
        ('Tracking', {
            'fields': ('tracking_id', 'sent_at', 'opened_at', 'clicked_at')
        }),
        ('Error Information', {
            'fields': ('error_message', 'retry_count'),
            'classes': ('collapse',)
        }),
    )
    
    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.select_related('campaign', 'user')
    
    actions = ['retry_failed_emails']
    
    def retry_failed_emails(self, request, queryset):
        """Admin action to retry failed emails"""
        from .tasks import retry_failed_emails
        
        failed_logs = queryset.filter(status='failed')
        count = failed_logs.count()
        
        for log in failed_logs:
            retry_failed_emails.delay(log.campaign.id)
        
        self.message_user(
            request,
            f'Retrying {count} failed emails'
        )
    
    retry_failed_emails.short_description = 'Retry selected failed emails'

# ==================== Email Template Admin ====================
@admin.register(BlukEmailTemplate)
class BlukEmailTemplateAdmin(admin.ModelAdmin):
    list_display = ['name', 'email_type', 'is_active', 'created_at']
    list_filter = ['email_type', 'is_active', 'created_at']
    search_fields = ['name', 'subject']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Template Information', {
            'fields': ('name', 'email_type', 'is_active')
        }),
        ('Content', {
            'fields': ('subject', 'body')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
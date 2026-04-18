import os
from celery import Celery
from datetime import timedelta
from celery.schedules import crontab
from django.conf import settings
# Set Django settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'freshperience_main.settings')

app = Celery('freshperience_main')

# Load settings with CELERY_ prefix
app.config_from_object('django.conf:settings', namespace='CELERY')


app.conf.enable_utc = False
app.conf.timezone = settings.TIME_ZONE
# Make sure Celery discovers tasks 
app.autodiscover_tasks()

# Celery Beat Schedule
app.conf.beat_schedule = {
    'discover-abandoned-emails': {
        'task': 'emails.tasks.process_abandoned_email',
        'schedule': 300.0,  # Every 5 minutes - creates queue entries
    },
    
    # Main execution engine - runs every minute
    'process-workflow-queue': {
        'task': 'emails.tasks.process_workflow_queue',
        'schedule': 60.0,  # Every 1 minute - processes scheduled queue items
    },
    
    # Cleanup completed queue items - runs daily
    'cleanup-completed-queue': {
        'task': 'emails.tasks.cleanup_completed_queue_items',
        'schedule': 86400.0,  # Daily
    },
    'monitor-email-health': {
        'task': 'emails.tasks.monitor_email_queue_health',
        'schedule': crontab(minute='*/30'),  # Every 30 minutes
    },
    # Cleanup failed queue items - runs every 6 hours
    'cleanup-failed-queue': {
        'task': 'emails.tasks.cleanup_failed_queue_items',
        'schedule': 21600.0,  # Every 6 hours
    },
    'fetch-udemy-reviews-everyday': {
        'task': 'courses.tasks.fetch_udemy_reviews_today',
        'schedule': crontab(minute=5),  # every day at midnight
    },
        'send-scheduled-campaigns': {
        'task': 'emails.tasks.send_scheduled_campaigns',
        'schedule': 300.0,  # Run every 5 minutes
    },
    'cleanup-old-logs': {
        'task': 'emails.tasks.cleanup_old_email_logs',
        'schedule': 86400.0,  # Run daily
        'kwargs': {'days': 90}
    },
}

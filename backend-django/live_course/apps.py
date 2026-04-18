from django.apps import AppConfig


class LiveCourseConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'live_course'
    
    def ready(self):
            import live_course.signals
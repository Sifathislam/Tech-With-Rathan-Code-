# migrations/0002_populate_uuids.py
from django.db import migrations
from django.core.signing import Signer
import uuid

def populate_uuids(apps, schema_editor):
    CourseSection = apps.get_model('courses', 'CourseSection')
    Lesson = apps.get_model('courses', 'Lesson')
    
    for section in CourseSection.objects.filter(uuid__isnull=True):
        section.uuid = str(uuid.uuid4())
        section.save()
    
    for lesson in Lesson.objects.filter(uuid__isnull=True):
        lesson.uuid = str(uuid.uuid4())
        lesson.save()

class Migration(migrations.Migration):
    dependencies = [
        ('courses', '0023_coursesection_uuid_lesson_uuid'),
    ]
    operations = [
        migrations.RunPython(populate_uuids),
    ]
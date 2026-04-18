import csv
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from live_course.models import LiveClassEnrollment, EnrollmentStatus
import os
from django.conf import settings

User = get_user_model()


class Command(BaseCommand):
    help = 'Export enrolled students with their email, first name, and last name to a CSV file'

    def add_arguments(self, parser):
        parser.add_argument(
            '--output',
            type=str,
            default='enrolled_students.csv',
            help='Output CSV file name (default: enrolled_students.csv)'
        )
        parser.add_argument(
            '--status',
            type=str,
            default='completed',
            choices=['pending', 'cancelled', 'completed', 'failed', 'all'],
            help='Filter by enrollment status (default: completed)'
        )

    def handle(self, *args, **options):
        output_file = options['output']
        status_filter = options['status']

        self.stdout.write(self.style.MIGRATE_HEADING(f'\n📚 Starting export of enrolled students...'))
        self.stdout.write(f'Status filter: {status_filter}')
        self.stdout.write(f'Output file: {output_file}\n')

        # Query enrolled students
        enrollments = LiveClassEnrollment.objects.select_related('user', 'live_class', 'batch')
        
        if status_filter != 'all':
            enrollments = enrollments.filter(status=status_filter)
        
        enrollments = enrollments.order_by('user__email')

        total_enrollments_count = enrollments.count()
        self.stdout.write(f'Found {total_enrollments_count} total enrollments\n')

        if total_enrollments_count == 0:
            self.stdout.write(self.style.WARNING('No enrolled students found.'))
            return

        # Get unique students (in case a student is enrolled in multiple classes)
        student_set = set()
        students_list = []
        
        self.stdout.write(self.style.MIGRATE_LABEL('Processing students:'))
        self.stdout.write('-' * 60)
        
        for enrollment in enrollments:
            self.stdout.write(
                    f'Enrollment ==> {enrollment.batch.id}')
            if enrollment.batch.id == 5:
                user = enrollment.user
                if user.email not in student_set:
                    student_set.add(user.email)
                    students_list.append({
                        'email': user.email,
                        'first_name': user.first_name,
                        'last_name': user.last_name
                    })
                    self.stdout.write(
                        f'✓ Added: {user.first_name} {user.last_name} ({user.email})'
                    )
                else:
                    self.stdout.write(
                        f'  Skipped (duplicate): {user.email}'
                    )
            else:
                 self.stdout.write(
                        f'  Skipped another batch'
                    )


        # Write to CSV
        self.stdout.write('\n' + '-' * 60)
        self.stdout.write(self.style.MIGRATE_LABEL(f'\n📝 Writing to CSV file: {output_file}'))

        with open(output_file, 'w', newline='', encoding='utf-8') as csvfile:
            fieldnames = ['Email', 'First Name', 'Last Name']
            writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
            
            writer.writeheader()
            
            for student in students_list:
                writer.writerow({
                    'Email': student['email'],
                    'First Name': student['first_name'],
                    'Last Name': student['last_name']
                })

        total_students = len(students_list)
        
        self.stdout.write('\n' + '=' * 60)
        self.stdout.write(
            self.style.SUCCESS(
                f'✅ Successfully exported {total_students} unique students to {output_file}'
            )
        )
        self.stdout.write('=' * 60 + '\n')
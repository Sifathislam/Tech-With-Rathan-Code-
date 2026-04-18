from django.core.management.base import BaseCommand
from users.models import User
import csv
from django.utils import timezone


class Command(BaseCommand):
    help = 'Export all active users (name and email) to a CSV file'

    def handle(self, *args, **options):
        # Generate filename with timestamp
        timestamp = timezone.now().strftime('%Y%m%d_%H%M%S')
        filename = f'active_users_{timestamp}.csv'
        
        # Fetch all active users
        active_users = User.objects.filter(is_active=True).order_by('first_name', 'last_name')
        user_count = active_users.count()
        
        if user_count == 0:
            self.stdout.write(self.style.WARNING('No active users found in the database.'))
            return
        
        # Create CSV file
        with open(filename, 'w', newline='', encoding='utf-8') as csvfile:
            writer = csv.writer(csvfile)
            
            # Write header
            writer.writerow(['First Name', 'Last Name', 'Email Address'])
            
            # Write user data
            count = 0
            for user in active_users:
                first_name = user.first_name or ""
                last_name = user.last_name or ""
                count += 1
                self.stdout.write(f"Saved --> {count}")
                writer.writerow([first_name, last_name, user.email])
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully exported {user_count} active users to {filename}'
            )
        )
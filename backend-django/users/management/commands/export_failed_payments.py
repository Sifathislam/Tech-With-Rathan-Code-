import csv
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db.models import Q, Exists, OuterRef
from live_course.models import Payment, PaymentStatus

User = get_user_model()

class Command(BaseCommand):
    help = 'Export users who attempted payment but never successfully paid'

    def handle(self, *args, **kwargs):
        # Subquery to check if user has any successful payment
        has_successful_payment = Payment.objects.filter(
            order__user=OuterRef('pk'),
            status=PaymentStatus.SUCCESS
        )
        
        # Get users who have failed OR pending payments but NO successful payments
        users_never_paid = User.objects.filter(
            Q(live_orders__payments__status=PaymentStatus.FAILED) | 
            Q(live_orders__payments__status=PaymentStatus.PENDING)
        ).exclude(
            Exists(has_successful_payment)
        ).distinct()
        
        csv_filename = 'users_never_paid_new.csv'
        
        with open(csv_filename, 'w', newline='', encoding='utf-8') as csvfile:
            csv_writer = csv.writer(csvfile)
            csv_writer.writerow(['Email', 'First Name', 'Last Name'])
            
            for user in users_never_paid:
                csv_writer.writerow([
                    user.email,
                    user.first_name,
                    user.last_name
                ])
        
        self.stdout.write(self.style.SUCCESS(
            f'CSV file created: {csv_filename}'
        ))
        self.stdout.write(self.style.SUCCESS(
            f'Total users who never paid: {users_never_paid.count()}'
        ))
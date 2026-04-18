from orders.models import Order
from users.models import User
from django.core.management.base import BaseCommand



class Command(BaseCommand):
    help = 'Update orders with USD currency to INR currency'

    def handle(self, *args, **options):
        orders = Order.objects.filter(is_ordered=True)
        updated_count = 0
        for order in orders:
            if order.total > 100 and order.payment:
                order.payment.currency = 'INR'
                order.payment.save()
                updated_count += 1
                print("Updated Order ID:", order.id, "to INR")
            else:
                order.payment.currency = 'USD'
                order.payment.save()
                updated_count += 1
                print("Updated Order ID:", order.id, "to USD")


        self.stdout.write(self.style.SUCCESS(f'Successfully updated {updated_count} orders from USD to INR.'))
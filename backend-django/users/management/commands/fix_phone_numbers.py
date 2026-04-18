import csv
from django.core.management.base import BaseCommand, CommandError
from users.models import User
from orders.models import Order  # adjust app name if needed


class Command(BaseCommand):
    help = 'Import phone numbers from a CSV file and update Orders and Users.'

    def add_arguments(self, parser):
        parser.add_argument('csv_file', type=str, help='Path to the CSV file')

    def handle(self, *args, **options):
        csv_file = options['csv_file']

        try:
            with open(csv_file, newline='', encoding='utf-8-sig') as f:
                reader = csv.DictReader(f)
                print("reader data",reader.fieldnames)

                if 'Order ID' not in reader.fieldnames or 'Billing Phone' not in reader.fieldnames:
                    raise CommandError("CSV must have 'Order ID' and 'Billing Phone' columns")

                updated_orders, updated_users, skipped = 0, 0, 0

                for row in reader:
                    print("row data",row)
                    order_id = row.get('Order ID')
                    phone = row.get('Billing Phone')

                    if not order_id or not phone:
                        self.stdout.write(self.style.WARNING(f"Skipping row with missing data: {row}"))
                        skipped += 1
                        continue

                    try:
                        order = Order.objects.get(order_number=order_id)

                        # Clean phone number (remove scientific notation, spaces, etc.)
                        if isinstance(phone, float):
                            phone = str(int(phone))
                        phone = str(phone).strip()

                        if "e+" in phone.lower():
                            self.stdout.write(self.style.WARNING(f"Invalid phone format for order {order_id}, skipping."))
                            skipped += 1
                            continue

                        # # Update order phone number
                        order.phone_number = phone
                        order.save()
                        updated_orders += 1

                        # If user exists, update their phone number too
                        if order.user:
                            user = order.user
                            user.phone_number = phone
                            user.save()

                            updated_users += 1

                        self.stdout.write(self.style.SUCCESS(
                            f"Updated Order {order_id} (and User {order.user.id if order.user else 'N/A'}) with phone {phone}"
                        ))

                    except Order.DoesNotExist:
                        self.stdout.write(self.style.WARNING(f"No order found for Order ID {order_id}, skipping."))
                        skipped += 1
                    except Exception as e:
                        self.stderr.write(f"Error updating Order ID {order_id}: {e}")
                        skipped += 1

                self.stdout.write(self.style.SUCCESS(
                    f"Finished! {updated_orders} orders updated, {updated_users} users updated, {skipped} skipped."
                ))

        except FileNotFoundError:
            raise CommandError(f"File {csv_file} does not exist")

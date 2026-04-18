import csv
from django.core.management.base import BaseCommand
from django.utils.timezone import make_aware
from datetime import datetime
from orders.models import Enrollment, Order, OrderItem, Payment
from users.models import User
from courses.models import Course
from django.db.models import Q
from dateutil import parser
from django.utils.timezone import make_aware
from datetime import datetime

def parse_date(date_str):
    """
    Parse any WooCommerce date/time string and return a timezone-aware datetime.
    Supports:
      - dd/mm/yyyy or mm/dd/yyyy formats
      - 2-digit or 4-digit years
      - ISO 8601 with timezone offsets (+05:30)
      - AM/PM formats
    """
    date_str = date_str.strip()
    try:
        dt = parser.parse(date_str)
        # If naive, convert to aware using Django timezone
        if dt.tzinfo is None:
            dt = make_aware(dt)
        return dt
    except Exception:
        raise ValueError(f"Unrecognized date format: {date_str}")
class Command(BaseCommand):
    help = 'Import WooCommerce orders from CSV'

    def add_arguments(self, parser):
        parser.add_argument('csv_file', type=str, help='Path to the order CSV file')

    def handle(self, *args, **kwargs):
        csv_file = kwargs['csv_file']
        count = 0
        skipped = 0

        def parse_order_date(date_str):
            date_str = date_str.strip()
            formats = [
                "%d/%m/%Y %H:%M:%S",
                "%d/%m/%Y %H:%M",
                "%d/%m/%y %H:%M",
                "%m/%d/%Y %H:%M:%S",
                "%m/%d/%Y %H:%M",     # handles 9/13/2023 7:29 and 9/14/2023 16:14
            ]
            for fmt in formats:
                try:
                    return make_aware(datetime.strptime(date_str, fmt))
                except ValueError:
                    continue
            raise ValueError(f"Unrecognized date format: {date_str}")

        with open(csv_file, newline='', encoding='utf-8-sig') as file:
            reader = csv.DictReader(file)
            for row in reader:
                try:
                    order_id = int(row['Order ID'])
                    order_key = row['Order Key'].strip()
                    raw_date = row['Order Date'].strip()
                    order_status = row['Order Status'].replace('wc-', '').capitalize()
                    currency = row['Order Currency']
                    payment_title = row['Payment Method Title']
                    total = float(row['Order Total'].replace(',', ''))
                    email = row['Billing Email Address'].strip().lower()
                    phone = row['Billing Phone'].strip()
                    transaction_id = row['Transaction ID'].strip()
                    wp_user_id = row.get('Customer User ID', '').strip()

                    # Convert date
                    # order_date = make_aware(datetime.strptime(raw_date, '%d/%m/%y %H:%M'))
                    order_date = parse_order_date(raw_date)

                    
                    # Get user
                    user = None
                    if wp_user_id.isdigit():
                        user = User.objects.filter(wp_user_id=int(wp_user_id)).first()
                    elif "@" in wp_user_id:
                        user = User.objects.filter(email__iexact=wp_user_id).first()
                    

                    if not user:
                        skipped += 1
                        self.stdout.write(self.style.WARNING(f"⚠️ Skipped - User not found for {email}"))
                        continue

                    # Map payment method
                    if 'stripe' in payment_title.lower():
                        method = 'Stripe'
                    elif 'razorpay' in payment_title.lower():
                        method = 'Razorpay'
                    else:
                        method = 'Other'

                    # Create Payment
                    payment, _ = Payment.objects.get_or_create(
                        user=user,
                        transaction_id=transaction_id,
                        defaults={
                            'payment_method': method,
                            'total': total,
                            'currency': currency,
                            'payment_status': order_status,
                        }
                    )

                    if total >= 0 and order_status in ['Completed']:
                        is_ordered = True
                    else:
                        is_ordered = False

                    # Create Order
                    order, created = Order.objects.update_or_create(
                        order_number=order_id,
                        defaults={
                            'user': user,
                            'payment': payment,
                            'order_key': order_key,
                            'email': email,
                            'phone_number': phone,
                            'full_name': f"{row['Billing First Name']} {row['Billing Last Name']}",
                            'address': row['Billing Address 1'],
                            'city': row['Billing City'],
                            'state': row['Billing State'],
                            'country': row['Billing Country'],
                            'pin_code': row['Billing Postcode'],
                            'total': total,
                            'order_status': order_status,
                            'is_ordered': is_ordered,
                            'order_date': order_date
                        }
                    )

                    # Add courses
                    for i in range(1, 5):
                        course_id = row.get(f'Course{i}', '').strip()
                        price_str = row.get(f'Item Cost {i}', '').strip().replace(',', '')

                        if course_id and price_str:
                            try:
                                price = float(price_str)
                            except ValueError:
                                self.stdout.write(self.style.WARNING(
                                    f"⚠️ Skipped course item for order {order_id} due to invalid price: {price_str}"
                                ))
                                continue
                            
                            if course_id == '3536':
                                for cid in ['1494', '1619', '3368']:    
                                    course = Course.objects.filter(course_old_id=cid).first()
                                    if course:
                                        OrderItem.objects.get_or_create(
                                            order=order,
                                            course=course,
                                            defaults={'price': price}
                                        )

                                        try:
                                            if is_ordered == True:
                                                Enrollment.objects.update_or_create(
                                                user=user,
                                                course=course,
                                                defaults={
                                                    'order_item': OrderItem.objects.filter(order=order, course=course).first(),
                                                    'enrollment_date': order_date,
                                                    'course_status': "enrolled",
                                                    'status': "Approved"
                                                }
                                                )
                                                print(f"Enrolled user {user.email} in course {course.title}")
                                        except Exception as e:
                                            self.stdout.write(self.style.ERROR(
                                                f"❌ Error enrolling user {user.email} in course {course.title}: {e}"
                                            ))
                            else:
                                course = Course.objects.filter(course_old_id=course_id).first()
                                if course:
                                    OrderItem.objects.get_or_create(
                                        order=order,
                                        course=course,
                                        defaults={'price': price}
                                    )
                                    if is_ordered == True:
                                        Enrollment.objects.update_or_create(
                                            user=user,
                                            course=course,
                                            defaults={
                                                'order_item': OrderItem.objects.filter(order=order, course=course).first(),
                                                'enrollment_date': order_date,
                                                'course_status': 'enrolled',
                                                'status': 'Approved'
                                            }
                                        )
                    count += 1

                except Exception as e:
                    self.stdout.write(self.style.ERROR(f"Error importing order {row.get('Order ID')}: {e}"))
                    skipped += 1

        self.stdout.write(self.style.SUCCESS(f"✅ Imported {count} orders"))
        self.stdout.write(self.style.WARNING(f"⚠️ Skipped {skipped} rows"))  
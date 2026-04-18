import csv
from datetime import datetime
from decimal import Decimal
from django.core.management.base import BaseCommand
from django.utils.timezone import make_aware
from users.models import User, UserProfile  # Make sure to import UserProfile
from django.db import transaction
from dateutil import parser


class Command(BaseCommand):
    help = 'Import users from a CSV file'

    def add_arguments(self, parser):
        parser.add_argument('csv_file', type=str)

    def handle(self, *args, **options):
        csv_file_path = options['csv_file']
        imported = 0

        def parse_date(date_str):
            date_str = date_str.strip()
            formats = [
                "%d/%m/%Y  %I:%M:%S %p",  # e.g. 03/06/2023  9:49:59 PM
                "%d/%m/%Y %H:%M:%S",      # e.g. 03/06/2023 21:49:59
                "%d/%m/%Y %H:%M",         # e.g. 03/06/2023 21:49
                "%d/%m/%y %H:%M",         # e.g. 10/10/21 11:24

                # Added US-style formats (month/day/year)
                "%m/%d/%Y %I:%M:%S %p",   # 9/13/2023 7:29:59 PM
                "%m/%d/%Y %I:%M %p",      # 9/13/2023 7:29 PM
                "%m/%d/%Y %H:%M:%S",      # 9/14/2023 16:14:59
                "%m/%d/%Y %H:%M",         # 9/14/2023 16:14
            ]
            for fmt in formats:
                try:
                    return make_aware(datetime.strptime(date_str, fmt))
                except ValueError:
                    continue
            raise ValueError(f"Unrecognized date format: {date_str}")

        with open(csv_file_path, newline='', encoding='utf-8-sig') as csvfile:
            reader = csv.DictReader(csvfile)
            with transaction.atomic():
                for row in reader:
                    try:
                        email = row.get('User Email', '').strip()
                        if not email:
                            continue
                        wp_user_id = row.get('wp_user_id', '').strip()
                        username = row.get('Username', '').strip()
                        first_name = row.get('First Name', '').strip()
                        last_name = row.get('Last Name', '').strip()
                        phone_number = row.get('phone_number', '').strip()
                        money_spent = Decimal(row.get('wc_money_spent_wp', '0').strip() or '0')
                        if money_spent < 100:
                            money_spent *= Decimal('80')

                        try:
                            date_joined = parse_date(row.get("User Registered", ""))
                        except ValueError:
                            self.stderr.write(f"Invalid User Registered date for {email}: {row.get('User Registered', '')}")
                            continue

                        user, created = User.objects.update_or_create(
                            email=email,
                            defaults={
                                'wp_user_id': wp_user_id if wp_user_id else None,
                                'username': username,
                                'first_name': first_name,
                                'last_name': last_name,
                                'phone_number': phone_number,
                                'date_joined': date_joined,
                                'is_active': True,
                                'role': row.get('User Role', 'subscriber').split('|')[0].lower(),
                            }
                        )

                        if created:
                            generated_password = f"Welcome@2025"
                            user.set_password(generated_password)
                            user.save()

                        # Parse and sanitize profile fields
                        billing_phone = str(row.get('phone_number', '')).strip()
                        try:
                            if 'e+' in billing_phone.lower():
                                billing_phone = f"{int(float(billing_phone))}"
                        except:
                            billing_phone = ""

                        # Update or create UserProfile
                        UserProfile.objects.update_or_create(
                            user=user,
                            defaults={
                                'address_line_1': row.get('billing_address_1', '').strip(),
                                'city': row.get('billing_city', '').strip(),
                                'state': row.get('billing_state', '').strip(),
                                'pin_code': row.get('billing_postcode', '').strip(),
                                'country': row.get('billing_country', '').strip(),
                                'money_spent': money_spent,
                                'order_count': row.get('order_count', '0').strip() or '0',
                                'paying_customer': row.get('paying_customer', '0').strip() == '1',
                            }
                        )
                        imported += 1

                    except Exception as e:
                        self.stderr.write(f"Error processing row: {row}")
                        self.stderr.write(str(e))
                        continue

        self.stdout.write(self.style.SUCCESS(f'Successfully imported {imported} users.'))

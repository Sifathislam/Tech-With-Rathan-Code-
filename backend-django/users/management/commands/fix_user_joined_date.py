from django.core.management.base import BaseCommand
from django.utils import timezone
from users.models import User
from datetime import datetime


class Command(BaseCommand):
    help = "Fix users with future join dates by swapping month and day"

    def handle(self, *args, **kwargs):
        today = timezone.now()
        future_users = User.objects.filter(date_joined__gt=today)

        if not future_users.exists():
            self.stdout.write(self.style.WARNING("No users found with a future joined date"))
            return

        updated_count = 0

        for user in future_users:
            old_date = user.date_joined

            try:
                # Swap month and day
                corrected_date = datetime(
                    year=old_date.year,
                    month=old_date.day,   # day becomes month
                    day=old_date.month,   # month becomes day
                    hour=old_date.hour,
                    minute=old_date.minute,
                    second=old_date.second,
                    tzinfo=old_date.tzinfo
                )

                # Save back to DB
                user.date_joined = corrected_date
                user.save(update_fields=["date_joined"])
                updated_count += 1

                self.stdout.write(self.style.SUCCESS(
                    f"Fixed {user.email}: {old_date} → {corrected_date}"
                ))

            except ValueError as e:
                self.stdout.write(self.style.ERROR(
                    f"Could not fix {user.email}: invalid date after swap ({e})"
                ))

        self.stdout.write(self.style.SUCCESS(
            f"Finished! Corrected {updated_count} user join dates."
        ))

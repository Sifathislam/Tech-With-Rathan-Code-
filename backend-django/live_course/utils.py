 
from .models import  LiveClassOrder, LiveClassCountryWisePrice, AddonCountryWisePrice
from django.utils import timezone
from decimal import Decimal

def get_country_code(user, ip):
    """Get user's country code - implement based on your user model"""
    return "US"  # Default fallback
def calculate_total(live_class, batch, addons, country_code, discount_percentage=0):
    """Calculate order total with country-specific pricing and discount"""

    # Get live class price
    price = LiveClassCountryWisePrice.objects.filter(
        live_class=live_class,
        country_code=country_code
    ).first()

    if not price:
        raise ValueError(f"Price not configured for country: {country_code}")

    # Get base amount based on batch type
    base_amount = (
        price.weekend_amount if batch.batch_type == "weekend" else price.weekday_amount
    )

    # Calculate addon total
    addon_prices = AddonCountryWisePrice.objects.filter(
        addon__in=addons,
        country_code=country_code
    )

    if addon_prices.count() != len(addons):
        raise ValueError(f"Addon price not configured for country: {country_code}")

    addon_total = sum(price.amount for price in addon_prices)

    # Calculate subtotal before discount
    subtotal = base_amount + addon_total

    if discount_percentage and discount_percentage > 0:
        discount_amount = (Decimal(str(discount_percentage)) / Decimal('100')) * subtotal
        total = subtotal - discount_amount
    else:
        total = subtotal

    # Return as Decimal with 2 decimal places
    return total.quantize(Decimal('0.01'))


def generate_order_number():
    now = timezone.now()
    month = now.strftime("%m")   # e.g. 10
    year = now.strftime("%y")    # e.g. 25
    prefix = "TWR"

    # Get the last order for this month-year prefix
    last_order = LiveClassOrder.objects.filter(order_number__startswith=f"{prefix}{month}{year}").order_by('id').last()

    if last_order and last_order.order_number:
        try:
            last_seq = int(last_order.order_number[-4:])  # last 4 digits
            new_seq = last_seq + 1
        except ValueError:
            new_seq = 1001
    else:
        new_seq = 1001

    return f"{prefix}{month}{year}{new_seq:04d}"





from django.utils import timezone
from .models import EnrollmentStatus
from .email_utils import (
    send_payment_success_email,
    send_enrollment_confirmation_email,
    send_admin_enrollment_success_email,
)
def handle_successful_payment(payment):

    order = payment.order
    user = order.user
    enrollment = None

    try:
        enrollment = order.liveclassenrollment
    except Exception:
        from .models import LiveClassEnrollment
        enrollment = LiveClassEnrollment.objects.filter(order=order).first()

    if not enrollment:
        print(f"No enrollment found for order {order.order_number}")
        return

    addons_data = []
    if order.addons.exists():
        for addon in order.addons.all():
            addon_info = {
                "id": addon.id,
                "title": addon.title,
                "description": addon.description,
            }
            addons_data.append(addon_info)

    # Update order
    order.is_paid = True
    order.paid_at = timezone.now()
    order.save(update_fields=["is_paid", "paid_at"])

    # Update enrollment
    enrollment.status = EnrollmentStatus.COMPLETED
    enrollment.enrolled_at = timezone.now()
    enrollment.save(update_fields=["status", "enrolled_at"])

    # Currency and symbol logic (fallback)
    currency_code = payment.price_info.get("currency", "INR") if payment.price_info else "INR"
    currency_symbol = "₹" if currency_code.upper() == "INR" else "$"
    amount_paid = str(payment.amount)
    transaction_id = payment.transaction_id

    # Send success emails
    try:
        send_payment_success_email(
            user=user,
            order=order,
            batch=order.batch,
            live_class=order.live_class,
            addons=addons_data,
            amount=amount_paid,
            currency=currency_symbol,
            transaction_id=transaction_id,
            payment=payment,
        )
    except Exception as e:
        print(f"Failed to send payment success email: {str(e)}")

    try:
        send_enrollment_confirmation_email(
            user=user,
            enrollment=enrollment,
            batch=order.batch,
            live_class=order.live_class,
            addons=addons_data,
            amount=amount_paid,
            currency=currency_symbol,
            payment=payment,
        )
    except Exception as e:
        print(f"Failed to send enrollment confirmation email: {str(e)}")

    try:
        send_admin_enrollment_success_email(
            user=user,
            order=order,
            batch=order.batch,
            live_class=order.live_class,
            addons=addons_data,
            amount=amount_paid,
            currency=currency_symbol,
            transaction_id=transaction_id,
            payment=payment,
        )
    except Exception as e:
        print(f"Failed to send admin success email: {str(e)}")

    print(f"handle_successful_payment executed for order {order.order_number}")

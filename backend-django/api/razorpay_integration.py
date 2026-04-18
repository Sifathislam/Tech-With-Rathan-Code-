import razorpay
from django.conf import settings
from decimal import Decimal

client = razorpay.Client(auth=(settings.RAZORPAY_API_KEY, settings.RAZORPAY_API_SECRET))

def initiate_payment(amount, currency='INR'):
    # Convert amount to Decimal first, then quantize
    amount_decimal = Decimal(str(amount))
    amount_in_subunits = int((amount_decimal * 100).quantize(Decimal('1')))
    
    DATA = {
        "amount": amount_in_subunits,
        "currency": currency,
        "receipt": f"receipt_{amount_in_subunits}",
        "notes": {
            "key1": "value3",
            "key2": "value2"
        }
    }
    response = client.order.create(data=DATA)
    return response
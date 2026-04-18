from django.conf import settings
import stripe
stripe.api_key = settings.STRIPE_SECRET_KEY

    
def verify_stripe_payment(session_id):
        """Verify Stripe payment session"""
        try:
            session = stripe.checkout.Session.retrieve(session_id)
            
            if session.payment_status == 'paid':
                return {
                    'success': True,
                    'transaction_id': session.payment_intent,
                    'order_id': session.metadata.get('order_number'),
                    'amount': session.amount_total / 100
                }
            return {'success': False, 'error': 'Payment not completed'}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}

def verify_razorpay_payment(payment_id, order_id, signature):
        """Verify Razorpay payment signature"""
        try:
            import razorpay
            
            client = razorpay.Client(auth=(settings.RAZORPAY_API_KEY, settings.RAZORPAY_API_SECRET))
            
            params_dict = {
                'razorpay_payment_id': payment_id,
                'razorpay_order_id': order_id,
                'razorpay_signature': signature
            }
            
            client.utility.verify_payment_signature(params_dict)
            
            payment = client.payment.fetch(payment_id)
            
            if payment['status'] == 'captured':
                return {
                    'success': True,
                    'transaction_id': payment_id,
                    'order_id': payment['notes'].get('order_id'),
                    'amount': payment['amount'] / 100
                }
            return {'success': False, 'error': 'Payment not captured'}
            
        except Exception as e:
            return {'success': False, 'error': str(e)}
    
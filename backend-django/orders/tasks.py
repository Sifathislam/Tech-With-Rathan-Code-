# tasks.py (Celery task)
from celery import shared_task
import json
from .models import SubscriptionHistory,SubscriptionPlan,UserSubscription,CountryWiseSubscriptionPrice
from emails.models import AbandonedCartEmail
from .utils import  create_user_subscription, send_subscription_email
from django.utils import timezone
from datetime import datetime, timezone as dt_timezone
from lms_admin.utils import convert_currency
from users.models import UserProfile
from decimal import Decimal
from .utils import update_subscription,get_plan_info
from datetime import timedelta
@shared_task
def process_razorpay_webhook(payload):
    
        data = json.loads(payload)
        # print("data===>", data)
        event = data.get('event')
        payload_data = data.get("payload", {})
        # print(payload_data)

        # --- Extract email ---
        email = None
        if "payment" in payload_data:
            email = payload_data["payment"].get("entity", {}).get("email")

        # Delete abandoned cart emails if email exists
        if email:
            AbandonedCartEmail.objects.filter(email=email, sending_reason="subscription").delete()
            print(f"Deleted abandoned cart emails for {email}")
        else:
            print("No email found in webhook payload, nothing deleted")
       
        # Activation (first time)
        if event == 'subscription.activated':
            subscription = data['payload']['subscription']['entity']
            payment = data['payload']['payment']['entity']
            account_id = data.get('account_id')
            razorpay_subscription_id = subscription['id']
            plan_id = subscription['plan_id']
            customer_id = subscription['customer_id']
            payment_id = payment['id']
            currency = payment['currency']
            payment_amount_paise = payment['amount']  # 12900
            amount = payment_amount_paise / 100  # 129.0 
            print("currency==> ",currency)
            plan_obj = get_plan_info(plan_id)
            plan_obj_name = plan_obj.get('period')
            user_subscription = UserSubscription.objects.filter(razorpay_customer_id=customer_id).first()
            if not user_subscription:
                return {'error': 'UserSubscription not found for customer_id'}           
            user = user_subscription.user
            try:
                create_user_subscription(user, razorpay_subscription_id,payment_id, account_id,plan_id,plan_obj_name,customer_id,currency,amount)
                send_subscription_email(event,user,subscription,amount,currency,plan_obj_name)
                return {'status': 'Subscription activated via webhook'}
            except Exception as e:
                return {'error': str(e)}

        # Recurring charge/renewal
        if event == 'subscription.charged':
            print(event)
            try:
                subscription = data['payload']['subscription']['entity']
                payment = data['payload']['payment']['entity']
                account_id = data.get('account_id')
                razorpay_subscription_id = subscription['id']
                plan_id = subscription['plan_id']
                customer_id = subscription['customer_id']
                payment_id = payment['id']
                currency = payment['currency']
                payment_amount_paise = payment['amount']  # 12900
                amount = payment_amount_paise / 100  # 129.0            
                end_at = datetime.fromtimestamp(subscription["current_end"], tz=dt_timezone.utc) if subscription.get('current_end') else None
                user_subscription = UserSubscription.objects.filter(razorpay_subscription_id=razorpay_subscription_id).first()
                user = user_subscription.user if user_subscription else None
                today = timezone.localdate()
                plan_obj = get_plan_info(plan_id)
                plan_obj_name = plan_obj.get('period')

                if user_subscription and user_subscription.end_date and (user_subscription.end_date.date() - timedelta(days=1)) <= today:
                    update_subscription(razorpay_subscription_id,status='active',end_at=end_at,currency=currency,amount=amount,user=user,plan_obj_name=plan_obj_name,payment_id=payment_id)
                    
                    send_subscription_email(event,user,subscription,amount,currency,plan_obj_name)
                    print("Renewd subs")
                    return {'status': 'Subscription renewed'}
            except Exception as e:
                print(e)
        return {'status': 'Unhandled event'}
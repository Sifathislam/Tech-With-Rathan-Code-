import hmac
import hashlib

webhook_secret = "66SQEAEMa3Hbz5XVFjJXfe7D"
payload = '{"entity":"event","account_id":"acc_KJLxx2Hc8WajxB","event":"subscription.charged","contains":["subscription","payment"],"payload":{"subscription":{"entity":{"id":"sub_RVJbzYulQTF3El","entity":"subscription","plan_id":"plan_RCipDZWWGpSQPC","customer_id":"cust_RVJby9ARhRlxOs","status":"active","current_start":1760380200,"current_end":1892399200,"ended_at":null,"quantity":1,"notes":[],"charge_at":1763058600,"start_at":1757820599,"end_at":2688575400,"auth_attempts":0,"total_count":355,"paid_count":2,"customer_notify":true,"created_at":1757820552,"expire_by":null,"short_url":null,"has_scheduled_changes":false,"change_scheduled_at":null,"source":"api","payment_method":"upi","offer_id":null,"remaining_count":353}},"payment":{"entity":{"id":"pay_RSk2JPs0DsrStT","entity":"payment","amount":12900,"currency":"INR","status":"captured","order_id":"order_RSk2IDnAWDA3w3","invoice_id":"inv_RSk2HSJgYqr87f","international":false,"method":"upi","amount_refunded":0,"amount_transferred":0,"refund_status":null,"captured":"1","description":"Recurring Payment via Subscription","card_id":null,"bank":null,"wallet":null,"vpa":"7972308914@ptsbi","email":"zealousvarahamihira1@ysosirius.com","contact":"+919999999999","customer_id":"cust_RVJby9ARhRlxOs","token_id":"token_RHKkbXHUPytce2","notes":[],"fee":2124,"tax":324,"error_code":null,"error_description":null,"acquirer_data":{"rrn":"528787193806"},"emi_plan":null,"created_at":1760311386}}},"created_at":1760401573}'
signature = hmac.new(
    webhook_secret.encode('utf-8'),
    msg=payload.encode('utf-8'),
    digestmod=hashlib.sha256
).hexdigest()

print(signature)

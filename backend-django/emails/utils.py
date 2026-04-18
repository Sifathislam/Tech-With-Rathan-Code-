from .models import EmailSendingTime
from datetime import timedelta

def get_delay_timedelta(delay_time_obj):
    """
    Convert EmailSendingTime to timedelta.
    """
    if not delay_time_obj or not delay_time_obj.delay_time or not delay_time_obj.time_type:
        return timedelta(0)  # No delay, send immediately

    try:
        delay_value = int(delay_time_obj.delay_time)
    except (ValueError, TypeError):
        return timedelta(0)  # Invalid value, treat as no delay

    if delay_time_obj.time_type == EmailSendingTime.MINUTE:
        return timedelta(minutes=delay_value)
    elif delay_time_obj.time_type == EmailSendingTime.HOUR:
        return timedelta(hours=delay_value)
    elif delay_time_obj.time_type == EmailSendingTime.DAY:
        return timedelta(days=delay_value)
    elif delay_time_obj.time_type == EmailSendingTime.WEEK:
        return timedelta(weeks=delay_value)
    elif delay_time_obj.time_type == EmailSendingTime.MONTH:
        return timedelta(days=30 * delay_value)  # Approximate month
    return timedelta(0)


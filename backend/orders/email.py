import logging
import smtplib
from urllib.parse import urlencode

from django.conf import settings
from django.core.mail import send_mail


logger = logging.getLogger(__name__)


def email_delivery_configured():
    return bool(settings.EMAIL_HOST and settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD)


def _send_email(recipient, subject, message):
    if not email_delivery_configured() or not settings.DEFAULT_FROM_EMAIL:
        return False

    try:
        return send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [recipient],
            fail_silently=False,
        ) == 1
    except (smtplib.SMTPException, OSError):
        logger.exception("Could not send customer email.")
        return False


def send_order_confirmation_email(recipient, order_reference, total_amount):
    tracking_url = (
        f"{settings.FRONTEND_URL.rstrip('/')}/track-order?"
        f"{urlencode({'ref': order_reference})}"
    )
    message = (
        "Thank you for your order request with Asili Creations.\n\n"
        f"Order reference: {order_reference}\n"
        f"Estimated total: KSh {total_amount}\n\n"
        "Track your order using this link. You will need the phone number or email "
        "used at checkout to view order details:\n"
        f"{tracking_url}\n\n"
        "Please keep this email for your records."
    )
    return _send_email(
        recipient,
        f"Order request received: {order_reference}",
        message,
    )


def send_order_recovery_code_email(recipient, code, expires_in_minutes):
    message = (
        "Use this one-time code to find your Asili Creations order references:\n\n"
        f"{code}\n\n"
        f"This code expires in {expires_in_minutes} minutes. "
        "If you did not request it, you can ignore this email."
    )
    return _send_email(recipient, "Your Asili Creations order recovery code", message)

"""
M-Pesa Daraja STK Push service (sandbox-ready).
Never fabricates credentials or marks an order paid merely on STK initiation.
"""
import base64
from datetime import datetime

import requests
from django.conf import settings


class MPesaNotConfiguredError(Exception):
    pass


def _base_url() -> str:
    if settings.MPESA_ENVIRONMENT == "production":
        return "https://api.safaricom.co.ke"
    return "https://sandbox.safaricom.co.ke"


def normalize_kenyan_phone(phone: str) -> str:
    digits = "".join(ch for ch in str(phone) if ch.isdigit())
    if digits.startswith("0") and len(digits) == 10:
        return "254" + digits[1:]
    if digits.startswith("254") and len(digits) == 12:
        return digits
    if digits.startswith("7") and len(digits) == 9:
        return "254" + digits
    return digits


def initiate_stk_push(order, phone: str, amount) -> dict:
    if not settings.MPESA_ENABLED:
        raise MPesaNotConfiguredError(
            "Online M-Pesa STK Push is not yet enabled. Please arrange payment manually or via WhatsApp."
        )
    if not all([
        settings.MPESA_CONSUMER_KEY,
        settings.MPESA_CONSUMER_SECRET,
        settings.MPESA_SHORTCODE,
        settings.MPESA_PASSKEY,
        settings.MPESA_CALLBACK_URL,
    ]):
        raise MPesaNotConfiguredError("M-Pesa Daraja credentials are incomplete in environment settings.")

    token_resp = requests.get(
        f"{_base_url()}/oauth/v1/generate?grant_type=client_credentials",
        auth=(settings.MPESA_CONSUMER_KEY, settings.MPESA_CONSUMER_SECRET),
        timeout=15,
    )
    token_resp.raise_for_status()
    access_token = token_resp.json()["access_token"]

    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    password_raw = f"{settings.MPESA_SHORTCODE}{settings.MPESA_PASSKEY}{timestamp}"
    password = base64.b64encode(password_raw.encode()).decode()

    payload = {
        "BusinessShortCode": settings.MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": int(round(float(amount))),
        "PartyA": normalize_kenyan_phone(phone),
        "PartyB": settings.MPESA_SHORTCODE,
        "PhoneNumber": normalize_kenyan_phone(phone),
        "CallBackURL": settings.MPESA_CALLBACK_URL,
        "AccountReference": order.order_reference,
        "TransactionDesc": f"Asili Creations {order.order_reference}",
    }

    resp = requests.post(
        f"{_base_url()}/mpesa/stkpush/v1/processrequest",
        json=payload,
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=20,
    )
    resp.raise_for_status()
    return resp.json()

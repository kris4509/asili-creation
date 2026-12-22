from django.urls import path

from payments.views import MPesaCallbackView, MPesaSTKPushView

urlpatterns = [
    path("mpesa/stk-push/", MPesaSTKPushView.as_view(), name="mpesa-stk-push"),
    path("mpesa/callback/", MPesaCallbackView.as_view(), name="mpesa-callback"),
]

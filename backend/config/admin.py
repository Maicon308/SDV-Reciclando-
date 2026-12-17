from django.conf import settings
from django.contrib.admin import AdminSite
from django.shortcuts import redirect
from two_factor.admin import AdminSiteOTPRequired
from two_factor.utils import default_device

class SDVAdminSite(AdminSiteOTPRequired):
    def has_permission(self, request):
        if not settings.ADMIN_REQUIRE_2FA:
            return AdminSite.has_permission(self, request)
        return super().has_permission(request)

    def login(self, request, extra_context=None):
        if not settings.ADMIN_REQUIRE_2FA:
            return AdminSite.login(self, request, extra_context)
        user = request.user
        if user.is_authenticated and user.is_active and user.is_staff and not default_device(user):
            return redirect('two_factor:setup')
        return super().login(request, extra_context)

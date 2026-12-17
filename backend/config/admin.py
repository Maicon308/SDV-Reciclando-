from django.shortcuts import redirect
from two_factor.admin import AdminSiteOTPRequired
from two_factor.utils import default_device

class SDVAdminSite(AdminSiteOTPRequired):
    def login(self, request, extra_context=None):
        user = request.user
        if user.is_authenticated and user.is_active and user.is_staff and not default_device(user):
            return redirect('two_factor:setup')
        return super().login(request, extra_context)

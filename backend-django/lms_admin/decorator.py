from functools import wraps
from django.http import JsonResponse
from django.contrib.auth.decorators import login_required

def superadmin_required(view_func):
    @wraps(view_func)
    @login_required
    def _wrapped_view(request, *args, **kwargs):
        if request.user.is_superadmin:  # check if user is superadmin
            return view_func(request, *args, **kwargs)
        return JsonResponse({'error': "You don't have super admin permission"}, status=403)
    return _wrapped_view

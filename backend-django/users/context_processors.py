def user_profile_picture(request):
    if request.user.is_authenticated:
        try:
            return {
                'profile_picture_url': request.user.userprofile.profile_picture.url if request.user.userprofile.profile_picture else None
            }
        except:
            return {'profile_picture_url': None}
    return {}
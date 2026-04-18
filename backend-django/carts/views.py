from django.shortcuts import render
from .serializers import CartSerializer, CartItemSerializer
from rest_framework import generics
from .models import Cart, CartItem
from django.utils.crypto import get_random_string
from django.views.decorators.csrf import csrf_exempt, csrf_protect
from courses.models import Course
from django.http import JsonResponse
from rest_framework.decorators import api_view
from django.views.decorators.csrf import ensure_csrf_cookie
from django.middleware.csrf import get_token
from django.http import JsonResponse
from django.core import serializers
from django.db.models import Sum
from users.models import UserIPAddress
from courses.models import CountryWiseCoursePrice

class CartListView(generics.ListCreateAPIView):
    queryset = Cart.objects.all()
    serializer_class = CartSerializer


class CartDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Cart.objects.all()
    serializer_class = CartSerializer


class CartItemListCreateView(generics.ListCreateAPIView):
    queryset = CartItem.objects.all()
    serializer_class = CartItemSerializer

class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = CartItem.objects.all()
    serializer_class = CartItemSerializer





@api_view(['POST'])
@csrf_exempt
def add_to_cart(request):
    course_id = request.data.get('course_id')
    cart_id = request.data.get('cart_id')
    course = Course.objects.get(pk=course_id)
    try:
        cart = Cart.objects.get(cart_id=cart_id)
    except Cart.DoesNotExist:
        cart = Cart.objects.create(cart_id = cart_id)
    cart.save()
    is_cart_item_exists = CartItem.objects.filter(course=course, cart=cart).exists()
    if is_cart_item_exists:
        return JsonResponse({'status': 'error', 'message': 'already_in_cart'})
    else:
        cart_item = CartItem.objects.create(
                course = course,
                cart = cart,
            )
        cart_item.save()
        return JsonResponse({'status': 'success', 'message': 'Product added to cart.'})
    


def get_cart_items(request, cart_id):
    try:
        ip = request.GET.get("ip")  
        cart = Cart.objects.get(cart_id=cart_id)
        cart_items = CartItem.objects.filter(cart=cart).select_related("course")

        # get user's country (from UserIPAddress table if IP exists)
        ip_obj = UserIPAddress.objects.filter(ip_address=ip).last() if ip else None
        country_code = ip_obj.country_code if ip_obj else None



        items_data = []

        for item in cart_items:
            course = item.course

            # try to fetch country-wise price
            price_obj = None
            if country_code:
                price_obj = CountryWiseCoursePrice.objects.filter(
                    course=course, country_code=country_code
                ).first()

            if price_obj:
                price_data = {
                    "country": country_code,
                    "currency": price_obj.currency,
                    "symbol": ip_obj.currency.get("native") if ip_obj and ip_obj.currency else None,
                    "amount": str(price_obj.amount),
                    "regular_amount": str(price_obj.regular_amount) if price_obj.regular_amount else None,
                }
            else:
                # fallback → normal course price
                price_data = {
                    "currency": course.currency_code,
                    "symbol": "$",
                    "amount": str(course.sale_price if course.sale_price else course.regular_price),
                    "regular_amount": str(course.regular_price),
                }

            item_data = {
                "item_id": item.id,
                "course_id": course.id,
                "title": course.title,
                "course_image": course.course_image.url if course.course_image else None,
                "country_price": price_data,
                
            }
            items_data.append(item_data)

        return JsonResponse({"status": "success", "items": items_data})

    except Cart.DoesNotExist:
        return JsonResponse({"status": "error", "message": "Invalid cart"})


def calculate_total(request):
    ip = request.GET.get("ip")  # 👈 IP comes from search params
    cart_item_ids = request.GET.get('cart_items', '').split(',')
    cart_items = CartItem.objects.filter(id__in=cart_item_ids).select_related('course')

    total_price = 0

    # Get user's country (if IP exists in UserIPAddress table)
    ip_obj = UserIPAddress.objects.filter(ip_address=ip).order_by('-created_at').first() if ip else None
    country_code = ip_obj.country_code if ip_obj else None

    for item in cart_items:
        course = item.course

        # Try country-wise price
        price_obj = None
        if country_code:
            price_obj = CountryWiseCoursePrice.objects.filter(
                course=course, country_code=country_code
            ).first()

        if price_obj:
            total_price += price_obj.amount
        else:
            # fallback → default price
            total_price += course.sale_price or course.regular_price

    return JsonResponse({'total': float(total_price)})
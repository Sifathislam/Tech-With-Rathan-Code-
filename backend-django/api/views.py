from django.shortcuts import render
from .models import Country, State
from django.http import JsonResponse
from django.core import serializers
from .razorpay_integration import initiate_payment
from rest_framework.decorators import api_view
from rest_framework.response import Response


def fetchCountries(request):
    countries = Country.objects.values()
    countries_data = list(countries)
    return JsonResponse({'status': 'success', 'countries': countries_data})


def fetchStates(request, country_name):
    try:
        country = Country.objects.get(country_name=country_name)
        states = State.objects.filter(country=country)
        states_data_list = [{'state_name': state.state_name} for state in states]
        return JsonResponse({'status': 'success', 'states': states_data_list})
    except Country.DoesNotExist:
        return JsonResponse({'status': 'error', 'message': 'Country not found'}, status=404)

# @api_view(['POST'])
# def initiate_rzp_payment(request):
#     amount = request.data.get('amount')  # Ensure you validate and sanitize this input
#     order_id = initiate_payment(amount)
#     return Response({'order_id': order_id})
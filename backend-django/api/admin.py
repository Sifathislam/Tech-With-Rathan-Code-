from django.contrib import admin
from .models import Country, State


class CountryAdmin(admin.ModelAdmin):
    list_display = ['country_name', 'iso_code']
    search_fields = ['country_name', 'iso_code']


class StateAdmin(admin.ModelAdmin):
    list_display = ['state_name', 'country']
    list_filter = ['country']
    search_fields = ['state_name']


admin.site.register(Country, CountryAdmin)
admin.site.register(State, StateAdmin)
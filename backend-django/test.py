import os
import django
import json

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'freshperience_main.settings')  # Replace with your project name
django.setup()
from api.models import Country, State


def load_data():
    with open('countries-states.json', 'r') as f:
        data = json.load(f)

    for country_data in data:
        # Create or update the country 
        country, created = Country.objects.update_or_create(
            iso_code=country_data['iso2'],
            defaults={
                'country_name': country_data['name'],
            }
        )

        # Create or update states (filtering out those with null/empty names)
        for state_data in country_data.get('states', []):
            if state_data['name']:  # Check for null/empty state name
                State.objects.update_or_create(
                    state_name=state_data['name'],
                    country=country,
                )

if __name__ == '__main__':
    load_data()
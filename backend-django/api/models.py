from django.db import models



class Country(models.Model):
    country_name = models.CharField(max_length=250)
    iso_code = models.CharField(max_length=10)

    def __str__(self):
        return self.country_name
    


class State(models.Model):
    country = models.ForeignKey(Country, on_delete=models.CASCADE)
    state_name = models.CharField(max_length=250)

    def __str__(self):
        return self.country.country_name +" - " +self.state_name
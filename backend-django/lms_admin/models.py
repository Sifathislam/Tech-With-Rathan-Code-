from django.db import models

# Create your models here.
class ClientReview(models.Model):
    RATING_CHOICES = [(i, str(i)) for i in range(1, 6)]  # 1 to 5 stars
    
    name = models.CharField(max_length=100)
    company = models.CharField(max_length=100,blank=True, null=True)
    rating = models.PositiveSmallIntegerField(choices=RATING_CHOICES)
    review = models.TextField()
    project_url = models.URLField(blank=True, null=True)
    client_thumb = models.ImageField(upload_to='images/clientReview')  # stores client thumbnail image
    created_at = models.DateTimeField(auto_now_add=True)
    

    def __str__(self):
        return f"{self.name} - {self.rating} Stars"
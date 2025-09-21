from django.db import models


class TripRequest(models.Model):
    PLAN_FREE = 'FREE'
    PLAN_PAID = 'PAID'
    PLAN_CHOICES = [
        (PLAN_FREE, 'Free'),
        (PLAN_PAID, 'Paid'),
    ]

    plan_type = models.CharField(max_length=8, choices=PLAN_CHOICES)
    origin = models.CharField(max_length=255)
    destination = models.CharField(max_length=255)
    start_date = models.DateField()
    end_date = models.DateField()

    budget_amount = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    budget_currency = models.CharField(max_length=8, null=True, blank=True)
    transport_prefs = models.CharField(max_length=255, blank=True)
    taxi_airport_to_hotel = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.plan_type} trip {self.origin} → {self.destination} ({self.start_date} to {self.end_date})"


class Traveler(models.Model):
    GENDER_MALE = 'Male'
    GENDER_FEMALE = 'Female'
    GENDER_OTHER = 'Other'
    GENDER_CHOICES = [
        (GENDER_MALE, 'Male'),
        (GENDER_FEMALE, 'Female'),
        (GENDER_OTHER, 'Other'),
    ]

    trip = models.ForeignKey(TripRequest, on_delete=models.CASCADE, related_name='travelers')
    age = models.PositiveIntegerField()
    gender = models.CharField(max_length=16, choices=GENDER_CHOICES)
    interests = models.TextField(blank=True)
    disabilities_allergies = models.TextField(blank=True)

    def __str__(self) -> str:
        return f"Traveler {self.age} {self.gender}"


class Itinerary(models.Model):
    trip = models.OneToOneField(TripRequest, on_delete=models.CASCADE, related_name='itinerary')
    content = models.JSONField()

    def __str__(self) -> str:
        return f"Itinerary for trip {self.trip_id}"


class Avatar(models.Model):
    """Model to store user avatars generated from photos."""
    
    STYLE_CHOICES = [
        ('cartoon', 'Cartoon'),
        ('anime', 'Anime'),
        ('pixar', 'Pixar'),
        ('disney', 'Disney'),
    ]
    
    # Original photo
    original_photo = models.ImageField(upload_to='avatars/original/')
    
    # Generated avatar styles
    cartoon_avatar = models.ImageField(upload_to='avatars/cartoon/', null=True, blank=True)
    anime_avatar = models.ImageField(upload_to='avatars/anime/', null=True, blank=True)
    pixar_avatar = models.ImageField(upload_to='avatars/pixar/', null=True, blank=True)
    disney_avatar = models.ImageField(upload_to='avatars/disney/', null=True, blank=True)
    
    # Metadata
    preferred_style = models.CharField(max_length=20, choices=STYLE_CHOICES, default='cartoon')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Processing status
    is_processing = models.BooleanField(default=False)
    processing_completed = models.BooleanField(default=False)
    error_message = models.TextField(blank=True)
    
    def __str__(self) -> str:
        return f"Avatar {self.id} - {self.preferred_style} style"
    
    def get_avatar_url(self, style: str = None) -> str:
        """Get the URL for a specific avatar style."""
        style = style or self.preferred_style
        avatar_field = getattr(self, f"{style}_avatar", None)
        if avatar_field:
            return avatar_field.url
        return ""
    
    def get_available_styles(self) -> list:
        """Get list of available avatar styles."""
        styles = []
        for style, _ in self.STYLE_CHOICES:
            if getattr(self, f"{style}_avatar", None):
                styles.append(style)
        return styles

# Create your models here.

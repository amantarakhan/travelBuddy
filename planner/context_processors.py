from django.conf import settings

def google_api_keys(request):
    """Context processor to make Google API keys available in all templates"""
    return {
        'GOOGLE_MAPS_API_KEY': getattr(settings, 'GOOGLE_MAPS_API_KEY', ''),
        'GOOGLE_TRANSLATE_API_KEY': getattr(settings, 'GOOGLE_TRANSLATE_API_KEY', ''),
        'GOOGLE_VISION_API_KEY': getattr(settings, 'GOOGLE_VISION_API_KEY', ''),
        'GOOGLE_AI_STUDIO_API_KEY': getattr(settings, 'GOOGLE_AI_STUDIO_API_KEY', ''),
    }

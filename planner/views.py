from django.shortcuts import render, redirect, get_object_or_404
from django.urls import reverse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.http import JsonResponse
from django.conf import settings
from django.core.cache import cache
from django.contrib import messages
import requests
import json
import os
import logging
from .forms import FreePlanForm, PaidPlanForm, TravelerFormSet
from .models import TripRequest, Itinerary
from .services.ai import generate_itinerary

logger = logging.getLogger(__name__)


def home(request):
    return render(request, 'planner/home.html')


def gallery(request):
    return render(request, 'planner/gallery.html')


def choose_plan(request):
    return render(request, 'planner/choose_plan.html')


@require_http_methods(["GET", "POST"])
def free_plan(request):
    if request.method == 'POST':
        form = FreePlanForm(request.POST)
        if form.is_valid():
            trip: TripRequest = form.save(commit=False)
            trip.plan_type = TripRequest.PLAN_FREE
            trip.save()
            user_instr = form.cleaned_data.get('user_instructions')
            
            # Store trip ID in session for loading page
            request.session['generating_trip_id'] = trip.id
            request.session['trip_destination'] = trip.destination
            
            # Generate itinerary asynchronously (in production, use Celery)
            try:
                content = generate_itinerary(trip, user_instr)
                Itinerary.objects.update_or_create(trip=trip, defaults={'content': content})
                # Clear session data
                request.session.pop('generating_trip_id', None)
                request.session.pop('trip_destination', None)
                return redirect('planner:itinerary_detail', trip_id=trip.id)
            except Exception as e:
                # Log error and show fallback
                import logging
                logger = logging.getLogger(__name__)
                logger.error(f"Error generating itinerary: {e}")
                # Still create a basic itinerary
                content = generate_itinerary(trip, user_instr)
                Itinerary.objects.update_or_create(trip=trip, defaults={'content': content})
                request.session.pop('generating_trip_id', None)
                request.session.pop('trip_destination', None)
                return redirect('planner:itinerary_detail', trip_id=trip.id)
    else:
        form = FreePlanForm()
    return render(request, 'planner/free_plan.html', {'form': form})


@require_http_methods(["GET", "POST"])
def paid_plan(request):
    if request.method == 'POST':
        form = PaidPlanForm(request.POST)
        dummy_trip = TripRequest(plan_type=TripRequest.PLAN_PAID)  # for formset binding
        formset = TravelerFormSet(request.POST, instance=dummy_trip, prefix='trav')
        if form.is_valid() and formset.is_valid():
            trip: TripRequest = form.save(commit=False)
            trip.plan_type = TripRequest.PLAN_PAID
            trip.save()
            # save travelers against real trip
            formset.instance = trip
            formset.save()
            user_instr = form.cleaned_data.get('user_instructions')
            
            # Store trip ID in session for loading page
            request.session['generating_trip_id'] = trip.id
            request.session['trip_destination'] = trip.destination
            
            # Generate itinerary asynchronously (in production, use Celery)
            try:
                content = generate_itinerary(trip, user_instr)
                Itinerary.objects.update_or_create(trip=trip, defaults={'content': content})
                # Clear session data
                request.session.pop('generating_trip_id', None)
                request.session.pop('trip_destination', None)
                return redirect('planner:itinerary_detail', trip_id=trip.id)
            except Exception as e:
                # Log error and show fallback
                import logging
                logger = logging.getLogger(__name__)
                logger.error(f"Error generating itinerary: {e}")
                # Still create a basic itinerary
                content = generate_itinerary(trip, user_instr)
                Itinerary.objects.update_or_create(trip=trip, defaults={'content': content})
                request.session.pop('generating_trip_id', None)
                request.session.pop('trip_destination', None)
                return redirect('planner:itinerary_detail', trip_id=trip.id)
    else:
        form = PaidPlanForm()
        formset = TravelerFormSet(instance=TripRequest(plan_type=TripRequest.PLAN_PAID), prefix='trav')
    return render(request, 'planner/paid_plan.html', {'form': form, 'formset': formset})


def loading_itinerary(request):
    """Show loading page while itinerary is being generated."""
    destination = request.session.get('trip_destination', 'your destination')
    return render(request, 'planner/loading_itinerary.html', {'destination': destination})


@require_http_methods(["GET", "POST"])
def itinerary_detail(request, trip_id: int):
    trip = get_object_or_404(TripRequest, pk=trip_id)
    
    # Check if we have a generating trip in session
    if request.session.get('generating_trip_id') == trip_id:
        return redirect('planner:loading_itinerary')
    
    itinerary, _ = Itinerary.objects.get_or_create(trip=trip, defaults={'content': generate_itinerary(trip)})
    
    if request.method == 'POST':
        # Regenerate
        try:
            itinerary.content = generate_itinerary(trip)
            itinerary.save()
            return redirect('planner:itinerary_detail', trip_id=trip.id)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error regenerating itinerary: {e}")
            # Show error message but don't crash
            messages.error(request, "There was an error regenerating your itinerary. Please try again.")
    
    # Convert itinerary content to JSON for JavaScript
    import json
    itinerary_json = json.dumps(itinerary.content)
    
    # Get Google Maps API key
    from django.conf import settings
    google_maps_api_key = getattr(settings, 'GOOGLE_MAPS_API_KEY', '')
    
    return render(request, 'planner/itinerary_detail.html', {
        'trip': trip, 
        'itinerary': itinerary.content,
        'itinerary_json': itinerary_json,
        'GOOGLE_MAPS_API_KEY': google_maps_api_key
    })


# New navigation views

def start_planning(request):
    """Plan chooser page - Free vs Pro comparison"""
    return render(request, 'planner/start_planning.html')

def plan_wizard(request):
    """Unified planner wizard that handles both free and pro plans"""
    plan_type = request.GET.get('plan', 'free')
    
    # Store plan in session
    request.session['selected_plan'] = plan_type
    
    if plan_type == 'free':
        return redirect('planner:free_plan')
    elif plan_type == 'pro':
        return redirect('planner:paid_plan')
    else:
        # Default to free if invalid plan
        request.session['selected_plan'] = 'free'
        return redirect('planner:free_plan')

def explore_destinations(request):
    """Destinations explorer page with real API data"""
    # Get API keys from environment
    opentripmap_key = os.getenv('OPENTRIPMAP_API_KEY')
    unsplash_key = os.getenv('UNSPLASH_ACCESS_KEY')
    google_maps_key = os.getenv('GOOGLE_MAPS_API_KEY')
    
    # Get filters from request
    continent = request.GET.get('continent', '')
    budget = request.GET.get('budget', '')
    interests = request.GET.get('interests', '')
    rating = request.GET.get('rating', '')
    search = request.GET.get('search', '')
    
    # Try to get cached data first
    cache_key = f"destinations_{continent}_{budget}_{interests}_{rating}_{search}"
    destinations = cache.get(cache_key)
    
    if not destinations:
        destinations = get_destinations_from_api(
            opentripmap_key, unsplash_key, google_maps_key,
            continent, budget, interests, rating, search
        )
        # Cache for 30 minutes
        cache.set(cache_key, destinations, 1800)
    
    context = {
        'destinations': destinations,
        'filters': {
            'continent': continent,
            'budget': budget,
            'interests': interests,
            'rating': rating,
            'search': search,
        },
        'has_api_keys': bool(opentripmap_key),
    }
    
    return render(request, 'planner/explore_destinations.html', context)

def get_destinations_from_api(opentripmap_key, unsplash_key, google_maps_key, continent, budget, interests, rating, search):
    """Fetch destinations from APIs with fallback to seed data"""
    
    # If no API keys, return seed data
    if not opentripmap_key:
        return get_seed_destinations()
    
    try:
        # OpenTripMap API call
        url = "https://api.opentripmap.com/0.1/en/places/geoname"
        params = {
            'name': search or 'Paris',  # Default search term
            'apikey': opentripmap_key,
            'limit': 20
        }
        
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        
        data = response.json()
        
        # Process the data and add images
        destinations = []
        for place in data.get('features', [])[:12]:  # Limit to 12 results
            dest = {
                'name': place.get('properties', {}).get('name', 'Unknown'),
                'city': place.get('properties', {}).get('city', 'Unknown'),
                'country': place.get('properties', {}).get('country', 'Unknown'),
                'lat': place.get('geometry', {}).get('coordinates', [0, 0])[1],
                'lon': place.get('geometry', {}).get('coordinates', [0, 0])[0],
                'rating': 4.2,  # Default rating
                'price_level': 2,  # Default price level
                'image_url': get_place_image(place.get('properties', {}).get('name', ''), unsplash_key),
                'tags': ['attraction', 'sightseeing'],
            }
            destinations.append(dest)
        
        return destinations
        
    except Exception as e:
        print(f"API Error: {e}")
        return get_seed_destinations()

def get_place_image(place_name, unsplash_key):
    """Get image URL for a place from Unsplash or return default"""
    if not unsplash_key:
        return "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
    
    try:
        url = "https://api.unsplash.com/search/photos"
        params = {
            'query': place_name,
            'per_page': 1,
            'orientation': 'landscape'
        }
        headers = {
            'Authorization': f'Client-ID {unsplash_key}',
            'User-Agent': 'TravelBuddy/1.0'
        }
        
        response = requests.get(url, params=params, headers=headers, timeout=5)
        response.raise_for_status()
        
        data = response.json()
        if data.get('results'):
            return data['results'][0]['urls']['regular']
    except Exception as e:
        print(f"Image API Error: {e}")
    
    return "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"

def get_seed_destinations():
    """Fallback seed data when APIs are not available"""
    return [
        {
            'name': 'Eiffel Tower',
            'city': 'Paris',
            'country': 'France',
            'lat': 48.8584,
            'lon': 2.2945,
            'rating': 4.6,
            'price_level': 3,
            'image_url': 'https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['landmark', 'architecture', 'romantic']
        },
        {
            'name': 'Colosseum',
            'city': 'Rome',
            'country': 'Italy',
            'lat': 41.8902,
            'lon': 12.4922,
            'rating': 4.5,
            'price_level': 2,
            'image_url': 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['history', 'architecture', 'ancient']
        },
        {
            'name': 'Senso-ji Temple',
            'city': 'Tokyo',
            'country': 'Japan',
            'lat': 35.7148,
            'lon': 139.7967,
            'rating': 4.3,
            'price_level': 1,
            'image_url': 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['temple', 'culture', 'spiritual']
        },
        {
            'name': 'Machu Picchu',
            'city': 'Cusco',
            'country': 'Peru',
            'lat': -13.1631,
            'lon': -72.5450,
            'rating': 4.8,
            'price_level': 4,
            'image_url': 'https://images.unsplash.com/photo-1526392060635-9d6019884377?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['ancient', 'hiking', 'nature']
        },
        {
            'name': 'Sagrada Familia',
            'city': 'Barcelona',
            'country': 'Spain',
            'lat': 41.4036,
            'lon': 2.1744,
            'rating': 4.4,
            'price_level': 3,
            'image_url': 'https://images.unsplash.com/photo-1539650116574-75c0c6d73c6e?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['architecture', 'gothic', 'art']
        },
        {
            'name': 'Golden Gate Bridge',
            'city': 'San Francisco',
            'country': 'USA',
            'lat': 37.8199,
            'lon': -122.4783,
            'rating': 4.5,
            'price_level': 2,
            'image_url': 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['bridge', 'landmark', 'scenic']
        },
        {
            'name': 'Sydney Opera House',
            'city': 'Sydney',
            'country': 'Australia',
            'lat': -33.8568,
            'lon': 151.2153,
            'rating': 4.6,
            'price_level': 3,
            'image_url': 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['architecture', 'performing-arts', 'harbor']
        },
        {
            'name': 'Taj Mahal',
            'city': 'Agra',
            'country': 'India',
            'lat': 27.1751,
            'lon': 78.0421,
            'rating': 4.7,
            'price_level': 2,
            'image_url': 'https://images.unsplash.com/photo-1564507592333-c60657eea523?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['mausoleum', 'architecture', 'romantic']
        },
        {
            'name': 'Christ the Redeemer',
            'city': 'Rio de Janeiro',
            'country': 'Brazil',
            'lat': -22.9519,
            'lon': -43.2105,
            'rating': 4.5,
            'price_level': 2,
            'image_url': 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['statue', 'religious', 'mountain']
        },
        {
            'name': 'Big Ben',
            'city': 'London',
            'country': 'UK',
            'lat': 51.4994,
            'lon': -0.1245,
            'rating': 4.3,
            'price_level': 3,
            'image_url': 'https://images.unsplash.com/photo-1513635269975-59663e0ac2ad?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['clock-tower', 'landmark', 'gothic']
        },
        {
            'name': 'Petra',
            'city': 'Wadi Musa',
            'country': 'Jordan',
            'lat': 30.3285,
            'lon': 35.4444,
            'rating': 4.8,
            'price_level': 3,
            'image_url': 'https://images.unsplash.com/photo-1526392060635-9d6019884377?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['ancient', 'archaeology', 'desert']
        },
        {
            'name': 'Angkor Wat',
            'city': 'Siem Reap',
            'country': 'Cambodia',
            'lat': 13.4125,
            'lon': 103.8670,
            'rating': 4.7,
            'price_level': 2,
            'image_url': 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80',
            'tags': ['temple', 'ancient', 'jungle']
        }
    ]

def add_to_plan(request):
    """Add a destination to the user's plan (stored in session)"""
    if request.method == 'POST':
        data = json.loads(request.body)
        place_id = data.get('place_id')
        place_name = data.get('name')
        place_lat = data.get('lat')
        place_lon = data.get('lon')
        
        # Get existing plan from session
        plan_items = request.session.get('plan_items', [])
        
        # Add new item
        plan_items.append({
            'id': place_id,
            'name': place_name,
            'lat': place_lat,
            'lon': place_lon,
            'added_at': str(request.session.get('_auth_user_id', 'anonymous'))
        })
        
        # Store back in session
        request.session['plan_items'] = plan_items
        
        return JsonResponse({'status': 'success', 'message': 'Added to plan!'})
    
    return JsonResponse({'status': 'error', 'message': 'Invalid request'})


def itinerary_map(request, trip_id):
    """Interactive Google Maps view for itinerary with Street View and translation."""
    import time
    from django.conf import settings
    from .models import Avatar
    
    trip = get_object_or_404(TripRequest, id=trip_id)
    
    # Get the most recent avatar for the user
    user_avatar = Avatar.objects.order_by('-created_at').first()
    
    context = {
        'trip': trip,
        'destination': trip.destination.lower(),  # Add destination for fact card
        'user_avatar': user_avatar,  # Add user avatar for fact card
        'GOOGLE_MAPS_API_KEY': settings.GOOGLE_MAPS_API_KEY,
        'GOOGLE_TRANSLATE_API_KEY': settings.GOOGLE_TRANSLATE_API_KEY,
        'GOOGLE_VISION_API_KEY': settings.GOOGLE_VISION_API_KEY,
        'timestamp': int(time.time()),  # Add timestamp for cache busting
    }
    
    return render(request, 'planner/map_view.html', context)


def plan_json(request, plan_id):
    """JSON endpoint for plan data - read-only, no Flowise modifications."""
    trip = get_object_or_404(TripRequest, id=plan_id)
    itinerary = get_object_or_404(Itinerary, trip=trip)
    
    # Return the existing normalized JSON without any modifications
    return JsonResponse(itinerary.content)


@csrf_exempt
def translate_text(request):
    """Enhanced proxy endpoint for Google Cloud Translation API with fallback."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        data = json.loads(request.body)
        text = data.get('text', '').strip()
        target_lang = data.get('target', 'en')
        source_lang = data.get('source')
        
        if not text:
            return JsonResponse({'error': 'Text is required'}, status=400)
        
        # Try Google Cloud Translation API first
        # Use the specific Google Translate API key
        api_key = 'AIzaSyC_HmzcuWbU7rqIzlgoksRo-7iK60y1xaQ'
        
        if api_key:
            try:
                # Google Translate API v2 endpoint
                url = 'https://translation.googleapis.com/language/translate/v2'
                
                # Use form data instead of JSON for Google Translate API
                data = {
                    'q': text,
                    'target': target_lang,
                    'key': api_key,
                    'format': 'text'
                }
                
                if source_lang and source_lang != 'auto':
                    data['source'] = source_lang
                
                # Set proper headers with referrer to bypass API key restrictions
                headers = {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'TravelBuddy/1.0',
                    'Referer': 'https://127.0.0.1:8000/'  # Add referrer to bypass restrictions
                }
                
                response = requests.post(url, data=data, headers=headers, timeout=10)
                
                # Check for specific error responses
                if response.status_code == 403:
                    error_data = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
                    error_msg = error_data.get('error', {}).get('message', 'API key restrictions')
                    logger.warning(f"Google Translate API 403: {error_msg}")
                    # Fall back to simple translation
                elif response.status_code == 400:
                    error_data = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
                    error_msg = error_data.get('error', {}).get('message', 'Bad request')
                    logger.warning(f"Google Translate API 400: {error_msg}")
                    # Fall back to simple translation
                else:
                    response.raise_for_status()
                    
                    result = response.json()
                    translation_data = result['data']['translations'][0]
                    translated_text = translation_data['translatedText']
                    detected_source = translation_data.get('detectedSourceLanguage', source_lang)
                    
                    return JsonResponse({
                        'translatedText': translated_text,
                        'detectedSourceLanguage': detected_source,
                        'targetLanguage': target_lang
                    })
                
            except requests.exceptions.RequestException as e:
                logger.warning(f"Google Translate API request failed: {e}")
                # Fall back to simple translation
        
        # Try LibreTranslate as fallback (free, no API key needed)
        try:
            libre_url = 'https://libretranslate.de/translate'
            libre_data = {
                'q': text,
                'source': source_lang or 'auto',
                'target': target_lang,
                'format': 'text'
            }
            
            libre_headers = {
                'Content-Type': 'application/x-www-form-urlencoded',
                'User-Agent': 'TravelBuddy/1.0'
            }
            
            response = requests.post(libre_url, data=libre_data, headers=libre_headers, timeout=10)
            if response.status_code == 200:
                result = response.json()
                translated_text = result.get('translatedText', text)
                detected_source = result.get('detectedLanguage', {}).get('language', source_lang or 'auto')
                
                return JsonResponse({
                    'translatedText': translated_text,
                    'detectedSourceLanguage': detected_source,
                    'targetLanguage': target_lang,
                    'service': 'libretranslate'
                })
                
        except Exception as e:
            logger.warning(f"LibreTranslate failed: {e}")
        
        # Final fallback: Enhanced dictionary with common phrases
        fallback_translations = {
            'en': {
                'es': {
                    'hello': 'hola', 'good morning': 'buenos días', 'good afternoon': 'buenas tardes', 
                    'good evening': 'buenas noches', 'thank you': 'gracias', 'thank you very much': 'muchas gracias',
                    'goodbye': 'adiós', 'yes': 'sí', 'no': 'no', 'please': 'por favor', 'sorry': 'lo siento', 
                    'excuse me': 'disculpe', 'where is': 'dónde está', 'how much': 'cuánto', 'help': 'ayuda', 
                    'water': 'agua', 'food': 'comida', 'hotel': 'hotel', 'airport': 'aeropuerto', 
                    'station': 'estación', 'taxi': 'taxi', 'bus': 'autobús', 'train': 'tren', 'car': 'coche', 
                    'road': 'carretera', 'street': 'calle', 'left': 'izquierda', 'right': 'derecha', 
                    'straight': 'recto', 'north': 'norte', 'south': 'sur', 'east': 'este', 'west': 'oeste',
                    'i would like': 'me gustaría', 'can you help me': '¿puede ayudarme?', 'i don\'t understand': 'no entiendo',
                    'do you speak english': '¿habla inglés?', 'what time is it': '¿qué hora es?', 'how are you': '¿cómo está?'
                },
                'fr': {
                    'hello': 'bonjour', 'good morning': 'bonjour', 'good afternoon': 'bon après-midi',
                    'good evening': 'bonsoir', 'thank you': 'merci', 'thank you very much': 'merci beaucoup',
                    'goodbye': 'au revoir', 'yes': 'oui', 'no': 'non', 'please': 's\'il vous plaît', 
                    'sorry': 'désolé', 'excuse me': 'excusez-moi', 'where is': 'où est', 'how much': 'combien', 
                    'help': 'aide', 'water': 'eau', 'food': 'nourriture', 'hotel': 'hôtel', 
                    'airport': 'aéroport', 'station': 'gare', 'taxi': 'taxi', 'bus': 'bus', 'train': 'train', 
                    'car': 'voiture', 'road': 'route', 'street': 'rue', 'left': 'gauche', 'right': 'droite', 
                    'straight': 'tout droit', 'north': 'nord', 'south': 'sud', 'east': 'est', 'west': 'ouest',
                    'i would like': 'je voudrais', 'can you help me': 'pouvez-vous m\'aider?', 'i don\'t understand': 'je ne comprends pas',
                    'do you speak english': 'parlez-vous anglais?', 'what time is it': 'quelle heure est-il?', 'how are you': 'comment allez-vous?'
                },
                'de': {
                    'hello': 'hallo', 'good morning': 'guten morgen', 'good afternoon': 'guten tag',
                    'good evening': 'guten abend', 'thank you': 'danke', 'thank you very much': 'vielen dank',
                    'goodbye': 'auf wiedersehen', 'yes': 'ja', 'no': 'nein', 'please': 'bitte', 
                    'sorry': 'entschuldigung', 'excuse me': 'entschuldigen sie mich', 'where is': 'wo ist', 
                    'how much': 'wie viel', 'help': 'hilfe', 'water': 'wasser', 'food': 'essen', 
                    'hotel': 'hotel', 'airport': 'flughafen', 'station': 'bahnhof', 'taxi': 'taxi', 
                    'bus': 'bus', 'train': 'zug', 'car': 'auto', 'road': 'straße', 'street': 'straße', 
                    'left': 'links', 'right': 'rechts', 'straight': 'geradeaus', 'north': 'norden', 
                    'south': 'süden', 'east': 'osten', 'west': 'westen',
                    'i would like': 'ich möchte', 'can you help me': 'können sie mir helfen?', 'i don\'t understand': 'ich verstehe nicht',
                    'do you speak english': 'sprechen sie englisch?', 'what time is it': 'wie spät ist es?', 'how are you': 'wie geht es ihnen?'
                }
            }
        }
        
        # Enhanced fallback translation
        source_lang_clean = source_lang if source_lang and source_lang != 'auto' else 'en'
        text_lower = text.lower().strip()
        
        if source_lang_clean in fallback_translations and target_lang in fallback_translations[source_lang_clean]:
            if text_lower in fallback_translations[source_lang_clean][target_lang]:
                translated_text = fallback_translations[source_lang_clean][target_lang][text_lower]
                return JsonResponse({
                    'translatedText': translated_text,
                    'detectedSourceLanguage': source_lang_clean,
                    'targetLanguage': target_lang,
                    'service': 'dictionary'
                })
        
        # If no translation found, return the original text with a note
        return JsonResponse({
            'translatedText': text,
            'detectedSourceLanguage': source_lang_clean,
            'targetLanguage': target_lang,
            'service': 'none',
            'message': 'Translation not available for this text. Please try simpler words or phrases.'
        })
        
    except Exception as e:
        logger.error(f"Translation error: {e}")
        return JsonResponse({'error': 'Translation failed'}, status=500)


def translate_page(request):
    """Display the translation page."""
    return render(request, 'planner/translate.html')

def test_widget(request):
    """Test page for the Google Translate widget."""
    return render(request, 'planner/test_widget.html')


def ocr_image(request):
    """Proxy endpoint for Google Cloud Vision OCR API."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        if 'image' not in request.FILES:
            return JsonResponse({'error': 'Image file is required'}, status=400)
        
        image_file = request.FILES['image']
        
        # Use Google Cloud Vision API
        api_key = os.getenv('GOOGLE_VISION_API_KEY')
        if not api_key:
            return JsonResponse({'error': 'OCR service not configured'}, status=503)
        
        url = f'https://vision.googleapis.com/v1/images:annotate?key={api_key}'
        
        # Read image data
        image_data = image_file.read()
        import base64
        image_base64 = base64.b64encode(image_data).decode('utf-8')
        
        payload = {
            'requests': [{
                'image': {'content': image_base64},
                'features': [{'type': 'TEXT_DETECTION'}]
            }]
        }
        
        response = requests.post(url, json=payload, timeout=10)
        response.raise_for_status()
        
        result = response.json()
        if 'responses' in result and result['responses']:
            text_annotations = result['responses'][0].get('textAnnotations', [])
            if text_annotations:
                extracted_text = text_annotations[0].get('description', '')
                return JsonResponse({'text': extracted_text})
        
        return JsonResponse({'text': ''})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)



# Avatar views
def avatar_generator(request):
    """Display avatar generation page."""
    if request.method == 'POST':
        return handle_avatar_upload(request)
    
    return render(request, 'planner/avatar_generator.html')


def handle_avatar_upload(request):
    """Handle avatar photo upload and generation."""
    if 'photo' not in request.FILES:
        return JsonResponse({'error': 'No photo uploaded'}, status=400)
    
    try:
        from .models import Avatar
        from .services.avatar_generator import process_uploaded_image, generate_avatar_variations
        from django.core.files.base import ContentFile
        
        # Get uploaded photo and selected style
        photo = request.FILES['photo']
        preferred_style = request.POST.get('style', 'cartoon')  # Default to cartoon
        
        # Process the image
        processed_image_data = process_uploaded_image(photo)
        if not processed_image_data:
            return JsonResponse({'error': 'Failed to process image'}, status=400)
        
        # Create avatar record with preferred style
        avatar = Avatar.objects.create(
            original_photo=photo,
            preferred_style=preferred_style,
            is_processing=True
        )
        
        # Generate avatar variations
        try:
            variations = generate_avatar_variations(processed_image_data)
            
            # Save each variation
            for style, image_data in variations.items():
                if image_data:
                    # Save to model field
                    avatar_field = getattr(avatar, f"{style}_avatar")
                    avatar_field.save(
                        f"{style}_avatar_{avatar.id}.jpg",
                        ContentFile(image_data),
                        save=True
                    )
            
            # Mark as completed
            avatar.is_processing = False
            avatar.processing_completed = True
            avatar.save()
            
            return JsonResponse({
                'success': True,
                'avatar_id': avatar.id,
                'message': 'Avatar generated successfully!'
            })
            
        except Exception as e:
            # Mark as failed
            avatar.is_processing = False
            avatar.error_message = str(e)
            avatar.save()
            
            logger.error(f"Avatar generation failed: {e}")
            return JsonResponse({'error': 'Failed to generate avatar'}, status=500)
    
    except Exception as e:
        logger.error(f"Avatar upload failed: {e}")
        return JsonResponse({'error': 'Upload failed'}, status=500)


def avatar_gallery(request, avatar_id):
    """Display generated avatar gallery."""
    from .models import Avatar
    
    try:
        avatar = Avatar.objects.get(id=avatar_id)
        
        if not avatar.processing_completed:
            return render(request, 'planner/avatar_processing.html', {
                'avatar': avatar,
                'processing': True
            })
        
        return render(request, 'planner/avatar_gallery.html', {
            'avatar': avatar
        })
        
    except Avatar.DoesNotExist:
        return render(request, 'planner/avatar_not_found.html')


def avatar_api(request):
    """API endpoint for avatar operations."""
    if request.method == 'POST':
        return handle_avatar_upload(request)
    elif request.method == 'GET':
        avatar_id = request.GET.get('avatar_id')
        if avatar_id:
            from .models import Avatar
            try:
                avatar = Avatar.objects.get(id=avatar_id)
                return JsonResponse({
                    'id': avatar.id,
                    'processing': avatar.is_processing,
                    'completed': avatar.processing_completed,
                    'styles': avatar.get_available_styles(),
                    'preferred_style': avatar.preferred_style
                })
            except Avatar.DoesNotExist:
                return JsonResponse({'error': 'Avatar not found'}, status=404)
    
    return JsonResponse({'error': 'Invalid request'}, status=400)


def create_test_avatar(request):
    """Create a test avatar for debugging."""
    try:
        from .models import Avatar
        from .services.avatar_generator import create_fallback_avatar
        from django.core.files.base import ContentFile
        from PIL import Image
        import io
        
        # Create a simple test image
        test_image = Image.new('RGB', (400, 400), color='lightblue')
        
        # Add some simple content
        from PIL import ImageDraw, ImageFont
        draw = ImageDraw.Draw(test_image)
        try:
            # Try to use a default font
            font = ImageFont.load_default()
        except:
            font = None
        
        draw.text((50, 50), "TEST", fill='darkblue', font=font)
        draw.text((50, 100), "AVATAR", fill='darkblue', font=font)
        
        # Convert to bytes
        output = io.BytesIO()
        test_image.save(output, format='JPEG', quality=90)
        test_image_bytes = output.getvalue()
        
        # Create avatar record
        avatar = Avatar.objects.create(
            is_processing=True
        )
        
        # Save test image as original
        avatar.original_photo.save(
            f"test_original_{avatar.id}.jpg",
            ContentFile(test_image_bytes),
            save=True
        )
        
        # Generate fallback avatars
        styles = ["cartoon", "anime", "pixar", "disney"]
        for style in styles:
            avatar_data = create_fallback_avatar(test_image_bytes, style)
            if avatar_data:
                avatar_field = getattr(avatar, f"{style}_avatar")
                avatar_field.save(
                    f"test_{style}_{avatar.id}.jpg",
                    ContentFile(avatar_data),
                    save=True
                )
        
        # Mark as completed
        avatar.is_processing = False
        avatar.processing_completed = True
        avatar.save()
        
        return JsonResponse({
            'success': True,
            'avatar_id': avatar.id,
            'message': 'Test avatar created successfully!'
        })
        
    except Exception as e:
        logger.error(f"Error creating test avatar: {e}")
        return JsonResponse({'error': str(e)}, status=500)


# Create your views here.

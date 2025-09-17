"""
Geocoding utilities for getting coordinates of places.
Supports Google Maps API and Nominatim as fallback.
"""

import os
import requests
import logging
from typing import Optional, Tuple, Dict, Any

logger = logging.getLogger(__name__)


def geocode_place(place_name: str, destination: str) -> Optional[Dict[str, Any]]:
    """
    Geocode a place name to get coordinates and address details.
    
    Args:
        place_name: Name of the place to geocode
        destination: Destination city/country for context
        
    Returns:
        Dict with lat, lng, address, and formatted_address or None if failed
    """
    # Try Google Maps API first if available
    google_key = os.getenv('GOOGLE_MAPS_API_KEY')
    if google_key:
        result = _geocode_with_google(place_name, destination, google_key)
        if result:
            return result
    
    # Fallback to Nominatim
    return _geocode_with_nominatim(place_name, destination)


def _geocode_with_google(place_name: str, destination: str, api_key: str) -> Optional[Dict[str, Any]]:
    """Geocode using Google Maps API."""
    try:
        # Build search query with destination context
        query = f"{place_name}, {destination}"
        
        url = "https://maps.googleapis.com/maps/api/geocode/json"
        params = {
            'address': query,
            'key': api_key
        }
        
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        
        data = response.json()
        
        if data.get('status') == 'OK' and data.get('results'):
            result = data['results'][0]
            location = result['geometry']['location']
            
            return {
                'lat': location['lat'],
                'lng': location['lng'],
                'address': result.get('formatted_address', ''),
                'place_id': result.get('place_id', ''),
                'types': result.get('types', [])
            }
        
        logger.warning(f"Google geocoding failed for '{place_name}': {data.get('status')}")
        return None
        
    except Exception as e:
        logger.error(f"Google geocoding error for '{place_name}': {e}")
        return None


def _geocode_with_nominatim(place_name: str, destination: str) -> Optional[Dict[str, Any]]:
    """Geocode using Nominatim (OpenStreetMap) as fallback."""
    try:
        # Build search query with destination context
        query = f"{place_name}, {destination}"
        
        url = "https://nominatim.openstreetmap.org/search"
        params = {
            'q': query,
            'format': 'json',
            'limit': 1,
            'addressdetails': 1
        }
        
        headers = {
            'User-Agent': 'TravelBuddy/1.0 (travel-planning-app)'
        }
        
        response = requests.get(url, params=params, headers=headers, timeout=10)
        response.raise_for_status()
        
        data = response.json()
        
        if data and len(data) > 0:
            result = data[0]
            
            return {
                'lat': float(result['lat']),
                'lng': float(result['lon']),
                'address': result.get('display_name', ''),
                'place_id': result.get('place_id', ''),
                'types': []
            }
        
        logger.warning(f"Nominatim geocoding failed for '{place_name}': No results")
        return None
        
    except Exception as e:
        logger.error(f"Nominatim geocoding error for '{place_name}': {e}")
        return None


def enrich_place_with_coordinates(place_item: Dict[str, Any], destination: str) -> Dict[str, Any]:
    """
    Enrich a place item with coordinates if missing.
    
    Args:
        place_item: Place item dict with place_name, etc.
        destination: Destination city/country for context
        
    Returns:
        Enriched place item with lat/lng if successful
    """
    # If coordinates already exist, return as-is
    if place_item.get('lat') and place_item.get('lng'):
        return place_item
    
    place_name = place_item.get('place_name', '')
    if not place_name:
        return place_item
    
    # Try to geocode
    geocode_result = geocode_place(place_name, destination)
    
    if geocode_result:
        place_item['lat'] = geocode_result['lat']
        place_item['lng'] = geocode_result['lng']
        if not place_item.get('address') and geocode_result.get('address'):
            place_item['address'] = geocode_result['address']
    
    return place_item

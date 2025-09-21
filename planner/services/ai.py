from __future__ import annotations

import json
import os
import logging
from typing import Dict, Any, List, Optional
import requests
from datetime import datetime

from .geocoding import enrich_place_with_coordinates

logger = logging.getLogger(__name__)


def _stub_itinerary(trip) -> Dict[str, Any]:
    """Fallback itinerary when Flowise fails - with real places."""
    num_days = (trip.end_date - trip.start_date).days + 1
    destination = trip.destination.lower()
    
    # Real places for popular destinations
    real_places = {
        'spain': [
            {"time": "09:00", "place_name": "Sagrada Familia", "category": "landmark", "description": "Gaudi's unfinished masterpiece", "neighborhood_or_city": "Barcelona", "address": "Carrer de Mallorca, 401, 08013 Barcelona", "lat": 41.4036, "lng": 2.1744, "price_range": "$$", "website": "https://sagradafamilia.org"},
            {"time": "14:00", "place_name": "Park Güell", "category": "landmark", "description": "Colorful park designed by Gaudi", "neighborhood_or_city": "Barcelona", "address": "08024 Barcelona", "lat": 41.4145, "lng": 2.1527, "price_range": "$$", "website": "https://parkguell.barcelona"},
            {"time": "19:00", "place_name": "La Boqueria Market", "category": "restaurant", "description": "Famous food market with local specialties", "neighborhood_or_city": "Barcelona", "address": "La Rambla, 91, 08001 Barcelona", "lat": 41.3819, "lng": 2.1715, "price_range": "$$", "website": ""},
        ],
        'france': [
            {"time": "09:00", "place_name": "Eiffel Tower", "category": "landmark", "description": "Iconic iron tower", "neighborhood_or_city": "Paris", "address": "Champ de Mars, 5 Avenue Anatole France, 75007 Paris", "lat": 48.8584, "lng": 2.2945, "price_range": "$$", "website": "https://www.toureiffel.paris"},
            {"time": "14:00", "place_name": "Louvre Museum", "category": "landmark", "description": "World's largest art museum", "neighborhood_or_city": "Paris", "address": "Rue de Rivoli, 75001 Paris", "lat": 48.8606, "lng": 2.3376, "price_range": "$$", "website": "https://www.louvre.fr"},
            {"time": "19:00", "place_name": "Le Marais", "category": "restaurant", "description": "Historic district with great dining", "neighborhood_or_city": "Paris", "address": "Le Marais, 75004 Paris", "lat": 48.8566, "lng": 2.3622, "price_range": "$$$", "website": ""},
        ],
        'italy': [
            {"time": "09:00", "place_name": "Colosseum", "category": "landmark", "description": "Ancient Roman amphitheater", "neighborhood_or_city": "Rome", "address": "Piazza del Colosseo, 1, 00184 Roma", "lat": 41.8902, "lng": 12.4922, "price_range": "$$", "website": "https://www.coopculture.it"},
            {"time": "14:00", "place_name": "Trevi Fountain", "category": "landmark", "description": "Baroque fountain with coin tradition", "neighborhood_or_city": "Rome", "address": "Piazza di Trevi, 00187 Roma", "lat": 41.9009, "lng": 12.4833, "price_range": "Free", "website": ""},
            {"time": "19:00", "place_name": "Trastevere", "category": "restaurant", "description": "Traditional Roman neighborhood", "neighborhood_or_city": "Rome", "address": "Trastevere, 00153 Roma", "lat": 41.8897, "lng": 12.4683, "price_range": "$$", "website": ""},
        ]
    }
    
    # Get real places for destination or use generic ones
    places = real_places.get(destination, [
        {"time": "09:00", "place_name": "City Center", "category": "landmark", "description": "Explore the heart of the city", "neighborhood_or_city": trip.destination, "address": "", "lat": None, "lng": None, "price_range": "$", "website": ""},
        {"time": "14:00", "place_name": "Local Museum", "category": "landmark", "description": "Discover local history and culture", "neighborhood_or_city": trip.destination, "address": "", "lat": None, "lng": None, "price_range": "$$", "website": ""},
        {"time": "19:00", "place_name": "Traditional Restaurant", "category": "restaurant", "description": "Taste authentic local cuisine", "neighborhood_or_city": trip.destination, "address": "", "lat": None, "lng": None, "price_range": "$$", "website": ""},
    ])
    
    days = []
    for i in range(num_days):
        day_num = i + 1
        # Cycle through places if more days than places
        day_places = []
        for j in range(min(3, len(places))):
            place = places[j].copy()
            day_places.append(place)
        
        days.append({
            "day": day_num,
            "items": day_places
        })
    
    return {
        "destination": trip.destination,
        "start_date": trip.start_date.strftime("%Y-%m-%d"),
        "end_date": trip.end_date.strftime("%Y-%m-%d"),
        "days": days,
        "tips": [
            "Book attractions early.",
            "Use public transit passes for savings.",
        ],
    }


def _build_flowise_question(trip, user_instructions: str | None = None) -> str:
    """Build the detailed question for Flowise agent."""
    instructions = (user_instructions or "").strip()
    
    # Calculate days
    num_days = (trip.end_date - trip.start_date).days + 1
    
    # Build traveler details
    travelers = trip.travelers.all()
    traveler_count = len(travelers)
    traveler_details = []
    interests = []
    dietary_restrictions = []
    
    for traveler in travelers:
        traveler_details.append(f"{traveler.age} years old, {traveler.gender}")
        if traveler.interests:
            interests.append(traveler.interests)
        if traveler.disabilities_allergies:
            dietary_restrictions.append(traveler.disabilities_allergies)
    
    # Build budget info
    budget_info = ""
    if trip.budget_amount and trip.budget_currency:
        budget_info = f"budget={trip.budget_amount} {trip.budget_currency}"
    
    # Build transport preferences
    transport_info = ""
    if trip.transport_prefs:
        transport_info = f"transport={trip.transport_prefs}"
    
    # Build pace info based on traveler count and days
    pace = "moderate"
    if num_days <= 2:
        pace = "fast"
    elif num_days >= 7:
        pace = "relaxed"
    
    # Combine interests
    combined_interests = ", ".join(set(interests)) if interests else "general sightseeing"
    
    # Combine dietary restrictions
    combined_diet = ", ".join(set(dietary_restrictions)) if dietary_restrictions else "none"
    
    question = f"""You are a meticulous travel planner.
Build a day-by-day itinerary for {trip.destination} for {num_days} days.
Use ONLY real, well-known or locally popular places in {trip.destination} (e.g., for Italy: Colosseum, Trevi Fountain, Uffizi Gallery…).
Tailor choices to: origin={trip.origin}, travelers={traveler_count} people ({', '.join(traveler_details)}), interests={combined_interests}, diet/allergies={combined_diet}, {budget_info}, pace={pace}.
Constraints: cluster stops geographically to minimize backtracking; include opening hours when relevant; mix landmarks + food spots; end each day near next morning's start.
Output STRICT JSON only (no markdown, no prose).
Schema:
{{
  "destination": "{trip.destination}",
  "start_date": "{trip.start_date.strftime('%Y-%m-%d')}",
  "end_date": "{trip.end_date.strftime('%Y-%m-%d')}",
  "days": [
    {{
      "day": 1,
      "items": [
        {{
          "time": "10:00",
          "place_name": "Real Place Name",
          "category": "landmark",
          "description": "1–2 sentences; why it's good",
          "neighborhood_or_city": "City/Area",
          "address": "Full address if known",
          "lat": 41.8902,
          "lng": 12.4922,
          "price_range": "$$",
          "website": "https://example.com"
        }}
      ]
    }}
  ]
}}
Rules: No "Top place 1/2/3" or generic placeholders. If unsure about coordinates, leave lat/lng null but include address for geocoding. IMPORTANT: Return ONLY valid JSON format that parses correctly. Do not include any markdown formatting, explanations, or additional text."""

    if instructions:
        question += f"\n\nAdditional user instructions: {instructions}"
    
    return question


def _validate_place_names(itinerary: Dict[str, Any]) -> bool:
    """Check if itinerary contains placeholder names instead of real places."""
    placeholder_patterns = [
        "top place", "attraction 1", "attraction 2", "attraction 3",
        "famous museum", "popular restaurant", "local cafe", "main square",
        "historic site", "scenic viewpoint", "shopping area", "nightlife spot",
        "morning activity", "afternoon sight", "evening restaurant",
        "day 1", "day 2", "day 3", "spot 1", "spot 2", "spot 3"
    ]
    
    for day in itinerary.get('days', []):
        for item in day.get('items', []):
            place_name = item.get('place_name', '').lower()
            for pattern in placeholder_patterns:
                if pattern in place_name:
                    logger.warning(f"Found placeholder name: {item.get('place_name')}")
                    return False
    return True


def _parse_flowise_response(response_data: Any) -> Optional[Dict[str, Any]]:
    """Parse Flowise response and extract itinerary (JSON or text format)."""
    try:
        # Extract text from response
        if isinstance(response_data, dict) and 'text' in response_data:
            text = str(response_data.get('text', '')).strip()
        else:
            text = json.dumps(response_data)
        
        # Try to parse as JSON directly first
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass
        
        # Try to extract JSON from text
        start = text.find('{')
        end = text.rfind('}')
        if start != -1 and end != -1 and end > start:
            json_text = text[start:end + 1]
            try:
                return json.loads(json_text)
            except json.JSONDecodeError:
                pass
        
        # If no JSON found, parse the text format into structured data
        logger.info("Parsing text format response from Flowise")
        return _parse_text_itinerary(text)
        
    except Exception as e:
        logger.error(f"Error parsing Flowise response: {e}")
        return None

def _parse_text_itinerary(text: str) -> Dict[str, Any]:
    """Parse markdown/text itinerary into structured JSON format."""
    try:
        # Split into days
        days = []
        day_sections = text.split('### Day')
        
        for i, section in enumerate(day_sections):
            if i == 0:  # Skip the intro part
                continue
                
            lines = section.strip().split('\n')
            day_title = lines[0].strip() if lines else f"Day {i}"
            
            # Extract activities
            activities = []
            current_time = None
            current_activity = None
            current_description = None
            
            for line in lines[1:]:
                line = line.strip()
                if not line:
                    continue
                    
                # Check for time pattern (e.g., "09:00", "Morning:", "Afternoon:")
                if any(time_word in line.lower() for time_word in ['morning', 'afternoon', 'evening']) or ':' in line[:5]:
                    if current_activity and current_time:
                        activities.append({
                            "time": current_time,
                            "activity": current_activity,
                            "description": current_description or "",
                            "location": "",
                            "cost": ""
                        })
                    
                    current_time = line.replace('**', '').replace(':', '').strip()
                    current_activity = None
                    current_description = None
                
                # Check for activity pattern (starts with -)
                elif line.startswith('-') and '**' in line:
                    if current_activity and current_time:
                        activities.append({
                            "time": current_time,
                            "activity": current_activity,
                            "description": current_description or "",
                            "location": "",
                            "cost": ""
                        })
                    
                    # Extract activity name
                    activity_text = line.replace('-', '').replace('**', '').strip()
                    if ':' in activity_text:
                        current_activity = activity_text.split(':')[0].strip()
                        current_description = activity_text.split(':', 1)[1].strip()
                    else:
                        current_activity = activity_text
                        current_description = ""
                
                # Description line
                elif current_activity and not line.startswith('-') and not any(time_word in line.lower() for time_word in ['morning', 'afternoon', 'evening']):
                    if current_description:
                        current_description += " " + line
                    else:
                        current_description = line
            
            # Add the last activity
            if current_activity and current_time:
                activities.append({
                    "time": current_time,
                    "activity": current_activity,
                    "description": current_description or "",
                    "location": "",
                    "cost": ""
                })
            
            if activities:  # Only add day if it has activities
                days.append({
                    "day": i,
                    "title": day_title,
                    "activities": activities
                })
        
        return {
            "destination": "",
            "duration": len(days),
            "days": days
        }
        
    except Exception as e:
        logger.error(f"Error parsing text itinerary: {e}")
        return None


def _enrich_itinerary_with_coordinates(itinerary: Dict[str, Any]) -> Dict[str, Any]:
    """Enrich itinerary items with coordinates using geocoding."""
    destination = itinerary.get('destination', '')
    
    for day in itinerary.get('days', []):
        for item in day.get('items', []):
            # Only geocode if coordinates are missing
            if not item.get('lat') or not item.get('lng'):
                enriched_item = enrich_place_with_coordinates(item, destination)
                # Update the item with enriched data
                item.update(enriched_item)
    
    return itinerary


def generate_itinerary(trip, user_instructions: str | None = None) -> Dict[str, Any]:
    """
    Generate itinerary using Flowise agent with robust error handling.
    
    Args:
        trip: TripRequest instance with all trip details
        user_instructions: Optional user instructions
        
    Returns:
        Dict containing the generated itinerary
    """
    try:
        # Build the detailed question for Flowise
        question = _build_flowise_question(trip, user_instructions)
        
        # Get Flowise configuration
        api_url = os.getenv('FLOWISE_API_URL', 'https://cloud.flowiseai.com/api/v1/prediction/b05a3fca-0844-46af-9570-848d0caa9ec5')
        headers = {}
        flowise_key = os.getenv('FLOWISE_API_KEY')
        if flowise_key:
            headers['Authorization'] = f"Bearer {flowise_key}"
        
        logger.info(f"Calling Flowise API for {trip.destination} trip")
        
        # Make request to Flowise
        resp = requests.post(
            api_url, 
            json={"question": question}, 
            headers=headers, 
            timeout=60
        )
        resp.raise_for_status()
        data = resp.json()
        
        # Parse the response
        itinerary = _parse_flowise_response(data)
        if not itinerary:
            logger.error("Failed to parse Flowise response")
            return _stub_itinerary(trip)
        
        # Validate place names (check for placeholders)
        if not _validate_place_names(itinerary):
            logger.warning("Found placeholder names, requesting retry from Flowise")
            # Retry with specific instruction about placeholders
            retry_question = f"""Some items were placeholders. Replace them with real named places in {trip.destination}. 
Return the same JSON schema as before with actual place names like Colosseum, Trevi Fountain, etc."""
            
            try:
                retry_resp = requests.post(
                    api_url, 
                    json={"question": retry_question}, 
                    headers=headers, 
                    timeout=60
                )
                retry_resp.raise_for_status()
                retry_data = retry_resp.json()
                itinerary = _parse_flowise_response(retry_data)
                
                if not itinerary or not _validate_place_names(itinerary):
                    logger.error("Retry also failed, using fallback")
                    return _stub_itinerary(trip)
            except Exception as e:
                logger.error(f"Retry request failed: {e}")
                return _stub_itinerary(trip)
        
        # Enrich with coordinates
        itinerary = _enrich_itinerary_with_coordinates(itinerary)
        
        # Store raw response for debugging (in production, you might want to log this)
        logger.info(f"Successfully generated itinerary for {trip.destination}")
        
        return itinerary
        
    except requests.exceptions.Timeout:
        logger.error("Flowise API timeout")
        return _stub_itinerary(trip)
    except requests.exceptions.RequestException as e:
        logger.error(f"Flowise API request failed: {e}")
        return _stub_itinerary(trip)
    except Exception as e:
        logger.error(f"Unexpected error generating itinerary: {e}")
        return _stub_itinerary(trip)



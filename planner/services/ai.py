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
    """Fallback itinerary when Flowise fails."""
    num_days = (trip.end_date - trip.start_date).days + 1
    days = []
    for i in range(num_days):
        day_num = i + 1
        days.append({
            "day": day_num,
            "items": [
                {"time": "09:00", "place_name": f"Morning Activity {day_num}", "category": "other", "description": "Start your day with a local experience", "neighborhood_or_city": trip.destination, "address": "", "lat": None, "lng": None, "price_range": "$$", "website": ""},
                {"time": "14:00", "place_name": f"Afternoon Sight {day_num}", "category": "landmark", "description": "Explore a famous landmark", "neighborhood_or_city": trip.destination, "address": "", "lat": None, "lng": None, "price_range": "$", "website": ""},
                {"time": "19:00", "place_name": f"Evening Restaurant {day_num}", "category": "restaurant", "description": "Enjoy local cuisine", "neighborhood_or_city": trip.destination, "address": "", "lat": None, "lng": None, "price_range": "$$$", "website": ""},
            ]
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
Rules: No "Top place 1/2/3" or generic placeholders. If unsure about coordinates, leave lat/lng null but include address for geocoding. Return valid JSON that parses."""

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
    """Parse Flowise response and extract JSON itinerary."""
    try:
        # Extract text from response
        if isinstance(response_data, dict) and 'text' in response_data:
            text = str(response_data.get('text', '')).strip()
        else:
            text = json.dumps(response_data)
        
        # Try to parse as JSON directly
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            # Try to extract JSON from text
            start = text.find('{')
            end = text.rfind('}')
            if start != -1 and end != -1 and end > start:
                json_text = text[start:end + 1]
                return json.loads(json_text)
        
        logger.error(f"Could not parse JSON from Flowise response: {text[:200]}...")
        return None
        
    except Exception as e:
        logger.error(f"Error parsing Flowise response: {e}")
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
        api_url = os.getenv('FLOWISE_API_URL', 'https://cloud.flowiseai.com/api/v1/prediction/74b06642-4866-4053-afb4-a936e5ba4536')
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



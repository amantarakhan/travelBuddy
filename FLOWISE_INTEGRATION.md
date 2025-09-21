# Flowise AI Integration

This document describes the Flowise AI integration for generating real travel itineraries.

## Overview

The TravelBuddy app now integrates with Flowise AI to generate personalized travel itineraries with real places, coordinates, and detailed information.

## Environment Variables

Set these environment variables to enable the Flowise integration:

```bash
# Required for Flowise AI
FLOWISE_API_URL=https://cloud.flowiseai.com/api/v1/prediction/b05a3fca-0844-46af-9570-848d0caa9ec5
FLOWISE_API_KEY=your_flowise_api_key_here

# Optional for enhanced geocoding
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

## Features

### 1. Real Place Integration
- Generates itineraries with actual place names (Colosseum, Trevi Fountain, etc.)
- No placeholder names like "Top place 1" or "Attraction 2"
- Validates place names and retries if placeholders are detected

### 2. Comprehensive Data Schema
Each itinerary item includes:
- `place_name`: Real name of the place
- `category`: Type (landmark, restaurant, museum, park, beach, etc.)
- `description`: 1-2 sentences explaining why it's worth visiting
- `neighborhood_or_city`: Area or city name
- `address`: Full address if available
- `lat`/`lng`: Coordinates for mapping
- `price_range`: $, $$, $$$, or "free"
- `website`: Official website if available

### 3. Smart Question Building
The system builds detailed prompts for Flowise including:
- Trip duration and dates
- Traveler demographics and interests
- Budget and transport preferences
- Dietary restrictions and allergies
- Pace preferences (fast/moderate/relaxed)

### 4. Geocoding Integration
- Automatically enriches places with coordinates
- Uses Google Maps API if available, falls back to Nominatim
- Handles missing coordinates gracefully

### 5. Error Handling
- Graceful fallback to stub itinerary if Flowise fails
- Retry mechanism for placeholder detection
- Comprehensive logging for debugging
- User-friendly error messages

## API Integration

### Flowise Question Template
```
You are a meticulous travel planner.
Build a day-by-day itinerary for {destination} for {days} days.
Use ONLY real, well-known or locally popular places in {destination}.
Tailor choices to: origin={origin}, travelers={count} people, interests={interests}, etc.
Output STRICT JSON only (no markdown, no prose).
```

### Response Schema
```json
{
  "destination": "Rome",
  "start_date": "2025-10-17",
  "end_date": "2025-10-20",
  "days": [
    {
      "day": 1,
      "items": [
        {
          "time": "10:00",
          "place_name": "Colosseum",
          "category": "landmark",
          "description": "Ancient Roman amphitheater, must-see landmark",
          "neighborhood_or_city": "Rome",
          "address": "Piazza del Colosseo, 1, 00184 Roma RM, Italy",
          "lat": 41.8902,
          "lng": 12.4922,
          "price_range": "$$",
          "website": "https://www.coopculture.it"
        }
      ]
    }
  ]
}
```

## Testing

Run the integration test:
```bash
python test_flowise_integration.py
```

This will:
1. Create a test trip to Rome
2. Call the Flowise API
3. Validate the response
4. Check for placeholder names
5. Clean up test data

## Fallback Behavior

If Flowise is unavailable or returns errors:
1. System logs the error
2. Falls back to stub itinerary with placeholder names
3. User sees a basic itinerary instead of an error
4. System remains functional

## Performance

- API timeout: 60 seconds
- Retry mechanism for placeholder detection
- Geocoding happens asynchronously
- Caching for repeated requests (future enhancement)

## Security

- API keys stored in environment variables
- No hardcoded credentials
- Proper error handling prevents data leaks
- User data sanitized before sending to API

## Future Enhancements

1. **Async Processing**: Use Celery for background itinerary generation
2. **Caching**: Cache successful responses to reduce API calls
3. **Rate Limiting**: Implement rate limiting for API calls
4. **A/B Testing**: Test different prompt templates
5. **Analytics**: Track success rates and user preferences

from __future__ import annotations

import json
import os
from typing import Dict, Any
import requests


def _stub_itinerary(trip) -> Dict[str, Any]:
    num_days = (trip.end_date - trip.start_date).days + 1
    days = []
    for i in range(num_days):
        day_num = i + 1
        days.append({
            "day": day_num,
            "items": [
                {"time": "morning", "place": f"Top spot {day_num}", "note": "Coffee and walk"},
                {"time": "afternoon", "place": f"Museum {day_num}", "note": "Culture time"},
                {"time": "evening", "place": f"Local eats {day_num}", "note": "Dinner"},
            ]
        })
    return {
        "destination": trip.destination,
        "days": days,
        "tips": [
            "Book attractions early.",
            "Use public transit passes for savings.",
        ],
    }


def generate_itinerary(trip, user_instructions: str | None = None) -> Dict[str, Any]:
    try:
        # Build a combined question from trip details and user input
        instructions = (user_instructions or "").strip()
        traveler_str = ", ".join([f"{t.age}/{t.gender}" for t in trip.travelers.all()])
        question = (
            "Generate a concise JSON itinerary. Schema: "
            "{destination: string, days: [{day: number, items: [{time: string, place: string, note: string}]}], tips: string[]}. "
            f"Origin: {trip.origin}. Destination: {trip.destination}. Dates: {trip.start_date} to {trip.end_date}. "
            f"Budget: {trip.budget_amount or ''} {trip.budget_currency or ''}. Transport: {trip.transport_prefs or ''}. "
            f"Taxi airport->hotel: {trip.taxi_airport_to_hotel}. Travelers: {traveler_str}. "
            + (f"User instructions: {instructions}. " if instructions else "")
            + "Return ONLY JSON."
        )

        api_url = os.getenv('FLOWISE_API_URL', 'https://cloud.flowiseai.com/api/v1/prediction/e6573cd7-d446-4dff-ab5e-2363b676a7e2')
        headers = {}
        flowise_key = os.getenv('FLOWISE_API_KEY')
        if flowise_key:
            headers['Authorization'] = f"Bearer {flowise_key}"
        resp = requests.post(api_url, json={"question": question}, headers=headers, timeout=60)
        resp.raise_for_status()
        data = resp.json()

        # Try to extract JSON itinerary from Flowise response
        if isinstance(data, dict) and 'text' in data:
            text = str(data.get('text', '')).strip()
        else:
            text = json.dumps(data)

        try:
            return json.loads(text)
        except Exception:
            start = text.find('{')
            end = text.rfind('}')
            if start != -1 and end != -1 and end > start:
                return json.loads(text[start:end + 1])
            return _stub_itinerary(trip)
    except Exception:
        return _stub_itinerary(trip)



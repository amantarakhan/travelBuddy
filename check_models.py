#!/usr/bin/env python3
"""
Check available models in Google AI Studio API
"""

import requests
import json

def check_available_models():
    """Check what models are available in Google AI Studio API."""
    
    api_key = "AIzaSyBAMyQz9im4Wlj-gKnXT7ySUt5Kdcp4fY4"
    url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
    
    try:
        response = requests.get(url, timeout=30)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("Available models:")
            for model in data.get('models', []):
                print(f"  - {model['name']}")
                if 'supportedGenerationMethods' in model:
                    print(f"    Methods: {model['supportedGenerationMethods']}")
                print()
        else:
            print(f"Error: {response.text}")
            
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == "__main__":
    check_available_models()

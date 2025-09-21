#!/usr/bin/env python3
"""
Test script for Google AI Studio Imagen API
"""

import requests
import base64
import json
from PIL import Image
import io

def test_imagen_api():
    """Test the Google AI Studio Imagen API with image generation."""
    
    api_key = "AIzaSyBAMyQz9im4Wlj-gKnXT7ySUt5Kdcp4fY4"
    
    # Create a simple test image
    test_image = Image.new('RGB', (400, 400), color='lightblue')
    from PIL import ImageDraw, ImageFont
    draw = ImageDraw.Draw(test_image)
    try:
        font = ImageFont.load_default()
    except:
        font = None
    draw.text((50, 50), "TEST", fill='darkblue', font=font)
    
    # Convert to base64
    output = io.BytesIO()
    test_image.save(output, format='JPEG', quality=90)
    image_data = output.getvalue()
    image_base64 = base64.b64encode(image_data).decode('utf-8')
    
    # Try different Imagen models
    imagen_models = [
        "imagen-4.0-ultra-generate-preview-06-06",
        "imagen-4.0-generate-preview-06-06", 
        "imagen-3.0-generate-002"
    ]
    
    prompt = "Transform this image into a cute cartoon character with vibrant colors and smooth lines."
    
    for model in imagen_models:
        print(f"\nTesting Imagen model: {model}")
        
        # Imagen API payload structure
        payload = {
            "instances": [
                {
                    "prompt": f"{prompt} Based on this reference image:",
                    "image": {
                        "bytesBase64Encoded": image_base64
                    }
                }
            ],
            "parameters": {
                "sampleCount": 1,
                "aspectRatio": "1:1",
                "safetyFilterLevel": "block_some",
                "personGeneration": "allow_adult"
            }
        }
        
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:predict?key={api_key}"
        
        try:
            response = requests.post(url, json=payload, timeout=60)
            print(f"Status Code: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                print(f"Response keys: {list(data.keys())}")
                
                if 'predictions' in data and data['predictions']:
                    prediction = data['predictions'][0]
                    print(f"Prediction keys: {list(prediction.keys())}")
                    
                    # Look for generated image
                    for field in ['bytesBase64Encoded', 'image', 'generatedImage', 'result']:
                        if field in prediction:
                            print(f"Found image data in field: {field}")
                            image_data = prediction[field]
                            if isinstance(image_data, str):
                                print(f"Image data length: {len(image_data)} characters")
                                # Save the generated image
                                try:
                                    decoded_image = base64.b64decode(image_data)
                                    result_image = Image.open(io.BytesIO(decoded_image))
                                    result_image.save(f"generated_avatar_{model.replace(':', '_')}.jpg")
                                    print(f"Saved generated image as generated_avatar_{model.replace(':', '_')}.jpg")
                                except Exception as e:
                                    print(f"Error saving image: {e}")
                                return True
                else:
                    print("No predictions in response")
                    print(f"Full response: {json.dumps(data, indent=2)}")
            else:
                print(f"Error: {response.text}")
                
        except Exception as e:
            print(f"Exception: {e}")
    
    return False

if __name__ == "__main__":
    success = test_imagen_api()
    if success:
        print("\n✅ Image generation successful!")
    else:
        print("\n❌ Image generation failed")

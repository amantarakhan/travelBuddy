"""
Avatar generation service using Google AI Studio API.
Converts user photos to cartoonish style characters.
"""

import os
import base64
import requests
import logging
from typing import Optional, Dict, Any
from django.conf import settings
from PIL import Image
import io

logger = logging.getLogger(__name__)


def convert_image_to_cartoon(image_data: bytes, style: str = "cartoon") -> Optional[bytes]:
    """
    Convert user photo to cartoonish style using Google AI Studio API.
    
    Args:
        image_data: Raw image bytes
        style: Style of cartoon conversion ("cartoon", "anime", "pixar", "disney")
        
    Returns:
        Converted image bytes or None if failed
    """
    try:
        # Import google generativeai
        import google.generativeai as genai
        
        # Get API key
        api_key = getattr(settings, 'GOOGLE_AI_STUDIO_API_KEY', '')
        if not api_key:
            logger.error("Google AI Studio API key not configured")
            return None
        
        # Configure the API
        genai.configure(api_key=api_key)
        
        # Create style-specific prompts - optimized for better API success
        style_prompts = {
            "cartoon": "Create a vibrant cartoon character from this photo. Make it look like a modern animated character with bright colors, smooth lines, and a friendly appearance. Transform it into a 2D cartoon style similar to popular animated shows.",
            "anime": "Create an anime-style character portrait. Transform into Japanese animation style with large eyes, stylized features, and vibrant colors.",
            "pixar": "Convert this photo to Pixar-style 3D cartoon character. Make it look like a character from a Pixar movie with smooth, rounded features, vibrant colors, and that distinctive Pixar 3D animation style.",
            "disney": "Transform this photo into a Disney-style cartoon character. Make it look like a character from a Disney animated movie with classic animation style, smooth lines, and Disney's signature art style.",
        }
        
        prompt = style_prompts.get(style, style_prompts["cartoon"])
        
        # Open the image with PIL
        image = Image.open(io.BytesIO(image_data))
        
        # Get the model with generation config for better results
        generation_config = genai.types.GenerationConfig(
            temperature=0.7,
            top_k=40,
            top_p=0.95,
            max_output_tokens=4096,
        )
        
        model = genai.GenerativeModel(
            "gemini-2.5-flash-image-preview",
            generation_config=generation_config
        )
        
        logger.info(f"Generating {style} avatar using Google AI Studio")
        
        # Try multiple attempts with different approaches for problematic styles
        max_attempts = 3
        for attempt in range(max_attempts):
            try:
                if attempt == 0:
                    # First attempt: standard approach
                    response = model.generate_content([prompt, image])
                elif attempt == 1:
                    # Second attempt: more specific prompt for problematic styles
                    if style == "anime":
                        enhanced_prompt = "Create a beautiful anime character from this photo. Make it look like a high-quality Japanese animation with large expressive eyes, smooth skin, and vibrant anime art style."
                        response = model.generate_content([enhanced_prompt, image])
                    elif style == "cartoon":
                        enhanced_prompt = f"{prompt} Generate a high-quality {style} style avatar. Ensure the output is a complete, well-rendered image with proper details and colors."
                        response = model.generate_content([enhanced_prompt, image])
                    else:
                        response = model.generate_content([prompt, image])
                else:
                    # Third attempt: alternative approach
                    if style == "anime":
                        alt_prompt = "Transform this photo into an anime character. Create a stylized anime portrait with large eyes, clean lines, and Japanese animation aesthetics."
                        response = model.generate_content([alt_prompt, image])
                    elif style == "cartoon":
                        alt_prompt = f"Create a {style} style character portrait from this photo. Make it look professional and well-detailed with vibrant colors and clean artistic style."
                        response = model.generate_content([alt_prompt, image])
                    else:
                        response = model.generate_content([prompt, image])
                
                # Extract the generated image from response
                if hasattr(response, 'parts') and response.parts:
                    for part in response.parts:
                        if hasattr(part, 'inline_data') and part.inline_data:
                            # Check if it's an image
                            if part.inline_data.mime_type and part.inline_data.mime_type.startswith('image/'):
                                logger.info(f"Found generated {style} image on attempt {attempt + 1}, size: {len(part.inline_data.data)} bytes")
                                return part.inline_data.data
                
                # If no image found, try next attempt
                if attempt < max_attempts - 1:
                    logger.warning(f"No image found in attempt {attempt + 1} for {style}, trying again...")
                    import time
                    time.sleep(1)  # Brief delay before retry
                    
            except Exception as e:
                logger.warning(f"Attempt {attempt + 1} failed for {style}: {e}")
                if attempt < max_attempts - 1:
                    import time
                    time.sleep(2)  # Longer delay for errors
                else:
                    raise e
        
        logger.error(f"No image data found in AI Studio response after {max_attempts} attempts for {style}")
        return None
        
    except ImportError:
        logger.error("google-generativeai library not installed")
        return None
    except Exception as e:
        logger.error(f"Error converting image to cartoon: {e}")
        return None


def process_uploaded_image(image_file) -> Optional[bytes]:
    """
    Process and optimize uploaded image before sending to AI.
    
    Args:
        image_file: Django uploaded file
        
    Returns:
        Optimized image bytes or None if failed
    """
    try:
        # Read the uploaded file
        image_data = image_file.read()
        
        # Open with PIL to process
        image = Image.open(io.BytesIO(image_data))
        
        # Convert to RGB if necessary
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Resize to optimal size for API (512x512 for best results)
        target_size = 512
        if image.width != target_size or image.height != target_size:
            # Resize maintaining aspect ratio, then center crop to square
            image.thumbnail((target_size, target_size), Image.Resampling.LANCZOS)
            
            # Create square image by centering the thumbnail
            square_image = Image.new('RGB', (target_size, target_size), (255, 255, 255))
            paste_x = (target_size - image.width) // 2
            paste_y = (target_size - image.height) // 2
            square_image.paste(image, (paste_x, paste_y))
            image = square_image
        
        # Save as JPEG with high quality for better AI processing
        output = io.BytesIO()
        image.save(output, format='JPEG', quality=95, optimize=True)
        
        return output.getvalue()
        
    except Exception as e:
        logger.error(f"Error processing uploaded image: {e}")
        return None


def create_fallback_avatar(image_data: bytes, style: str) -> Optional[bytes]:
    """
    Create a fallback cartoon avatar using image processing.
    This is used when AI Studio fails.
    """
    try:
        from PIL import Image, ImageFilter, ImageEnhance
        import io
        
        # Open the image
        image = Image.open(io.BytesIO(image_data))
        
        # Convert to RGB if necessary
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Apply cartoon-like effects based on style
        if style == "cartoon":
            # Increase saturation and contrast
            enhancer = ImageEnhance.Color(image)
            image = enhancer.enhance(1.5)
            enhancer = ImageEnhance.Contrast(image)
            image = enhancer.enhance(1.3)
            # Apply slight blur for cartoon effect
            image = image.filter(ImageFilter.GaussianBlur(radius=0.5))
            
        elif style == "anime":
            # High contrast and saturation for anime style
            enhancer = ImageEnhance.Color(image)
            image = enhancer.enhance(2.0)
            enhancer = ImageEnhance.Contrast(image)
            image = enhancer.enhance(1.5)
            
        elif style == "pixar":
            # Smooth, rounded look
            enhancer = ImageEnhance.Color(image)
            image = enhancer.enhance(1.3)
            image = image.filter(ImageFilter.GaussianBlur(radius=1.0))
            
        elif style == "disney":
            # Classic animation look
            enhancer = ImageEnhance.Color(image)
            image = enhancer.enhance(1.4)
            enhancer = ImageEnhance.Contrast(image)
            image = enhancer.enhance(1.2)
        
        # Resize to standard avatar size
        image = image.resize((400, 400), Image.Resampling.LANCZOS)
        
        # Convert back to bytes
        output = io.BytesIO()
        image.save(output, format='JPEG', quality=90)
        return output.getvalue()
        
    except Exception as e:
        logger.error(f"Error creating fallback avatar: {e}")
        return None


def generate_avatar_variations(image_data: bytes) -> Dict[str, Optional[bytes]]:
    """
    Generate multiple cartoon style variations of the same image.
    
    Args:
        image_data: Raw image bytes
        
    Returns:
        Dictionary with different style variations
    """
    styles = ["cartoon", "anime", "pixar", "disney"]
    results = {}
    
    for style in styles:
        logger.info(f"Generating {style} avatar variation using Google AI Studio")
        result = convert_image_to_cartoon(image_data, style)
        
        # If AI Studio fails, use fallback
        if result is None:
            logger.warning(f"AI Studio failed for {style}, using fallback")
            result = create_fallback_avatar(image_data, style)
        
        results[style] = result
        
        # Add small delay between requests to avoid rate limiting
        import time
        time.sleep(1)  # 1 second delay between API calls
    
    return results
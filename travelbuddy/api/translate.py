"""
Translation API endpoints for TravelBuddy
Provides secure proxy endpoints for Google Cloud Translation, Speech-to-Text, and Text-to-Speech APIs
"""

import os
import json
import base64
import requests
from django.http import JsonResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
import logging

logger = logging.getLogger(__name__)

# Get Google API key from environment
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", "AIzaSyC_HmzcuWbU7rqIzlgoksRo-7iK60y1xaQ")


@csrf_exempt
@require_http_methods(["POST"])
def translate_text(request):
    """
    Translate text using Google Cloud Translation API v2
    Accepts: JSON { "text": "...", "target": "ar", "source": "en" (optional) }
    Returns: JSON { "translatedText": "..." }
    """
    try:
        data = json.loads(request.body or "{}")
        text = data.get("text", "").strip()
        target = data.get("target", "en")
        source = data.get("source")  # Optional
        
        if not text:
            return HttpResponseBadRequest("Missing text parameter")
        
        # Google Translation API v2 endpoint
        url = f"https://translation.googleapis.com/language/translate/v2?key={GOOGLE_API_KEY}"
        
        payload = {
            "q": text,
            "target": target,
            "format": "text"
        }
        
        if source:
            payload["source"] = source
        
        # Make request to Google API
        response = requests.post(url, json=payload, timeout=15)
        response.raise_for_status()
        
        result = response.json()
        
        try:
            translated_text = result["data"]["translations"][0]["translatedText"]
            return JsonResponse({"translatedText": translated_text})
        except (KeyError, IndexError) as e:
            logger.error(f"Translation API response parsing error: {e}")
            return JsonResponse({"error": "Invalid response from translation service"}, status=500)
            
    except requests.exceptions.RequestException as e:
        logger.error(f"Translation API request failed: {e}")
        return JsonResponse({"error": "Translation service unavailable"}, status=503)
    except json.JSONDecodeError:
        return HttpResponseBadRequest("Invalid JSON in request body")
    except Exception as e:
        logger.error(f"Translation error: {e}")
        return JsonResponse({"error": "Internal server error"}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def speech_to_text(request):
    """
    Convert speech to text using Google Cloud Speech-to-Text API
    Accepts: multipart/form-data with 'audio' (webm/ogg) and 'lang' (e.g., 'ar' or 'en')
    Returns: JSON { "text": "..." }
    """
    try:
        lang = request.POST.get("lang", "en-US")
        audio_file = request.FILES.get("audio")
        
        if not audio_file:
            return HttpResponseBadRequest("Missing audio file")
        
        # Read audio bytes
        audio_bytes = audio_file.read()
        
        # Google Speech-to-Text API v1 endpoint
        stt_url = f"https://speech.googleapis.com/v1/speech:recognize?key={GOOGLE_API_KEY}"
        
        # Configure recognition settings
        config = {
            "encoding": "WEBM_OPUS",  # Typical from MediaRecorder in Chrome
            "languageCode": lang if "-" in lang else f"{lang}-{lang.upper()}",
            "enableAutomaticPunctuation": True,
            "enableWordTimeOffsets": False
        }
        
        request_data = {
            "config": config,
            "audio": {
                "content": base64.b64encode(audio_bytes).decode('utf-8')
            }
        }
        
        # Make request to Google Speech API
        response = requests.post(stt_url, json=request_data, timeout=30)
        response.raise_for_status()
        
        result = response.json()
        
        try:
            if "results" in result and result["results"]:
                transcript = result["results"][0]["alternatives"][0]["transcript"]
                return JsonResponse({"text": transcript})
            else:
                return JsonResponse({"text": ""})  # No speech detected
        except (KeyError, IndexError) as e:
            logger.error(f"Speech-to-text response parsing error: {e}")
            return JsonResponse({"error": "Could not process speech audio"}, status=500)
            
    except requests.exceptions.RequestException as e:
        logger.error(f"Speech-to-text API request failed: {e}")
        return JsonResponse({"error": "Speech recognition service unavailable"}, status=503)
    except Exception as e:
        logger.error(f"Speech-to-text error: {e}")
        return JsonResponse({"error": "Internal server error"}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def text_to_speech(request):
    """
    Convert text to speech using Google Cloud Text-to-Speech API
    Accepts: JSON { "text": "...", "lang": "ar" }
    Returns: JSON { "audioContent": "<base64 mp3>" }
    """
    try:
        data = json.loads(request.body or "{}")
        text = data.get("text", "").strip()
        lang = data.get("lang", "en")
        
        if not text:
            return HttpResponseBadRequest("Missing text parameter")
        
        # Google Text-to-Speech API v1 endpoint
        tts_url = f"https://texttospeech.googleapis.com/v1/text:synthesize?key={GOOGLE_API_KEY}"
        
        # Configure voice and audio settings
        request_data = {
            "input": {"text": text},
            "voice": {
                "languageCode": lang if "-" in lang else f"{lang}-{lang.upper()}",
                "ssmlGender": "NEUTRAL"
            },
            "audioConfig": {
                "audioEncoding": "MP3"
            }
        }
        
        # Make request to Google TTS API
        response = requests.post(tts_url, json=request_data, timeout=30)
        response.raise_for_status()
        
        result = response.json()
        
        if "audioContent" not in result:
            logger.error("TTS API response missing audioContent")
            return JsonResponse({"error": "Could not generate speech audio"}, status=500)
        
        return JsonResponse({"audioContent": result["audioContent"]})
        
    except requests.exceptions.RequestException as e:
        logger.error(f"Text-to-speech API request failed: {e}")
        return JsonResponse({"error": "Text-to-speech service unavailable"}, status=503)
    except json.JSONDecodeError:
        return HttpResponseBadRequest("Invalid JSON in request body")
    except Exception as e:
        logger.error(f"Text-to-speech error: {e}")
        return JsonResponse({"error": "Internal server error"}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_supported_languages(request):
    """
    Get list of supported languages for translation
    Returns: JSON { "languages": [...] }
    """
    try:
        url = f"https://translation.googleapis.com/language/translate/v2/languages?key={GOOGLE_API_KEY}"
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        
        result = response.json()
        google_languages = result.get("data", {}).get("languages", [])
        
        # Language code to name mapping
        language_names = {
            "auto": "Auto-detect",
            "en": "English",
            "ar": "Arabic", 
            "es": "Spanish",
            "fr": "French",
            "de": "German",
            "it": "Italian",
            "pt": "Portuguese",
            "ru": "Russian",
            "ja": "Japanese",
            "ko": "Korean",
            "zh": "Chinese",
            "zh-CN": "Chinese (Simplified)",
            "zh-TW": "Chinese (Traditional)",
            "hi": "Hindi",
            "tr": "Turkish",
            "nl": "Dutch",
            "sv": "Swedish",
            "da": "Danish",
            "no": "Norwegian",
            "fi": "Finnish",
            "pl": "Polish",
            "cs": "Czech",
            "hu": "Hungarian",
            "ro": "Romanian",
            "bg": "Bulgarian",
            "hr": "Croatian",
            "sk": "Slovak",
            "sl": "Slovenian",
            "et": "Estonian",
            "lv": "Latvian",
            "lt": "Lithuanian",
            "uk": "Ukrainian",
            "be": "Belarusian",
            "mk": "Macedonian",
            "sr": "Serbian",
            "bs": "Bosnian",
            "sq": "Albanian",
            "mt": "Maltese",
            "is": "Icelandic",
            "ga": "Irish",
            "cy": "Welsh",
            "eu": "Basque",
            "ca": "Catalan",
            "gl": "Galician",
            "af": "Afrikaans",
            "sw": "Swahili",
            "am": "Amharic",
            "az": "Azerbaijani",
            "bn": "Bengali",
            "gu": "Gujarati",
            "he": "Hebrew",
            "ka": "Georgian",
            "kk": "Kazakh",
            "km": "Khmer",
            "kn": "Kannada",
            "ky": "Kyrgyz",
            "lo": "Lao",
            "ml": "Malayalam",
            "mn": "Mongolian",
            "my": "Burmese",
            "ne": "Nepali",
            "pa": "Punjabi",
            "si": "Sinhala",
            "ta": "Tamil",
            "te": "Telugu",
            "th": "Thai",
            "ug": "Uyghur",
            "ur": "Urdu",
            "uz": "Uzbek",
            "vi": "Vietnamese",
            "yo": "Yoruba",
            "zu": "Zulu"
        }
        
        # Process languages and add names
        languages = []
        
        # Add auto-detect first
        languages.append({"language": "auto", "name": "Auto-detect"})
        
        # Add languages from Google API with names
        for lang in google_languages:
            lang_code = lang.get("language", "")
            if lang_code in language_names:
                languages.append({
                    "language": lang_code,
                    "name": language_names[lang_code]
                })
        
        # Sort by name (except auto-detect which stays first)
        other_langs = sorted(languages[1:], key=lambda x: x["name"])
        languages = [languages[0]] + other_langs
        
        return JsonResponse({"languages": languages})
        
    except requests.exceptions.RequestException as e:
        logger.error(f"Languages API request failed: {e}")
        # Return common languages as fallback
        fallback_languages = [
            {"language": "auto", "name": "Auto-detect"},
            {"language": "en", "name": "English"},
            {"language": "ar", "name": "Arabic"},
            {"language": "es", "name": "Spanish"},
            {"language": "fr", "name": "French"},
            {"language": "de", "name": "German"},
            {"language": "it", "name": "Italian"},
            {"language": "pt", "name": "Portuguese"},
            {"language": "ru", "name": "Russian"},
            {"language": "ja", "name": "Japanese"},
            {"language": "ko", "name": "Korean"},
            {"language": "zh", "name": "Chinese"},
            {"language": "hi", "name": "Hindi"},
            {"language": "tr", "name": "Turkish"},
            {"language": "nl", "name": "Dutch"},
            {"language": "sv", "name": "Swedish"},
            {"language": "da", "name": "Danish"},
            {"language": "no", "name": "Norwegian"},
            {"language": "fi", "name": "Finnish"},
            {"language": "pl", "name": "Polish"},
            {"language": "cs", "name": "Czech"}
        ]
        return JsonResponse({"languages": fallback_languages})
    except Exception as e:
        logger.error(f"Get languages error: {e}")
        return JsonResponse({"error": "Internal server error"}, status=500)

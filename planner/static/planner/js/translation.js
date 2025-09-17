// Google Cloud Translation API Integration
class TranslationService {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.baseUrl = 'https://translation.googleapis.com/language/translate/v2';
    }

    async translateText(text, sourceLang, targetLang) {
        try {
            const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    q: text,
                    source: sourceLang,
                    target: targetLang,
                    format: 'text'
                })
            });

            if (!response.ok) {
                throw new Error(`Translation API error: ${response.status}`);
            }

            const data = await response.json();
            return data.data.translations[0].translatedText;
        } catch (error) {
            console.error('Translation error:', error);
            return `Translation error: ${error.message}`;
        }
    }

    async detectLanguage(text) {
        try {
            const response = await fetch(`${this.baseUrl}/detect?key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    q: text
                })
            });

            if (!response.ok) {
                throw new Error(`Language detection API error: ${response.status}`);
            }

            const data = await response.json();
            return data.data.detections[0][0].language;
        } catch (error) {
            console.error('Language detection error:', error);
            return 'en'; // Default to English
        }
    }

    async getSupportedLanguages() {
        try {
            const response = await fetch(`${this.baseUrl}/languages?key=${this.apiKey}`);
            
            if (!response.ok) {
                throw new Error(`Languages API error: ${response.status}`);
            }

            const data = await response.json();
            return data.data.languages;
        } catch (error) {
            console.error('Languages API error:', error);
            return [
                { language: 'en', name: 'English' },
                { language: 'es', name: 'Spanish' },
                { language: 'fr', name: 'French' },
                { language: 'de', name: 'German' },
                { language: 'it', name: 'Italian' },
                { language: 'pt', name: 'Portuguese' },
                { language: 'ru', name: 'Russian' },
                { language: 'ja', name: 'Japanese' },
                { language: 'ko', name: 'Korean' },
                { language: 'zh', name: 'Chinese' },
                { language: 'ar', name: 'Arabic' }
            ];
        }
    }
}

// Voice Recognition Service
class VoiceService {
    constructor() {
        this.recognition = null;
        this.isSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    }

    init() {
        if (!this.isSupported) {
            console.warn('Speech recognition not supported in this browser');
            return false;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.maxAlternatives = 1;

        return true;
    }

    startListening(language = 'en', onResult, onError) {
        if (!this.recognition) {
            if (!this.init()) {
                onError('Speech recognition not supported');
                return;
            }
        }

        this.recognition.lang = language;
        this.recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            onResult(transcript);
        };

        this.recognition.onerror = (event) => {
            onError(event.error);
        };

        this.recognition.onend = () => {
            // Recognition ended
        };

        this.recognition.start();
    }

    stopListening() {
        if (this.recognition) {
            this.recognition.stop();
        }
    }
}

// Text-to-Speech Service
class TTSService {
    constructor() {
        this.synth = window.speechSynthesis;
        this.isSupported = 'speechSynthesis' in window;
    }

    speak(text, language = 'en') {
        if (!this.isSupported) {
            console.warn('Text-to-speech not supported in this browser');
            return;
        }

        // Cancel any ongoing speech
        this.synth.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = language;
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 0.8;

        // Try to find a voice for the language
        const voices = this.synth.getVoices();
        const voice = voices.find(v => v.lang.startsWith(language)) || voices[0];
        if (voice) {
            utterance.voice = voice;
        }

        this.synth.speak(utterance);
    }

    stop() {
        this.synth.cancel();
    }
}

// Main Translation Manager
class TranslationManager {
    constructor(googleApiKey) {
        this.translationService = new TranslationService(googleApiKey);
        this.voiceService = new VoiceService();
        this.ttsService = new TTSService();
        this.isListening = false;
    }

    async init() {
        // Initialize voice service
        this.voiceService.init();
        
        // Load supported languages
        try {
            const languages = await this.translationService.getSupportedLanguages();
            this.populateLanguageSelectors(languages);
        } catch (error) {
            console.error('Failed to load supported languages:', error);
        }
    }

    populateLanguageSelectors(languages) {
        const sourceSelect = document.getElementById('source-lang');
        const targetSelect = document.getElementById('target-lang');
        
        if (sourceSelect && targetSelect) {
            // Clear existing options
            sourceSelect.innerHTML = '';
            targetSelect.innerHTML = '';
            
            // Add language options
            languages.forEach(lang => {
                const option1 = new Option(lang.name, lang.language);
                const option2 = new Option(lang.name, lang.language);
                sourceSelect.add(option1);
                targetSelect.add(option2);
            });
        }
    }

    async translateText(text, sourceLang, targetLang) {
        const output = document.getElementById('translation-output');
        output.innerHTML = '<p style="color: #6c757d;">Translating...</p>';

        try {
            const translatedText = await this.translationService.translateText(text, sourceLang, targetLang);
            output.innerHTML = `<p style="margin: 0;">${translatedText}</p>`;
            
            // Auto-speak the translation
            this.ttsService.speak(translatedText, targetLang);
        } catch (error) {
            output.innerHTML = `<p style="color: #dc3545; margin: 0;">Error: ${error.message}</p>`;
        }
    }

    startVoiceInput() {
        if (this.isListening) {
            this.voiceService.stopListening();
            this.isListening = false;
            document.getElementById('voice-btn').textContent = 'Voice Input';
            document.getElementById('voice-btn').disabled = false;
            return;
        }

        const sourceLang = document.getElementById('source-lang').value;
        const voiceBtn = document.getElementById('voice-btn');
        
        voiceBtn.textContent = 'Listening...';
        voiceBtn.disabled = true;
        this.isListening = true;

        this.voiceService.startListening(
            sourceLang,
            (transcript) => {
                document.getElementById('translation-input').value = transcript;
                voiceBtn.textContent = 'Voice Input';
                voiceBtn.disabled = false;
                this.isListening = false;
                
                // Auto-translate after voice input
                const targetLang = document.getElementById('target-lang').value;
                this.translateText(transcript, sourceLang, targetLang);
            },
            (error) => {
                console.error('Voice recognition error:', error);
                voiceBtn.textContent = 'Voice Input';
                voiceBtn.disabled = false;
                this.isListening = false;
                alert(`Voice input error: ${error}`);
            }
        );
    }

    speakTranslation() {
        const output = document.getElementById('translation-output');
        const text = output.textContent;
        const targetLang = document.getElementById('target-lang').value;
        
        if (text && !text.includes('Translation will appear here') && !text.includes('Translating...')) {
            this.ttsService.speak(text, targetLang);
        }
    }
}

// Export for global use
window.TranslationManager = TranslationManager;

/**
 * TravelBuddy Translator Widget
 * Provides real-time translation with speech recognition and text-to-speech
 */

class TravelBuddyTranslator {
    constructor() {
        this.isInitialized = false;
        this.isListening = false;
        this.isMinimized = false;
        this.isConversationMode = false;
        this.recognition = null;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.supportedLanguages = [];
        
        // API endpoints
        this.endpoints = {
            translate: '/api/translate/',
            speechToText: '/api/speech_to_text/',
            textToSpeech: '/api/text_to_speech/',
            languages: '/api/languages/'
        };
        
        // Initialize when DOM is ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }
    
    async init() {
        if (this.isInitialized) return;
        
        try {
            await this.loadLanguages();
            this.setupEventListeners();
            this.initializeSpeechRecognition();
            this.setDefaultLanguages();
            this.isInitialized = true;
            
            console.log('TravelBuddy Translator initialized');
        } catch (error) {
            console.error('Failed to initialize translator:', error);
            this.showToast('Failed to initialize translator', 'error');
        }
    }
    
    async loadLanguages() {
        try {
            const response = await fetch(this.endpoints.languages);
            if (!response.ok) throw new Error('Failed to load languages');
            
            const data = await response.json();
            this.supportedLanguages = data.languages || this.getFallbackLanguages();
            
            this.populateLanguageSelects();
        } catch (error) {
            console.warn('Using fallback languages:', error);
            this.supportedLanguages = this.getFallbackLanguages();
            this.populateLanguageSelects();
        }
    }
    
    getFallbackLanguages() {
        return [
            { language: 'auto', name: 'Auto-detect' },
            { language: 'en', name: 'English' },
            { language: 'ar', name: 'Arabic' },
            { language: 'es', name: 'Spanish' },
            { language: 'fr', name: 'French' },
            { language: 'de', name: 'German' },
            { language: 'it', name: 'Italian' },
            { language: 'pt', name: 'Portuguese' },
            { language: 'ru', name: 'Russian' },
            { language: 'ja', name: 'Japanese' },
            { language: 'ko', name: 'Korean' },
            { language: 'zh', name: 'Chinese' },
            { language: 'hi', name: 'Hindi' },
            { language: 'tr', name: 'Turkish' },
            { language: 'nl', name: 'Dutch' },
            { language: 'sv', name: 'Swedish' },
            { language: 'da', name: 'Danish' },
            { language: 'no', name: 'Norwegian' },
            { language: 'fi', name: 'Finnish' },
            { language: 'pl', name: 'Polish' },
            { language: 'cs', name: 'Czech' }
        ];
    }
    
    populateLanguageSelects() {
        const srcSelect = document.getElementById('tb-src');
        const dstSelect = document.getElementById('tb-dst');
        
        if (!srcSelect || !dstSelect) return;
        
        // Clear existing options
        srcSelect.innerHTML = '';
        dstSelect.innerHTML = '';
        
        // Populate source select (includes auto-detect)
        this.supportedLanguages.forEach(lang => {
            const option = document.createElement('option');
            option.value = lang.language;
            option.textContent = lang.name;
            srcSelect.appendChild(option);
        });
        
        // Populate destination select (excludes auto-detect)
        this.supportedLanguages.filter(lang => lang.language !== 'auto').forEach(lang => {
            const option = document.createElement('option');
            option.value = lang.language;
            option.textContent = lang.name;
            dstSelect.appendChild(option);
        });
    }
    
    setDefaultLanguages() {
        const browserLang = navigator.language.split('-')[0];
        const srcSelect = document.getElementById('tb-src');
        const dstSelect = document.getElementById('tb-dst');
        
        if (!srcSelect || !dstSelect) return;
        
        // Set default source to auto-detect
        srcSelect.value = 'auto';
        
        // Set default target based on browser language
        if (browserLang === 'ar') {
            dstSelect.value = 'en'; // Arabic browser → English target
        } else if (browserLang === 'en') {
            dstSelect.value = 'ar'; // English browser → Arabic target
        } else {
            // For other languages, default to English
            dstSelect.value = 'en';
        }
    }
    
    setupEventListeners() {
        // Translate button
        const translateBtn = document.getElementById('tb-go');
        if (translateBtn) {
            translateBtn.addEventListener('click', () => this.translateText());
        }
        
        // Microphone button
        const micBtn = document.getElementById('tb-mic');
        if (micBtn) {
            micBtn.addEventListener('click', () => this.toggleSpeechRecognition());
        }
        
        // Text-to-speech button
        const ttsBtn = document.getElementById('tb-tts');
        if (ttsBtn) {
            ttsBtn.addEventListener('click', () => this.speakText());
        }
        
        // Swap languages button
        const swapBtn = document.getElementById('tb-swap');
        if (swapBtn) {
            swapBtn.addEventListener('click', () => this.swapLanguages());
        }
        
        // Clear button
        const clearBtn = document.getElementById('tb-clear');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.clearAll());
        }
        
        // Minimize button
        const minimizeBtn = document.getElementById('tb-minimize');
        if (minimizeBtn) {
            minimizeBtn.addEventListener('click', () => this.toggleMinimize());
        }
        
        // Conversation mode toggle
        const conversationBtn = document.getElementById('tb-conversation');
        if (conversationBtn) {
            conversationBtn.addEventListener('click', () => this.toggleConversationMode());
        }
        
        // Toast close button
        const toastClose = document.getElementById('tb-toast-close');
        if (toastClose) {
            toastClose.addEventListener('click', () => this.hideToast());
        }
        
        // Enter key in textarea
        const textarea = document.getElementById('tb-input');
        if (textarea) {
            textarea.addEventListener('keydown', (e) => {
                if (e.ctrlKey && e.key === 'Enter') {
                    e.preventDefault();
                    this.translateText();
                }
            });
        }
    }
    
    initializeSpeechRecognition() {
        // Try to use Web Speech API
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = this.getCurrentSourceLanguage();
            
            this.recognition.onstart = () => {
                this.isListening = true;
                this.updateMicButton();
                this.showStatus('Listening...', 'info');
            };
            
            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                const textarea = document.getElementById('tb-input');
                if (textarea) {
                    textarea.value = transcript;
                }
                this.showStatus('Speech recognized', 'success');
            };
            
            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.showStatus(`Speech recognition error: ${event.error}`, 'error');
                this.isListening = false;
                this.updateMicButton();
            };
            
            this.recognition.onend = () => {
                this.isListening = false;
                this.updateMicButton();
            };
        } else {
            console.warn('Speech recognition not supported, will use fallback');
        }
    }
    
    getCurrentSourceLanguage() {
        const srcSelect = document.getElementById('tb-src');
        if (!srcSelect) return 'en-US';
        
        const lang = srcSelect.value;
        if (lang === 'auto') return 'en-US';
        if (lang.length === 2) return `${lang}-${lang.toUpperCase()}`;
        return lang;
    }
    
    async toggleSpeechRecognition() {
        if (this.isListening) {
            this.stopListening();
            return;
        }
        
        if (this.recognition) {
            try {
                this.recognition.lang = this.getCurrentSourceLanguage();
                this.recognition.start();
            } catch (error) {
                console.error('Failed to start speech recognition:', error);
                this.showToast('Failed to start speech recognition', 'error');
            }
        } else {
            // Fallback to manual audio recording
            await this.startAudioRecording();
        }
    }
    
    stopListening() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
        }
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
            this.mediaRecorder.stop();
        }
    }
    
    async startAudioRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.audioChunks = [];
            
            this.mediaRecorder.ondataavailable = (event) => {
                this.audioChunks.push(event.data);
            };
            
            this.mediaRecorder.onstop = () => {
                this.processAudioRecording();
                stream.getTracks().forEach(track => track.stop());
            };
            
            this.mediaRecorder.start();
            this.isListening = true;
            this.updateMicButton();
            this.showStatus('Recording audio...', 'info');
            
        } catch (error) {
            console.error('Failed to access microphone:', error);
            this.showToast('Microphone access denied', 'error');
        }
    }
    
    async processAudioRecording() {
        if (this.audioChunks.length === 0) return;
        
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('audio', audioBlob);
        formData.append('lang', this.getCurrentSourceLanguage());
        
        try {
            this.showStatus('Processing speech...', 'info');
            const response = await fetch(this.endpoints.speechToText, {
                method: 'POST',
                body: formData
            });
            
            if (!response.ok) throw new Error('Speech recognition failed');
            
            const result = await response.json();
            const textarea = document.getElementById('tb-input');
            if (textarea && result.text) {
                textarea.value = result.text;
                this.showStatus('Speech recognized', 'success');
            } else {
                this.showStatus('No speech detected', 'warning');
            }
            
        } catch (error) {
            console.error('Speech recognition error:', error);
            this.showToast('Speech recognition failed', 'error');
        } finally {
            this.isListening = false;
            this.updateMicButton();
        }
    }
    
    updateMicButton() {
        const micBtn = document.getElementById('tb-mic');
        if (!micBtn) return;
        
        if (this.isListening) {
            micBtn.classList.add('listening');
            micBtn.title = 'Stop listening';
        } else {
            micBtn.classList.remove('listening');
            micBtn.title = 'Voice input';
        }
    }
    
    async translateText() {
        const textarea = document.getElementById('tb-input');
        const outputDiv = document.getElementById('tb-output');
        const ttsBtn = document.getElementById('tb-tts');
        const translateBtn = document.getElementById('tb-go');
        
        if (!textarea || !outputDiv) return;
        
        const text = textarea.value.trim();
        if (!text) {
            this.showToast('Please enter text to translate', 'warning');
            return;
        }
        
        const srcLang = document.getElementById('tb-src')?.value || 'auto';
        const dstLang = document.getElementById('tb-dst')?.value || 'en';
        
        try {
            // Show loading state
            if (translateBtn) {
                translateBtn.disabled = true;
                translateBtn.querySelector('.translate-text').textContent = 'Translating...';
            }
            
            this.showStatus('Translating...', 'info');
            
            const response = await fetch(this.endpoints.translate, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: text,
                    source: srcLang === 'auto' ? undefined : srcLang,
                    target: dstLang
                })
            });
            
            if (!response.ok) throw new Error('Translation failed');
            
            const result = await response.json();
            
            if (result.translatedText) {
                outputDiv.textContent = result.translatedText;
                outputDiv.classList.remove('empty');
                
                // Enable TTS button
                if (ttsBtn) ttsBtn.disabled = false;
                
                this.showStatus('Translation complete', 'success');
                
                // In conversation mode, auto-swap after translation
                if (this.isConversationMode) {
                    setTimeout(() => this.swapLanguages(), 1000);
                }
            } else {
                throw new Error('Invalid response from translation service');
            }
            
        } catch (error) {
            console.error('Translation error:', error);
            this.showToast('Translation failed. Please try again.', 'error');
            outputDiv.textContent = 'Translation failed';
        } finally {
            // Reset button state
            if (translateBtn) {
                translateBtn.disabled = false;
                translateBtn.querySelector('.translate-text').textContent = 'Translate';
            }
        }
    }
    
    async speakText() {
        const outputDiv = document.getElementById('tb-output');
        if (!outputDiv || !outputDiv.textContent.trim()) {
            this.showToast('No text to speak', 'warning');
            return;
        }
        
        const text = outputDiv.textContent.trim();
        const targetLang = document.getElementById('tb-dst')?.value || 'en';
        
        try {
            // Try Web Speech API first
            if ('speechSynthesis' in window) {
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = targetLang.includes('-') ? targetLang : `${targetLang}-${targetLang.toUpperCase()}`;
                utterance.rate = 0.9;
                utterance.pitch = 1;
                utterance.volume = 0.8;
                
                // Try to find a suitable voice
                const voices = speechSynthesis.getVoices();
                const suitableVoice = voices.find(voice => 
                    voice.lang.startsWith(targetLang) && voice.localService
                );
                if (suitableVoice) {
                    utterance.voice = suitableVoice;
                }
                
                utterance.onstart = () => {
                    this.showStatus('Speaking...', 'info');
                };
                
                utterance.onend = () => {
                    this.showStatus('Speech complete', 'success');
                };
                
                utterance.onerror = (event) => {
                    console.error('Speech synthesis error:', event.error);
                    this.fallbackToCloudTTS(text, targetLang);
                };
                
                speechSynthesis.speak(utterance);
                return;
            }
        } catch (error) {
            console.warn('Web Speech API failed, using fallback:', error);
        }
        
        // Fallback to cloud TTS
        await this.fallbackToCloudTTS(text, targetLang);
    }
    
    async fallbackToCloudTTS(text, lang) {
        try {
            this.showStatus('Generating speech...', 'info');
            
            const response = await fetch(this.endpoints.textToSpeech, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: text,
                    lang: lang
                })
            });
            
            if (!response.ok) throw new Error('Text-to-speech failed');
            
            const result = await response.json();
            
            if (result.audioContent) {
                // Decode base64 audio and play
                const audioData = atob(result.audioContent);
                const audioArray = new Uint8Array(audioData.length);
                for (let i = 0; i < audioData.length; i++) {
                    audioArray[i] = audioData.charCodeAt(i);
                }
                
                const audioBlob = new Blob([audioArray], { type: 'audio/mp3' });
                const audioUrl = URL.createObjectURL(audioBlob);
                const audio = new Audio(audioUrl);
                
                audio.onplay = () => {
                    this.showStatus('Playing audio...', 'info');
                };
                
                audio.onended = () => {
                    this.showStatus('Speech complete', 'success');
                    URL.revokeObjectURL(audioUrl);
                };
                
                audio.onerror = () => {
                    this.showToast('Failed to play audio', 'error');
                    URL.revokeObjectURL(audioUrl);
                };
                
                await audio.play();
            } else {
                throw new Error('No audio content received');
            }
            
        } catch (error) {
            console.error('Cloud TTS error:', error);
            this.showToast('Text-to-speech failed', 'error');
        }
    }
    
    swapLanguages() {
        const srcSelect = document.getElementById('tb-src');
        const dstSelect = document.getElementById('tb-dst');
        const textarea = document.getElementById('tb-input');
        const outputDiv = document.getElementById('tb-output');
        
        if (!srcSelect || !dstSelect || !textarea || !outputDiv) return;
        
        // Swap language values
        const srcValue = srcSelect.value;
        const dstValue = dstSelect.value;
        
        // Don't swap if source is auto-detect
        if (srcValue !== 'auto') {
            srcSelect.value = dstValue;
            dstSelect.value = srcValue;
        }
        
        // Swap text content
        const inputText = textarea.value;
        const outputText = outputDiv.textContent;
        
        if (outputText && outputText !== 'Translation will appear here...') {
            textarea.value = outputText;
            outputDiv.textContent = 'Translation will appear here...';
            outputDiv.classList.add('empty');
        }
        
        // Update speech recognition language
        if (this.recognition) {
            this.recognition.lang = this.getCurrentSourceLanguage();
        }
        
        this.showStatus('Languages swapped', 'success');
    }
    
    clearAll() {
        const textarea = document.getElementById('tb-input');
        const outputDiv = document.getElementById('tb-output');
        const ttsBtn = document.getElementById('tb-tts');
        
        if (textarea) textarea.value = '';
        if (outputDiv) {
            outputDiv.textContent = 'Translation will appear here...';
            outputDiv.classList.add('empty');
        }
        if (ttsBtn) ttsBtn.disabled = true;
        
        this.hideStatus();
        this.showToast('Cleared', 'success');
    }
    
    toggleMinimize() {
        const widget = document.getElementById('travelbuddy-translator');
        if (!widget) return;
        
        this.isMinimized = !this.isMinimized;
        widget.classList.toggle('minimized', this.isMinimized);
    }
    
    toggleConversationMode() {
        const btn = document.getElementById('tb-conversation');
        if (!btn) return;
        
        this.isConversationMode = !this.isConversationMode;
        btn.classList.toggle('active', this.isConversationMode);
        
        const message = this.isConversationMode ? 
            'Conversation mode enabled' : 
            'Conversation mode disabled';
        this.showToast(message, 'success');
    }
    
    showStatus(message, type = 'info') {
        const statusDiv = document.getElementById('tb-status');
        if (!statusDiv) return;
        
        statusDiv.textContent = message;
        statusDiv.className = `translator-status ${type} show`;
        
        // Auto-hide after 3 seconds
        setTimeout(() => this.hideStatus(), 3000);
    }
    
    hideStatus() {
        const statusDiv = document.getElementById('tb-status');
        if (statusDiv) {
            statusDiv.classList.remove('show');
        }
    }
    
    showToast(message, type = 'info') {
        const toast = document.getElementById('tb-toast');
        const messageSpan = document.getElementById('tb-toast-message');
        
        if (!toast || !messageSpan) return;
        
        messageSpan.textContent = message;
        toast.className = `translator-toast ${type}`;
        toast.classList.remove('hidden');
        
        // Auto-hide after 4 seconds
        setTimeout(() => this.hideToast(), 4000);
    }
    
    hideToast() {
        const toast = document.getElementById('tb-toast');
        if (toast) {
            toast.classList.add('hidden');
        }
    }
}

// Initialize the translator when the script loads
window.travelBuddyTranslator = new TravelBuddyTranslator();

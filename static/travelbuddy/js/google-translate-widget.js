/**
 * Google Translate-like Widget for TravelBuddy
 * Uses Google Cloud Translation API with the existing API key
 */

class GoogleTranslateWidget {
    constructor(apiKey) {
        this.apiKey = apiKey;
        this.isOpen = false;
        this.currentLanguage = 'en';
        this.targetLanguage = 'es';
        this.supportedLanguages = [
            { code: 'en', name: 'English', flag: '🇺🇸' },
            { code: 'es', name: 'Spanish', flag: '🇪🇸' },
            { code: 'fr', name: 'French', flag: '🇫🇷' },
            { code: 'de', name: 'German', flag: '🇩🇪' },
            { code: 'it', name: 'Italian', flag: '🇮🇹' },
            { code: 'pt', name: 'Portuguese', flag: '🇵🇹' },
            { code: 'ru', name: 'Russian', flag: '🇷🇺' },
            { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
            { code: 'ko', name: 'Korean', flag: '🇰🇷' },
            { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
            { code: 'ar', name: 'Arabic', flag: '🇸🇦' },
            { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
            { code: 'nl', name: 'Dutch', flag: '🇳🇱' },
            { code: 'sv', name: 'Swedish', flag: '🇸🇪' },
            { code: 'no', name: 'Norwegian', flag: '🇳🇴' },
            { code: 'da', name: 'Danish', flag: '🇩🇰' },
            { code: 'fi', name: 'Finnish', flag: '🇫🇮' },
            { code: 'pl', name: 'Polish', flag: '🇵🇱' },
            { code: 'tr', name: 'Turkish', flag: '🇹🇷' },
            { code: 'th', name: 'Thai', flag: '🇹🇭' }
        ];
        
        this.init();
    }

    init() {
        this.createWidget();
        this.setupEventListeners();
        this.detectLanguage();
    }

    createWidget() {
        // Create the floating widget
        const widget = document.createElement('div');
        widget.id = 'google-translate-widget';
        widget.innerHTML = `
            <div class="translate-widget-container">
                <!-- Toggle Button -->
                <button id="translate-toggle" class="translate-toggle-btn" title="Translate this page">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="2" y1="12" x2="22" y1="12"></line>
                        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                    </svg>
                </button>

                <!-- Translation Panel -->
                <div id="translate-panel" class="translate-panel hidden">
                    <div class="translate-header">
                        <h3>Translate</h3>
                        <button id="translate-close" class="translate-close-btn">×</button>
                    </div>
                    
                    <div class="translate-content">
                        <!-- Language Selection -->
                        <div class="language-selection">
                            <div class="lang-group">
                                <label>From:</label>
                                <select id="source-lang" class="lang-select">
                                    <option value="auto">Detect language</option>
                                    ${this.supportedLanguages.map(lang => 
                                        `<option value="${lang.code}">${lang.flag} ${lang.name}</option>`
                                    ).join('')}
                                </select>
                            </div>
                            
                            <div class="lang-group">
                                <label>To:</label>
                                <select id="target-lang" class="lang-select">
                                    ${this.supportedLanguages.map(lang => 
                                        `<option value="${lang.code}" ${lang.code === 'es' ? 'selected' : ''}>${lang.flag} ${lang.name}</option>`
                                    ).join('')}
                                </select>
                            </div>
                        </div>

                        <!-- Text Input -->
                        <div class="text-input-section">
                            <textarea id="translate-input" placeholder="Enter text to translate..." rows="4"></textarea>
                            <div class="input-actions">
                                <button id="clear-text" class="action-btn secondary">Clear</button>
                                <button id="voice-input" class="action-btn secondary">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                                        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                                        <line x1="12" y1="19" x2="12" y2="23"></line>
                                        <line x1="8" y1="23" x2="16" y2="23"></line>
                                    </svg>
                                    Voice
                                </button>
                            </div>
                        </div>

                        <!-- Translation Output -->
                        <div class="translation-output">
                            <div id="translate-result" class="translate-result">
                                <p class="placeholder">Translation will appear here</p>
                            </div>
                            <div class="output-actions">
                                <button id="copy-translation" class="action-btn secondary">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                    </svg>
                                    Copy
                                </button>
                                <button id="speak-translation" class="action-btn secondary">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                                    </svg>
                                    Speak
                                </button>
                            </div>
                        </div>

                        <!-- Page Translation -->
                        <div class="page-translation">
                            <button id="translate-page" class="action-btn primary">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                    <polyline points="7,10 12,15 17,10"></polyline>
                                    <line x1="12" y1="15" x2="12" y2="3"></line>
                                </svg>
                                Translate Page
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Add styles
        const styles = document.createElement('style');
        styles.textContent = `
        #google-translate-widget {
            position: fixed;
            bottom: 80px;
            right: 20px;
            z-index: 9999;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

            .translate-widget-container {
                position: relative;
            }

            .translate-toggle-btn {
                width: 56px;
                height: 56px;
                border-radius: 50%;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border: none;
                color: white;
                cursor: pointer;
                box-shadow: 0 4px 20px rgba(102, 126, 234, 0.4);
                transition: all 0.3s ease;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            .translate-toggle-btn:hover {
                transform: scale(1.1);
                box-shadow: 0 6px 25px rgba(102, 126, 234, 0.6);
            }

            .translate-panel {
                position: absolute;
                bottom: 70px;
                right: 0;
                width: 380px;
                background: white;
                border-radius: 12px;
                box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
                border: 1px solid #e5e7eb;
                overflow: hidden;
                transform: translateY(10px);
                opacity: 0;
                transition: all 0.3s ease;
            }

            .translate-panel.show {
                transform: translateY(0);
                opacity: 1;
            }

            .translate-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 16px 20px;
                background: #f8fafc;
                border-bottom: 1px solid #e5e7eb;
            }

            .translate-header h3 {
                margin: 0;
                font-size: 18px;
                font-weight: 600;
                color: #1f2937;
            }

            .translate-close-btn {
                background: none;
                border: none;
                font-size: 24px;
                color: #6b7280;
                cursor: pointer;
                padding: 0;
                width: 24px;
                height: 24px;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            .translate-close-btn:hover {
                color: #374151;
            }

            .translate-content {
                padding: 20px;
            }

            .language-selection {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 12px;
                margin-bottom: 20px;
            }

            .lang-group label {
                display: block;
                font-size: 12px;
                font-weight: 500;
                color: #6b7280;
                margin-bottom: 6px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            .lang-select {
                width: 100%;
                padding: 8px 12px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                font-size: 14px;
                background: white;
                cursor: pointer;
                transition: border-color 0.2s ease;
            }

            .lang-select:focus {
                outline: none;
                border-color: #667eea;
                box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
            }

            .text-input-section {
                margin-bottom: 20px;
            }

            #translate-input {
                width: 100%;
                padding: 12px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                font-size: 14px;
                resize: vertical;
                min-height: 80px;
                font-family: inherit;
                transition: border-color 0.2s ease;
            }

            #translate-input:focus {
                outline: none;
                border-color: #667eea;
                box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
            }

            .input-actions {
                display: flex;
                gap: 8px;
                margin-top: 8px;
            }

            .translation-output {
                margin-bottom: 20px;
            }

            .translate-result {
                background: #f8fafc;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                padding: 12px;
                min-height: 80px;
                font-size: 14px;
                line-height: 1.5;
            }

            .translate-result .placeholder {
                color: #9ca3af;
                font-style: italic;
                margin: 0;
            }

            .output-actions {
                display: flex;
                gap: 8px;
                margin-top: 8px;
            }

            .action-btn {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 8px 12px;
                border: 1px solid #d1d5db;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s ease;
                background: white;
                color: #374151;
            }

            .action-btn:hover {
                background: #f9fafb;
                border-color: #9ca3af;
            }

            .action-btn.primary {
                background: #667eea;
                color: white;
                border-color: #667eea;
            }

            .action-btn.primary:hover {
                background: #5a67d8;
                border-color: #5a67d8;
            }

            .action-btn.secondary {
                background: #f3f4f6;
                color: #6b7280;
                border-color: #e5e7eb;
            }

            .action-btn.secondary:hover {
                background: #e5e7eb;
                color: #374151;
            }

            .page-translation {
                text-align: center;
                padding-top: 16px;
                border-top: 1px solid #e5e7eb;
            }

            .hidden {
                display: none !important;
            }

            /* Mobile responsiveness */
            @media (max-width: 480px) {
                .translate-panel {
                    width: 320px;
                    right: -20px;
                }
                
                #google-translate-widget {
                    bottom: 10px;
                    right: 10px;
                }
            }
        `;

        document.head.appendChild(styles);
        document.body.appendChild(widget);
        console.log('Google Translate Widget added to DOM:', widget);
        
        // Ensure widget stays visible
        widget.style.display = 'block';
        widget.style.visibility = 'visible';
        widget.style.opacity = '1';
    }

    setupEventListeners() {
        const toggleBtn = document.getElementById('translate-toggle');
        const closeBtn = document.getElementById('translate-close');
        const panel = document.getElementById('translate-panel');
        const input = document.getElementById('translate-input');
        const clearBtn = document.getElementById('clear-text');
        const voiceBtn = document.getElementById('voice-input');
        const copyBtn = document.getElementById('copy-translation');
        const speakBtn = document.getElementById('speak-translation');
        const pageTranslateBtn = document.getElementById('translate-page');

        // Toggle panel
        toggleBtn.addEventListener('click', () => {
            this.togglePanel();
        });

        closeBtn.addEventListener('click', () => {
            this.closePanel();
        });

        // Auto-translate on input change
        input.addEventListener('input', () => {
            if (input.value.trim()) {
                this.debounceTranslate();
            } else {
                this.clearResult();
            }
        });

        // Clear text
        clearBtn.addEventListener('click', () => {
            input.value = '';
            this.clearResult();
        });

        // Voice input
        voiceBtn.addEventListener('click', () => {
            this.startVoiceInput();
        });

        // Copy translation
        copyBtn.addEventListener('click', () => {
            this.copyTranslation();
        });

        // Speak translation
        speakBtn.addEventListener('click', () => {
            this.speakTranslation();
        });

        // Translate page
        pageTranslateBtn.addEventListener('click', () => {
            this.translatePage();
        });

        // Close panel when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#google-translate-widget') && this.isOpen) {
                this.closePanel();
            }
        });
    }

    togglePanel() {
        const panel = document.getElementById('translate-panel');
        this.isOpen = !this.isOpen;
        
        if (this.isOpen) {
            panel.classList.add('show');
            document.getElementById('translate-input').focus();
        } else {
            panel.classList.remove('show');
        }
    }

    closePanel() {
        const panel = document.getElementById('translate-panel');
        this.isOpen = false;
        panel.classList.remove('show');
    }

    async translateText(text, sourceLang = 'auto', targetLang = null) {
        if (!text.trim()) return;

        const resultDiv = document.getElementById('translate-result');
        resultDiv.innerHTML = '<p style="color: #667eea; margin: 0;">Translating...</p>';

        try {
            const response = await fetch('/api/translate/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: text,
                    target: targetLang || this.targetLanguage,
                    source: sourceLang === 'auto' ? null : sourceLang
                })
            });

            if (!response.ok) {
                throw new Error(`Translation failed: ${response.status}`);
            }

            const data = await response.json();
            resultDiv.innerHTML = `<p style="margin: 0;">${data.translatedText}</p>`;
            
        } catch (error) {
            console.error('Translation error:', error);
            resultDiv.innerHTML = `<p style="color: #ef4444; margin: 0;">Translation failed. Please try again.</p>`;
        }
    }

    debounceTranslate() {
        clearTimeout(this.translateTimeout);
        this.translateTimeout = setTimeout(() => {
            const input = document.getElementById('translate-input');
            const sourceLang = document.getElementById('source-lang').value;
            const targetLang = document.getElementById('target-lang').value;
            this.translateText(input.value, sourceLang, targetLang);
        }, 500);
    }

    clearResult() {
        const resultDiv = document.getElementById('translate-result');
        resultDiv.innerHTML = '<p class="placeholder">Translation will appear here</p>';
    }

    async startVoiceInput() {
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            alert('Speech recognition is not supported in this browser');
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        const voiceBtn = document.getElementById('voice-input');
        const input = document.getElementById('translate-input');

        voiceBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="6" y="4" width="4" height="16"></rect>
                <path d="M4 7v6a6 6 0 0 0 12 0V7"></path>
            </svg>
            Listening...
        `;
        voiceBtn.disabled = true;

        recognition.lang = document.getElementById('source-lang').value === 'auto' ? 'en' : document.getElementById('source-lang').value;
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            input.value = transcript;
            this.debounceTranslate();
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            alert(`Voice input error: ${event.error}`);
        };

        recognition.onend = () => {
            voiceBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                </svg>
                Voice
            `;
            voiceBtn.disabled = false;
        };

        recognition.start();
    }

    copyTranslation() {
        const resultDiv = document.getElementById('translate-result');
        const text = resultDiv.textContent;
        
        if (text && !text.includes('Translation will appear here') && !text.includes('Translating...')) {
            navigator.clipboard.writeText(text).then(() => {
                const copyBtn = document.getElementById('copy-translation');
                const originalText = copyBtn.innerHTML;
                copyBtn.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="20,6 9,17 4,12"></polyline>
                    </svg>
                    Copied!
                `;
                setTimeout(() => {
                    copyBtn.innerHTML = originalText;
                }, 2000);
            });
        }
    }

    speakTranslation() {
        const resultDiv = document.getElementById('translate-result');
        const text = resultDiv.textContent;
        const targetLang = document.getElementById('target-lang').value;
        
        if (text && !text.includes('Translation will appear here') && !text.includes('Translating...')) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = targetLang;
            utterance.rate = 0.9;
            utterance.pitch = 1;
            utterance.volume = 0.8;
            speechSynthesis.speak(utterance);
        }
    }

    translatePage() {
        const targetLang = document.getElementById('target-lang').value;
        const targetLangName = this.supportedLanguages.find(lang => lang.code === targetLang)?.name || 'Unknown';
        
        // Get all text content from the page
        const textElements = document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, span, div, a, li, td, th');
        const textsToTranslate = [];
        
        textElements.forEach(element => {
            const text = element.textContent.trim();
            if (text && text.length > 0 && !text.match(/^[0-9\s\-\.\,\:\;\!]+$/)) {
                textsToTranslate.push({
                    element: element,
                    originalText: text
                });
            }
        });

        if (textsToTranslate.length === 0) {
            alert('No text found to translate on this page.');
            return;
        }

        const confirmTranslate = confirm(`Translate this page to ${targetLangName}? This will translate ${textsToTranslate.length} text elements.`);
        
        if (confirmTranslate) {
            this.translatePageElements(textsToTranslate, targetLang);
        }
    }

    async translatePageElements(textsToTranslate, targetLang) {
        const pageTranslateBtn = document.getElementById('translate-page');
        const originalText = pageTranslateBtn.innerHTML;
        
        pageTranslateBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                <line x1="9" y1="9" x2="9.01" y2="9"></line>
                <line x1="15" y1="9" x2="15.01" y2="9"></line>
            </svg>
            Translating Page...
        `;
        pageTranslateBtn.disabled = true;

        let translatedCount = 0;
        const totalCount = textsToTranslate.length;

        for (const item of textsToTranslate) {
            try {
                const response = await fetch('/api/translate/', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        text: item.originalText,
                        target: targetLang
                    })
                });

                if (response.ok) {
                    const data = await response.json();
                    item.element.textContent = data.translatedText;
                    translatedCount++;
                }
            } catch (error) {
                console.error('Error translating element:', error);
            }

            // Update progress
            pageTranslateBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                    <line x1="9" y1="9" x2="9.01" y2="9"></line>
                    <line x1="15" y1="9" x2="15.01" y2="9"></line>
                </svg>
                ${translatedCount}/${totalCount}
            `;
        }

        // Reset button
        pageTranslateBtn.innerHTML = originalText;
        pageTranslateBtn.disabled = false;

        alert(`Page translation complete! Translated ${translatedCount} out of ${totalCount} text elements.`);
    }

    detectLanguage() {
        // Simple language detection based on common patterns
        const pageText = document.body.textContent.toLowerCase();
        
        if (pageText.includes('hola') || pageText.includes('gracias') || pageText.includes('por favor')) {
            this.currentLanguage = 'es';
        } else if (pageText.includes('bonjour') || pageText.includes('merci') || pageText.includes('s\'il vous plaît')) {
            this.currentLanguage = 'fr';
        } else if (pageText.includes('guten tag') || pageText.includes('danke') || pageText.includes('bitte')) {
            this.currentLanguage = 'de';
        } else if (pageText.includes('ciao') || pageText.includes('grazie') || pageText.includes('per favore')) {
            this.currentLanguage = 'it';
        } else {
            this.currentLanguage = 'en';
        }

        // Update the source language selector
        const sourceSelect = document.getElementById('source-lang');
        if (sourceSelect) {
            sourceSelect.value = this.currentLanguage;
        }
    }

    getCSRFToken() {
        return document.querySelector('[name=csrfmiddlewaretoken]')?.value || 
               document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    }
}

// Initialize the widget when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Get the API key from Django settings (passed via template)
    const apiKey = window.GOOGLE_MAPS_API_KEY || 'AIzaSyC_HmzcuWbU7rqIzlgoksRo-7iK60y1xaQ';
    console.log('Initializing Google Translate Widget with API key:', apiKey);
    try {
        window.translateWidget = new GoogleTranslateWidget(apiKey);
        console.log('Google Translate Widget initialized successfully:', window.translateWidget);
    } catch (error) {
        console.error('Error initializing Google Translate Widget:', error);
    }
});

// Export for global use
window.GoogleTranslateWidget = GoogleTranslateWidget;

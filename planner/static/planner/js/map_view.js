// Map View JavaScript - Google Maps + Street View + Translation
class MapView {
    constructor() {
        this.map = null;
        this.streetView = null;
        this.markers = [];
        this.directionsService = null;
        this.directionsRenderer = null;
        this.stops = [];
        this.selectedIndex = -1;
        this.routeLegs = [];
    }
    
    async init() {
        console.log('MapView init started');
        try {
            // Load plan data
            console.log('Loading plan data...');
            await this.loadPlanData();
            
            // Initialize Google Maps
            console.log('Initializing Google Maps...');
            this.initMap();
            
            // Initialize Street View
            console.log('Initializing Street View...');
            this.initStreetView();
            
            // Translation handled by new widget, skipping old translation
            console.log('Translation handled by new widget, skipping old translation initialization');
            
            console.log('MapView initialization completed successfully');
            
        } catch (error) {
            console.error('Failed to initialize map view:', error);
            this.showError('Failed to load map. Please try again.');
        }
    }
    
    async loadPlanData() {
        try {
            console.log('Fetching plan data from:', window.mapConfig.planJsonUrl);
            const response = await fetch(window.mapConfig.planJsonUrl);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const planData = await response.json();
            console.log('Plan data loaded:', planData);
            
            // Flatten stops from all days
            this.stops = [];
            if (planData.days) {
                planData.days.forEach(day => {
                    if (day.items) {
                        day.items.forEach(item => {
                            if (item.lat && item.lng) {
                                this.stops.push({
                                    name: item.place_name || item.name || 'Unknown Place',
                                    lat: parseFloat(item.lat),
                                    lng: parseFloat(item.lng),
                                    description: item.description || '',
                                    time: item.time || '',
                                    category: item.category || '',
                                    mode: item.mode || 'walking',
                                    address: item.address || '',
                                    neighborhood: item.neighborhood_or_city || ''
                                });
                            } else if (item.place_name && !item.place_name.includes('Activity') && !item.place_name.includes('Sight') && !item.place_name.includes('Restaurant')) {
                                // For real place names without coordinates, add them for geocoding
                                this.stops.push({
                                    name: item.place_name,
                                    lat: null,
                                    lng: null,
                                    description: item.description || '',
                                    time: item.time || '',
                                    category: item.category || '',
                                    mode: item.mode || 'walking',
                                    address: item.address || '',
                                    neighborhood: item.neighborhood_or_city || '',
                                    needsGeocoding: true
                                });
                            }
                        });
                    }
                });
            }
            
            console.log('Processed stops:', this.stops);
            if (this.stops.length === 0) {
                throw new Error('No locations found in this plan');
            }
            
            // Geocode any stops that need coordinates
            console.log('Geocoding stops...');
            await this.geocodeStops();
            
        } catch (error) {
            console.error('Failed to load plan data:', error);
            throw error;
        }
    }
    
    async geocodeStops() {
        const geocoder = new google.maps.Geocoder();
        const geocodePromises = [];
        
        this.stops.forEach((stop, index) => {
            if (stop.needsGeocoding) {
                const geocodePromise = new Promise((resolve) => {
                    geocoder.geocode({ address: stop.name }, (results, status) => {
                        if (status === 'OK' && results[0]) {
                            const location = results[0].geometry.location;
                            this.stops[index].lat = location.lat();
                            this.stops[index].lng = location.lng();
                            this.stops[index].needsGeocoding = false;
                        }
                        resolve();
                    });
                });
                geocodePromises.push(geocodePromise);
            }
        });
        
        await Promise.all(geocodePromises);
    }
    
    initMap() {
        console.log('initMap called');
        console.log('Map container element:', document.getElementById('map'));
        
        // Filter stops that have coordinates
        const validStops = this.stops.filter(stop => stop.lat && stop.lng);
        console.log('Valid stops with coordinates:', validStops);
        
        if (validStops.length === 0) {
            console.log('No valid coordinates found, showing default location');
            // If no valid coordinates, show a default location
            this.map = new google.maps.Map(document.getElementById('map'), {
                zoom: 6,
                center: { lat: 40.4168, lng: -3.7038 }, // Madrid, Spain
                mapTypeId: 'roadmap'
            });
            this.showError('No valid coordinates found. Please check your itinerary data.');
            return;
        }
        
        // Calculate bounds to fit all markers
        const bounds = new google.maps.LatLngBounds();
        validStops.forEach(stop => {
            bounds.extend({ lat: stop.lat, lng: stop.lng });
        });
        
        // Initialize map with error handling
        try {
            this.map = new google.maps.Map(document.getElementById('map'), {
                zoom: 12,
                center: bounds.getCenter(),
                mapTypeId: 'roadmap',
                styles: [
                {
                    featureType: 'poi',
                    elementType: 'labels',
                    stylers: [{ visibility: 'on' }]
                }
            ]
        });
        
        console.log('Map initialized successfully');
        
        // Initialize directions service
        this.directionsService = new google.maps.DirectionsService();
        this.directionsRenderer = new google.maps.DirectionsRenderer({
            suppressMarkers: true,
            polylineOptions: {
                strokeColor: '#2196F3',
                strokeWeight: 4,
                strokeOpacity: 0.8
            }
        });
        this.directionsRenderer.setMap(this.map);
        
        // Create markers
        this.createMarkers();
        
        // Create route if we have multiple stops
        if (this.stops.length > 1) {
            this.createRoute();
        }
        
        // Fit map to show all markers
        this.map.fitBounds(bounds);
        
        } catch (error) {
            console.error('Error initializing map:', error);
            document.getElementById('map').innerHTML = '<div style="padding: 20px; color: red;">ERROR: ' + error.message + '</div>';
        }
    }
    
    createMarkers() {
        const validStops = this.stops.filter(stop => stop.lat && stop.lng);
        validStops.forEach((stop, index) => {
            const marker = new google.maps.Marker({
                position: { lat: stop.lat, lng: stop.lng },
                map: this.map,
                title: stop.name,
                label: (index + 1).toString(),
                icon: {
                    url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
                    scaledSize: new google.maps.Size(32, 32)
                }
            });
            
            // Add click listener
            marker.addListener('click', () => {
                this.selectStop(index);
            });
            
            this.markers.push(marker);
        });
    }
    
    async createRoute() {
        const validStops = this.stops.filter(stop => stop.lat && stop.lng);
        if (validStops.length < 2) return;
        
        try {
            const waypoints = validStops.slice(1, -1).map(stop => ({
                location: { lat: stop.lat, lng: stop.lng },
                stopover: true
            }));
            
            const request = {
                origin: { lat: validStops[0].lat, lng: validStops[0].lng },
                destination: { lat: validStops[validStops.length - 1].lat, lng: validStops[validStops.length - 1].lng },
                waypoints: waypoints,
                travelMode: google.maps.TravelMode.WALKING,
                optimizeWaypoints: true
            };
            
            const result = await new Promise((resolve, reject) => {
                this.directionsService.route(request, (result, status) => {
                    if (status === 'OK') {
                        resolve(result);
                    } else {
                        reject(new Error(`Directions request failed: ${status}`));
                    }
                });
            });
            
            this.directionsRenderer.setDirections(result);
            
            // Calculate route legs
            this.calculateRouteLegs(result);
            
        } catch (error) {
            console.error('Failed to create route:', error);
            // Fallback to straight line polyline
            this.createStraightLineRoute();
        }
    }
    
    createStraightLineRoute() {
        const path = this.stops.map(stop => ({ lat: stop.lat, lng: stop.lng }));
        
        const polyline = new google.maps.Polyline({
            path: path,
            geodesic: true,
            strokeColor: '#2196F3',
            strokeOpacity: 0.8,
            strokeWeight: 4
        });
        
        polyline.setMap(this.map);
        
        // Calculate straight-line distances
        this.calculateStraightLineLegs();
    }
    
    calculateRouteLegs(result) {
        this.routeLegs = [];
        
        if (result.routes && result.routes[0] && result.routes[0].legs) {
            result.routes[0].legs.forEach((leg, index) => {
                const fromStop = this.stops[index];
                const toStop = this.stops[index + 1];
                
                this.routeLegs.push({
                    from: fromStop.name,
                    to: toStop.name,
                    distance: leg.distance.text,
                    duration: leg.duration.text,
                    mode: fromStop.mode || 'walking'
                });
            });
        }
        
        this.updateRouteInfo();
    }
    
    calculateStraightLineLegs() {
        this.routeLegs = [];
        
        for (let i = 0; i < this.stops.length - 1; i++) {
            const fromStop = this.stops[i];
            const toStop = this.stops[i + 1];
            
            const distance = google.maps.geometry.spherical.computeDistanceBetween(
                { lat: fromStop.lat, lng: fromStop.lng },
                { lat: toStop.lat, lng: toStop.lng }
            );
            
            this.routeLegs.push({
                from: fromStop.name,
                to: toStop.name,
                distance: `${(distance / 1000).toFixed(1)} km`,
                duration: 'N/A',
                mode: fromStop.mode || 'walking'
            });
        }
        
        this.updateRouteInfo();
    }
    
    updateRouteInfo() {
        const routeInfo = document.getElementById('route-info');
        const routeLegs = document.getElementById('route-legs');
        
        if (this.routeLegs.length === 0) {
            routeInfo.classList.add('hidden');
            return;
        }
        
        routeLegs.innerHTML = this.routeLegs.map(leg => `
            <div class="route-leg">
                <span>${leg.from} → ${leg.to}</span>
                <div>
                    <span class="leg-distance">${leg.distance}</span>
                    <span class="leg-mode">${leg.mode}</span>
                </div>
            </div>
        `).join('');
        
        routeInfo.classList.remove('hidden');
    }
    
    initStreetView() {
        this.streetView = new google.maps.StreetViewPanorama(document.getElementById('streetview'), {
            pov: { heading: 0, pitch: 0 },
            zoom: 1,
            visible: false
        });
    }
    
    async selectStop(index) {
        if (index < 0 || index >= this.stops.length) return;
        
        this.selectedIndex = index;
        const stop = this.stops[index];
        
        // Update place info
        document.getElementById('place-title').textContent = stop.name;
        document.getElementById('place-description').textContent = stop.description || 'No description available';
        
        // Update Street View
        await this.updateStreetView(stop);
        
        // Update marker styles
        this.markers.forEach((marker, i) => {
            if (i === index) {
                marker.setIcon({
                    url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
                    scaledSize: new google.maps.Size(32, 32)
                });
            } else {
                marker.setIcon({
                    url: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png',
                    scaledSize: new google.maps.Size(32, 32)
                });
            }
        });
    }
    
    async updateStreetView(stop) {
        try {
            const streetViewService = new google.maps.StreetViewService();
            
            const result = await new Promise((resolve, reject) => {
                streetViewService.getPanorama({
                    location: { lat: stop.lat, lng: stop.lng },
                    radius: 50
                }, (data, status) => {
                    if (status === 'OK') {
                        resolve(data);
                    } else {
                        reject(new Error(`Street View not available: ${status}`));
                    }
                });
            });
            
            this.streetView.setPano(result.location.pano);
            this.streetView.setVisible(true);
            
        } catch (error) {
            console.error('Street View error:', error);
            // Show message that Street View is not available
            document.getElementById('streetview').innerHTML = `
                <div class="loading">
                    Street View not available for this location
                </div>
            `;
        }
    }
    
    initTranslation() {
        console.log('Translation handled by new widget, skipping old translation initialization');
        return;
    }
    
    async translateText() {
        const input = document.getElementById('translate-input');
        const output = document.getElementById('translate-output');
        const targetLangElement = document.getElementById('target-lang');
        
        // Check if elements exist (old translation UI was removed)
        if (!input || !output || !targetLangElement) {
            console.log('Old translation elements not found, using new translator widget');
            return;
        }
        
        const text = input.value.trim();
        if (!text) return;
        
        const targetLang = targetLangElement.value;
        
        output.innerHTML = '<p style="color: #6c757d;">Translating...</p>';
        
        try {
            const response = await fetch('/api/translate/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: text,
                    target: targetLang
                })
            });
            
            if (!response.ok) {
                throw new Error(`Translation failed: ${response.status}`);
            }
            
            const result = await response.json();
            output.innerHTML = `<p style="margin: 0;">${result.translatedText}</p>`;
            
        } catch (error) {
            console.error('Translation error:', error);
            output.innerHTML = `<p style="color: #dc3545; margin: 0;">Translation failed: ${error.message}</p>`;
        }
    }
    
    startVoiceInput() {
        // Check if old translation elements exist
        const voiceBtn = document.getElementById('voice-btn');
        if (!voiceBtn) {
            console.log('Old voice button not found, using new translator widget');
            return;
        }
        
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            alert('Voice input not supported in this browser');
            return;
        }
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        
        voiceBtn.textContent = 'Listening...';
        voiceBtn.disabled = true;
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            const translateInput = document.getElementById('translate-input');
            
            if (translateInput) {
                translateInput.value = transcript;
                // Auto-translate
                this.translateText();
            }
            
            voiceBtn.textContent = '🎤 Voice';
            voiceBtn.disabled = false;
        };
        
        recognition.onerror = (event) => {
            console.error('Voice recognition error:', event.error);
            voiceBtn.textContent = '🎤 Voice';
            voiceBtn.disabled = false;
        };
        
        recognition.start();
    }
    
    speakText() {
        const output = document.getElementById('translate-output');
        const text = output.textContent;
        
        if (text && !text.includes('Translation will appear here') && !text.includes('Translating...')) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = document.getElementById('target-lang').value;
            speechSynthesis.speak(utterance);
        }
    }
    
    startOCR() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        
        input.onchange = async (event) => {
            const file = event.target.files[0];
            if (!file) return;
            
            const formData = new FormData();
            formData.append('image', file);
            
            try {
                const response = await fetch('/api/ocr/', {
                    method: 'POST',
                    body: formData
                });
                
                if (!response.ok) {
                    throw new Error(`OCR failed: ${response.status}`);
                }
                
                const result = await response.json();
                document.getElementById('translate-input').value = result.text;
                
                // Auto-translate
                this.translateText();
                
            } catch (error) {
                console.error('OCR error:', error);
                alert(`OCR failed: ${error.message}`);
            }
        };
        
        input.click();
    }
    
    showError(message) {
        console.error('MapView Error:', message);
        const map = document.getElementById('map');
        if (map) {
            map.innerHTML = `<div class="error" style="padding: 20px; background: #f8d7da; color: #721c24; border-radius: 5px; margin: 20px;">${message}</div>`;
        } else {
            console.error('Map container not found');
        }
    }
}

// Initialize when Google Maps API is loaded
function initMapView() {
    console.log('Google Maps API loaded successfully');
    console.log('window.mapConfig:', window.mapConfig);
    console.log('google.maps available:', typeof google !== 'undefined' && typeof google.maps !== 'undefined');
    
    if (typeof google === 'undefined' || typeof google.maps === 'undefined') {
        console.error('Google Maps API not loaded properly');
        document.getElementById('map').innerHTML = '<div style="padding: 20px; color: red;">ERROR: Google Maps API not loaded</div>';
        return;
    }
    
    try {
        const mapView = new MapView();
        mapView.init();
    } catch (error) {
        console.error('Error initializing MapView:', error);
        document.getElementById('map').innerHTML = '<div style="padding: 20px; color: red;">ERROR: ' + error.message + '</div>';
    }
}

// Load Google Maps API
function loadGoogleMapsAPI() {
    if (!window.mapConfig || !window.mapConfig.googleMapsApiKey) {
        console.error('Google Maps API key not found in mapConfig');
        return;
    }
    
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${window.mapConfig.googleMapsApiKey}&libraries=geometry,places&callback=initMapView`;
    script.async = true;
    script.defer = true;
    script.onerror = function() {
        console.error('Failed to load Google Maps API');
        document.getElementById('map').innerHTML = '<div style="padding: 20px; color: red;">ERROR: Failed to load Google Maps API. Check your API key and restrictions.</div>';
    };
    document.head.appendChild(script);
}

// Global callback function for Google Maps API (duplicate removed)

// Note: Google Maps API loading is now handled by the template

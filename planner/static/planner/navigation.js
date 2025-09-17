// Navigation functionality for TravelBuddy

// Learn More smooth scroll with analytics
function setupLearnMoreScroll() {
  // Handle Learn More button clicks
  document.querySelectorAll('a[href="#learn-more"]').forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      
      // Analytics tracking
      const analyticsEvent = this.getAttribute('data-analytics');
      if (analyticsEvent) {
        console.log('Analytics Event:', analyticsEvent);
        // Here you would send to your analytics service
        if (typeof gtag !== 'undefined') {
          gtag('event', 'click', {
            event_category: 'navigation',
            event_label: analyticsEvent
          });
        }
      }
      
      // Smooth scroll to learn-more section
      const targetElement = document.getElementById('learn-more');
      if (targetElement) {
        // Calculate offset for sticky header (assuming 80px header height)
        const headerHeight = 80;
        const targetPosition = targetElement.offsetTop - headerHeight;
        
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });
        
        // Update URL hash
        history.pushState(null, null, '#learn-more');
      }
    });
  });
  
  // Handle hash changes (back button, direct links)
  window.addEventListener('hashchange', function() {
    if (window.location.hash === '#learn-more') {
      const targetElement = document.getElementById('learn-more');
      if (targetElement) {
        const headerHeight = 80;
        const targetPosition = targetElement.offsetTop - headerHeight;
        
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });
      }
    }
  });
  
  // Handle initial page load with hash
  if (window.location.hash === '#learn-more') {
    setTimeout(() => {
      const targetElement = document.getElementById('learn-more');
      if (targetElement) {
        const headerHeight = 80;
        const targetPosition = targetElement.offsetTop - headerHeight;
        
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });
      }
    }, 100); // Small delay to ensure page is loaded
  }
}

// General analytics tracking for buttons
function setupAnalyticsTracking() {
  document.querySelectorAll('[data-analytics]').forEach(element => {
    element.addEventListener('click', function() {
      const event = this.getAttribute('data-analytics');
      console.log('Analytics Event:', event);
      
      // Send to analytics service (example with gtag)
      if (typeof gtag !== 'undefined') {
        gtag('event', 'click', {
          event_category: 'navigation',
          event_label: event
        });
      }
      
      // Custom analytics tracking can be added here
      // Example: sendToAnalytics(event);
    });
  });
}

// Initialize navigation functionality
document.addEventListener('DOMContentLoaded', function() {
  setupLearnMoreScroll();
  setupAnalyticsTracking();
});

# TravelBuddy Navigation Features

This document describes the new navigation system implemented for TravelBuddy.

## New Routes

### 1. Start Planning (`/start/`)
- **Purpose**: Plan chooser page showing Free vs Pro plan comparison
- **Features**: 
  - Side-by-side plan comparison
  - Animated travel background
  - Analytics tracking for plan selection
  - Clear feature differentiation

### 2. Plan Wizard (`/plan/`)
- **Purpose**: Unified entry point for both free and pro planning
- **Features**:
  - Accepts `?plan=free` or `?plan=pro` parameters
  - Stores plan selection in session
  - Redirects to appropriate planner (free or paid)
  - Defaults to free plan if no parameter provided

### 3. Explore Destinations (`/explore/`)
- **Purpose**: Destination discovery and exploration
- **Features**:
  - Real API integration (OpenTripMap, Unsplash)
  - Fallback seed data when APIs unavailable
  - Advanced filtering (continent, budget, interests, rating)
  - "Add to plan" functionality with session storage
  - Responsive design with skeleton loaders

### 4. Add to Plan API (`/api/add-to-plan/`)
- **Purpose**: AJAX endpoint for adding destinations to user's plan
- **Features**:
  - Session-based storage
  - JSON response format
  - CSRF protection
  - Toast notifications

## Button Wiring

### Hero Section (Homepage)
- **Start Planning** → `/start/` (plan chooser)
- **Discover More** → `/explore/` (destinations explorer)
- **Learn More** → `#learn-more` (smooth scroll to features section)

### Navigation Bar
- **Start Planning** → `/start/` (plan chooser)

## API Integration

### Environment Variables
Set these in your environment or `.env` file:

```bash
# OpenTripMap API (free tier available)
OPENTRIPMAP_API_KEY=your_key_here

# Unsplash API (optional, for destination images)
UNSPLASH_ACCESS_KEY=your_key_here

# Google Maps API (optional, for price levels)
GOOGLE_MAPS_API_KEY=your_key_here

# RapidAPI Key (optional, for TripAdvisor/tour prices)
RAPIDAPI_KEY=your_key_here
```

### Graceful Fallbacks
- If no API keys are provided, the system uses seed data with 12 popular destinations
- API errors are handled gracefully with fallback content
- Timeouts are set to prevent hanging requests

## Analytics Tracking

All interactive elements include `data-analytics` attributes for tracking:
- `hero_start_planning_click`
- `hero_discover_more_click`
- `hero_learn_more_click`
- `nav_start_planning_click`
- `plan_selected_free`
- `plan_selected_pro`
- `explore_add_to_plan`

Analytics events are logged to console and can be integrated with Google Analytics or other services.

## Session Management

### Plan Selection
- User's chosen plan (free/pro) is stored in `request.session['selected_plan']`
- Persists across page reloads and navigation
- Used by planner to show appropriate features

### Added Destinations
- Destinations added from explorer are stored in `request.session['plan_items']`
- Each item includes: id, name, latitude, longitude, timestamp
- Can be used to pre-populate planner with selected destinations

## Smooth Scrolling

The Learn More button implements smooth scrolling with:
- Offset calculation for sticky header
- URL hash updates for shareable links
- Back button support
- Accessibility compliance

## Performance Optimizations

### Caching
- API responses cached for 30 minutes using Django's cache framework
- Prevents repeated API calls for same queries

### Loading States
- Skeleton loaders for destinations while loading
- Graceful error states with retry functionality
- Progressive enhancement (works without JavaScript)

### Image Optimization
- Lazy loading for destination images
- Responsive image sizing
- Fallback images for API failures

## Testing

All new routes are working and return appropriate HTTP status codes:
- `/start/` → 200 OK
- `/explore/` → 200 OK
- `/plan/?plan=free` → 302 Redirect to `/plan/free/`
- `/plan/?plan=pro` → 302 Redirect to `/plan/paid/`

## Files Modified/Created

### New Templates
- `planner/templates/planner/start_planning.html`
- `planner/templates/planner/explore_destinations.html`

### New JavaScript
- `planner/static/planner/navigation.js`

### Modified Files
- `planner/views.py` - Added new views and API integration
- `planner/urls.py` - Added new URL patterns
- `planner/templates/planner/home.html` - Updated button links and IDs
- `templates/base.html` - Updated navbar Start Planning link

### Session Integration
The system uses Django sessions to maintain state across the user journey:
1. User visits homepage
2. Clicks "Start Planning" → goes to `/start/`
3. Selects plan → goes to `/plan/?plan=free|pro`
4. Plan stored in session, redirected to appropriate planner
5. Planner uses session data to show relevant features

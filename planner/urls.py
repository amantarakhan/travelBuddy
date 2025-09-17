from django.urls import path
from . import views


app_name = 'planner'

urlpatterns = [
    path('', views.home, name='home'),
    path('gallery/', views.gallery, name='gallery'),
    path('choose-plan/', views.choose_plan, name='choose_plan'),
    path('plan/free/', views.free_plan, name='free_plan'),
    path('plan/paid/', views.paid_plan, name='paid_plan'),
    path('plan/<int:trip_id>/itinerary/', views.itinerary_detail, name='itinerary_detail'),
    path('plan/<int:trip_id>/map/', views.itinerary_map, name='itinerary_map'),
    path('loading/', views.loading_itinerary, name='loading_itinerary'),
    # New navigation routes
    path('start/', views.start_planning, name='start_planning'),
    path('plan/', views.plan_wizard, name='plan_wizard'),
    path('explore/', views.explore_destinations, name='explore_destinations'),
    path('api/add-to-plan/', views.add_to_plan, name='add_to_plan'),
]



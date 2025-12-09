from django.urls import path
from .views import  SimpleLeafClassificationView 

urlpatterns = [
    path('classify-simple/', SimpleLeafClassificationView.as_view(), name='classify_simple'),
]
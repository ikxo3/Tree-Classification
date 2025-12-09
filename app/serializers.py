from rest_framework import serializers
from .models import LeafPrediction

class LeafPredictionSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeafPrediction
        fields = ['id', 'image', 'predicted_class', 'confidence', 'created_at']
        read_only_fields = ['predicted_class', 'confidence', 'created_at']
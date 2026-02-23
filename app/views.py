import os
import cv2
import numpy as np
from django.conf import settings
from django.core.files.storage import default_storage
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from .models import LeafPrediction
from .serializers import LeafPredictionSerializer

class SimpleLeafClassificationView(APIView):
    parser_classes = (MultiPartParser, FormParser)
    
    def __init__(self):
        super().__init__()
        self.model = None
    
    def _load_model(self):
        if self.model is None:
            try:
                from ultralytics import YOLO
                possible_paths = [
                    os.path.join(settings.BASE_DIR, 'best.pt'),
                    os.path.join(settings.BASE_DIR, 'app', 'best.pt'),
                    os.path.join(settings.BASE_DIR, 'app', 'models', 'best.pt'),
                    'best.pt',
                ]
                
                model_path = None
                for path in possible_paths:
                    if os.path.exists(path):
                        model_path = path
                        break
                
                if not model_path:
                    raise FileNotFoundError("Model file not found")
                
                self.model = YOLO(model_path)
                print(f"✓ Model loaded successfully from: {model_path}")
            except ImportError as e:
                raise ImportError("Ultralytics not installed")
            except Exception as e:
                raise Exception(f"Failed to load model: {str(e)}")
    
    def post(self, request, format=None):
        if 'image' not in request.FILES:
            return Response(
                {'error': 'No image provided'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            self._load_model()
        except Exception as e:
            return Response(
                {'error': f'Model loading failed: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        image_file = request.FILES['image']
        
        try:
            image_bytes = image_file.read()
            nparr = np.frombuffer(image_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if img is None:
                return Response(
                    {'error': 'Invalid image format'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            temp_dir = os.path.join(settings.MEDIA_ROOT, 'temp')
            os.makedirs(temp_dir, exist_ok=True)
            
            import uuid
            temp_filename = f"{uuid.uuid4()}_{image_file.name}"
            temp_path = os.path.join(temp_dir, temp_filename)
            
            cv2.imwrite(temp_path, img)
            
            results = self.model.predict(source=temp_path, verbose=False)
            print(self.model.names)
            
            pred_class = results[0].probs.top1
            class_name = results[0].names[pred_class]
            confidence = float(results[0].probs.top1conf)
            if os.path.exists(temp_path):
                os.remove(temp_path)
            
            return Response({
                'success': True,
                'predicted_class': class_name,
                'confidence': confidence,
                'class_id': int(pred_class)
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            if 'temp_path' in locals() and os.path.exists(temp_path):
                os.remove(temp_path)
            return Response(
                {'error': f'Processing failed: {str(e)}'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

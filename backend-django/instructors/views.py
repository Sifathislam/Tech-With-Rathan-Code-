from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Instructor
from .serializers import InstructorSerializer

# This code is for get the Instructor details(because we have now only instructor that's why we will use this )
class InstructorDetailView(APIView):

    def get(self, request, *args, **kwargs):
        try:
            instructor = Instructor.objects.first()  # Fetching the only instructor
            if not instructor:
                return Response({'detail': 'Instructor not found'}, status=404)
            serializer = InstructorSerializer(instructor)
            return Response(serializer.data)
        except Exception as e:
            return Response({'error': str(e)}, status=500)
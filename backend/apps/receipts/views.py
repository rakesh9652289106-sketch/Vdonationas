from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Receipt
from .serializers import ReceiptSerializer

class ReceiptVerifyView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, code, *args, **kwargs):
        try:
            receipt = Receipt.objects.get(verification_code__iexact=code)
            return Response(ReceiptSerializer(receipt).data, status=status.HTTP_200_OK)
        except Receipt.DoesNotExist:
            return Response({
                'is_verified': False,
                'verification_code': code.upper(),
                'error': 'Receipt not found or invalid verification code.',
            }, status=status.HTTP_404_NOT_FOUND)

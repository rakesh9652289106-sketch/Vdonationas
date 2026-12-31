import random
import time
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Donation
from .serializers import DonationSerializer
from apps.temples.models import Temple

class DonationListCreateView(generics.ListCreateAPIView):
    queryset = Donation.objects.all().order_by('-created_at')
    serializer_class = DonationSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        don_id = f"DON-2026-{random.randint(10000, 99999)}"
        tx_id = f"TXN-PG-{random.randint(100000, 999999)}"
        donation = serializer.save(
            donation_id=don_id,
            transaction_id=tx_id,
            status='SUCCESS'
        )
        if donation.initiative:
            donation.initiative.current_raised += donation.amount
            donation.initiative.donor_count += 1
            donation.initiative.save(update_fields=['current_raised', 'donor_count'])

class DonationDetailView(generics.RetrieveAPIView):
    queryset = Donation.objects.all()
    serializer_class = DonationSerializer
    permission_classes = [permissions.IsAuthenticated]
    lookup_field = 'donation_id'

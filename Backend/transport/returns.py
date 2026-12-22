from datetime import timedelta

from django.db import transaction

from .models import FlightDetail, Route, Trip, TripStop


@transaction.atomic
def create_return(trip, start=None):
    """Reverse trip at `start` (default: next day, same time). Returns None if the vehicle is already busy then."""
    start = start or trip.departure_at + timedelta(days=1)
    end = start + (trip.arrival_at - trip.departure_at)
    if Trip.objects.filter(vehicle=trip.vehicle, status=Trip.Status.SCHEDULED, departure_at__lt=end, arrival_at__gt=start).exists():
        return None
    r = trip.route
    route, _ = Route.objects.get_or_create(origin=r.destination, destination=r.origin, mode=r.mode,
                                           defaults={"distance_km": r.distance_km})
    back = Trip.objects.create(route=route, vehicle=trip.vehicle, departure_at=start, arrival_at=end,
                               fare=trip.fare, notes=trip.notes)
    for s in trip.stops.all():
        kind = "DROPPING" if s.stop_type == "BOARDING" else "BOARDING"
        TripStop.objects.create(trip=back, stop_type=kind, name=s.name, landmark=s.landmark,
                                at=start + (trip.arrival_at - s.at))
    f = FlightDetail.objects.filter(trip=trip).first()
    if f:
        f.pk, f.trip = None, back
        f.origin_airport, f.destination_airport = f.destination_airport, f.origin_airport
        f.flight_number = f.flight_number[:9] + "R"
        f.save()
    return back

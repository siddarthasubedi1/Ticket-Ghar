from math import ceil

from .models import Seat


def generate_seats_for(vehicle):
    """Create seats from vehicle.total_seats using its seat_columns layout. Returns number created."""
    cols = vehicle.seat_columns or 4
    rows = ceil(vehicle.total_seats / cols)
    if vehicle.seats.exists() or rows > 26:
        return 0
    seats = [
        Seat(vehicle=vehicle, seat_number=f"{chr(64 + r)}{c}", row=r, column=c)
        for r in range(1, rows + 1)
        for c in range(1, cols + 1)
    ][: vehicle.total_seats]
    Seat.objects.bulk_create(seats)
    return len(seats)

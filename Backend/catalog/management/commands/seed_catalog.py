from django.core.management.base import BaseCommand

from catalog.models import Airport, Facility

FACILITIES = {
    "VEHICLE": [("Air conditioning", "snowflake"), ("WiFi", "wifi"), ("Charging port", "plug"), ("Water bottle", "cup-soda"),
                ("Blanket", "bed"), ("Reclining seats", "armchair"), ("Toilet", "bath"), ("TV", "tv"), ("Snacks", "cookie")],
    "ACTIVITY": [("Safety gear", "shield-check"), ("Trained pilot or guide", "user-check"), ("Photos and video", "camera"),
                 ("Pickup and drop", "car"), ("Insurance", "badge-check"), ("Locker", "lock")],
    "PACKAGE": [("Hotel stay", "hotel"), ("Meals", "utensils"), ("Guide", "map"), ("Private transport", "bus"), ("Entry tickets", "ticket")],
}
AIRPORTS = [("KTM", "Tribhuvan International", "Kathmandu"), ("PKR", "Pokhara International", "Pokhara"),
            ("BWA", "Gautam Buddha International", "Bhairahawa"), ("BIR", "Biratnagar Airport", "Biratnagar"),
            ("BHR", "Bharatpur Airport", "Bharatpur"), ("JKR", "Janakpur Airport", "Janakpur"),
            ("NPJ", "Nepalgunj Airport", "Nepalgunj"), ("LUA", "Tenzing-Hillary Airport", "Lukla")]


class Command(BaseCommand):
    help = "Create common facilities and Nepali airports. Safe to run again."

    def handle(self, *args, **options):
        for category, items in FACILITIES.items():
            for name, icon in items:
                Facility.objects.get_or_create(name=name, category=category, defaults={"icon": icon})
        for code, name, city in AIRPORTS:
            Airport.objects.get_or_create(code=code, defaults={"name": name, "city": city})
        self.stdout.write("Catalog data ready.")

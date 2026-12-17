from django.contrib import admin

from .models import Route, Seat, Trip, Vehicle

admin.site.register([Route, Vehicle, Seat, Trip])

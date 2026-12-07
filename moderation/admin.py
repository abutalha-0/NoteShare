from django.contrib import admin

from .models import ModerationAction, ModerationCase, Report

admin.site.register(ModerationCase)
admin.site.register(Report)
admin.site.register(ModerationAction)

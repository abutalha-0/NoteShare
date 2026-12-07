from django.contrib import admin

from .models import DiscussionReply, DiscussionTopic

admin.site.register(DiscussionTopic)
admin.site.register(DiscussionReply)

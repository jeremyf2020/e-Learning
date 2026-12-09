"""
Celery configuration for eLearning platform.

Uses Redis as message broker (shared with Django Channels).
"""

import os

from celery import Celery
from celery.schedules import crontab

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

app = Celery('core')

# Load config from Django settings, using the CELERY_ namespace
app.config_from_object('django.conf:settings', namespace='CELERY')

# Auto-discover tasks in all installed apps
app.autodiscover_tasks()

# Periodic tasks
app.conf.beat_schedule = {
    'cleanup-expired-invitations-daily': {
        'task': 'notifications.tasks.cleanup_expired_invitations',
        'schedule': crontab(hour=3, minute=0),  # Run daily at 3am GMT+0
    },
}

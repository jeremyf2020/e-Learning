import logging

from django.conf import settings

from .models import Notification
from .tasks import send_notification_email, send_bulk_notification_emails

logger = logging.getLogger(__name__)


def create_notification(*, recipient, notification_type, title, message, link=''):
    """Create an in-app notification and send a corresponding email via Celery."""
    # Saves Notification record to database
    notification = Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        link=link,
    )

    # send an email notification asynchronously (if recipient has an email)
    if recipient.email:
        try:
            send_notification_email.delay(title, message, recipient.email)
        except Exception:
            logger.exception('Failed to queue email for %s', recipient.email)

    return notification


def create_bulk_notifications(*, recipients, notification_type, title, message, link=''):
    """Create in-app notifications for multiple recipients and send emails via Celery."""
    notifications = []
    email_messages = []

    # Saves Notification record for EACH recipient
    for recipient in recipients:
        notification = Notification.objects.create(
            recipient=recipient,
            notification_type=notification_type,
            title=title,
            message=message,
            link=link,
        )
        notifications.append(notification)

        # Collects all emails to send in bulk (if recipient has an email)
        if recipient.email:
            email_messages.append(
                [title, message, settings.DEFAULT_FROM_EMAIL, [recipient.email]]
            )

    # Send all emails in bulk asynchronously via Celery
    if email_messages:
        send_bulk_notification_emails.delay(email_messages)

    return notifications

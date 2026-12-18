import logging
from django.core.mail import send_mail

logger = logging.getLogger(__name__)


def notify_completed(session):
    try:
        send_mail(
            "Prepwise interview completed",
            f"Your {session.role} interview #{session.id} is complete. "
            "Open your performance dashboard to see your report.",
            None,
            [session.user.email],
        )
    except Exception:
        logger.exception("Email failed for interview %s", session.id)
from django.apps import AppConfig
from django.db.models.signals import post_migrate


def ensure_ticket_agent_group(sender, **kwargs):
    """Create the 'Ticket Agent' group with limited operational permissions (idempotent)."""
    from django.apps import apps
    from django.contrib.auth.management import create_permissions
    from django.contrib.auth.models import Group, Permission

    wanted = [
        ("bookings", "booking", ("view", "change")),
        ("bookings", "passenger", ("view",)),
        ("payments", "payment", ("view",)),
        ("payments", "refund", ("view", "change")),
        ("support", "contactmessage", ("view", "change")),
        ("transport", "trip", ("view",)),
        ("providers", "serviceprovider", ("view",)),
    ]
    # Permissions are created by auth's own post_migrate hook, which may run after ours: create them first.
    for app in {w[0] for w in wanted}:
        create_permissions(apps.get_app_config(app), verbosity=0)
    group, _ = Group.objects.get_or_create(name="Ticket Agent")
    perms = []
    for app, model, actions in wanted:
        for action in actions:
            p = Permission.objects.filter(
                content_type__app_label=app, codename=f"{action}_{model}"
            ).first()
            if p:
                perms.append(p)
    if perms:
        group.permissions.add(*perms)


class AccountsConfig(AppConfig):
    name = "accounts"

    def ready(self):
        post_migrate.connect(ensure_ticket_agent_group, sender=self)

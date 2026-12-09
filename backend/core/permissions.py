from rest_framework.exceptions import PermissionDenied


class OwnershipMixin:
    """Mixin for viewsets that checks object ownership on update/delete.

    Set `owner_field` to the name of the field that references the owner user.
    """
    owner_field = 'user'

    def _check_ownership(self, obj):
        owner = getattr(obj, self.owner_field, None)
        if owner != self.request.user:
            raise PermissionDenied(f'You can only modify your own {obj._meta.verbose_name}.')

    def perform_update(self, serializer):
        self._check_ownership(serializer.instance)
        serializer.save()

    def perform_destroy(self, instance):
        self._check_ownership(instance)
        instance.delete()

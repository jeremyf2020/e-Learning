from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from accounts.models import User, StatusUpdate, Invitation


# -- Model Tests --


class UserModelTest(TestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username='teacher1', password='pass1234',
            email='teacher@test.com', user_type='teacher', full_name='Teacher One',
        )
        self.student = User.objects.create_user(
            username='student1', password='pass1234',
            email='student@test.com', user_type='student', full_name='Student One',
        )

    def test_is_teacher(self):
        self.assertTrue(self.teacher.is_teacher())
        self.assertFalse(self.teacher.is_student())

    def test_is_student(self):
        self.assertTrue(self.student.is_student())
        self.assertFalse(self.student.is_teacher())

    def test_str(self):
        self.assertEqual(str(self.teacher), 'teacher1 (Teacher)')
        self.assertEqual(str(self.student), 'student1 (Student)')

    def test_default_is_blocked_false(self):
        self.assertFalse(self.teacher.is_blocked)

    def test_default_user_type(self):
        user = User.objects.create_user(username='default', password='pass1234')
        self.assertEqual(user.user_type, 'student')

    def test_user_creation_fields(self):
        self.assertEqual(self.teacher.email, 'teacher@test.com')
        self.assertEqual(self.teacher.full_name, 'Teacher One')


class StatusUpdateModelTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='u1', password='p')
        self.status = StatusUpdate.objects.create(user=self.user, content='Hello world')

    def test_str(self):
        self.assertIn('u1', str(self.status))

    def test_ordering(self):
        s2 = StatusUpdate.objects.create(user=self.user, content='Second')
        updates = list(StatusUpdate.objects.all())
        self.assertEqual(updates[0], s2)


class InvitationModelTest(TestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username='t1', password='p', user_type='teacher',
        )

    def test_token_auto_generated(self):
        inv = Invitation(invited_by=self.teacher, email='a@b.com')
        inv.save()
        self.assertTrue(len(inv.token) > 20)

    def test_expires_at_auto_set(self):
        inv = Invitation(invited_by=self.teacher, email='a@b.com')
        inv.save()
        self.assertIsNotNone(inv.expires_at)
        self.assertGreater(inv.expires_at, timezone.now())

    def test_is_expired(self):
        inv = Invitation(
            invited_by=self.teacher, email='a@b.com',
            expires_at=timezone.now() - timedelta(days=1),
        )
        inv.save()
        self.assertTrue(inv.is_expired)

    def test_is_not_expired(self):
        inv = Invitation(invited_by=self.teacher, email='a@b.com')
        inv.save()
        self.assertFalse(inv.is_expired)

    def test_is_valid(self):
        inv = Invitation(invited_by=self.teacher, email='a@b.com')
        inv.save()
        self.assertTrue(inv.is_valid)

    def test_is_valid_false_when_accepted(self):
        inv = Invitation(invited_by=self.teacher, email='a@b.com', status='accepted')
        inv.save()
        self.assertFalse(inv.is_valid)

    def test_is_valid_false_when_expired(self):
        inv = Invitation(
            invited_by=self.teacher, email='a@b.com',
            expires_at=timezone.now() - timedelta(days=1),
        )
        inv.save()
        self.assertFalse(inv.is_valid)

    def test_str(self):
        inv = Invitation(invited_by=self.teacher, email='a@b.com')
        inv.save()
        self.assertIn('a@b.com', str(inv))

    def test_token_preserved_on_save(self):
        inv = Invitation(invited_by=self.teacher, email='a@b.com')
        inv.save()
        original_token = inv.token
        inv.status = 'accepted'
        inv.save()
        self.assertEqual(inv.token, original_token)

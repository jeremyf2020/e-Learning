import csv
import io
from datetime import timedelta

from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from accounts.models import User, Invitation


class InvitationAPITest(APITestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username='teacher1', password='pass1234',
            email='teacher@test.com', user_type='teacher',
        )
        self.student = User.objects.create_user(
            username='student1', password='pass1234',
            email='student@test.com', user_type='student',
        )
        self.teacher_token = Token.objects.create(user=self.teacher)
        self.student_token = Token.objects.create(user=self.student)

    def _auth_teacher(self):
        self.client.credentials(
            HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')

    def _auth_student(self):
        self.client.credentials(
            HTTP_AUTHORIZATION=f'Token {self.student_token.key}')

    def _make_csv(self, rows):
        output = io.StringIO()
        writer = csv.writer(output)
        for row in rows:
            writer.writerow(row)
        return io.BytesIO(output.getvalue().encode('utf-8'))

    def test_create_invitation(self):
        self._auth_teacher()
        res = self.client.post('/api/invitations/', {
            'email': 'new@test.com', 'full_name': 'New Student',
            'user_type': 'student',
        })
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Invitation.objects.count(), 1)

    def test_create_invitation_with_all_fields(self):
        self._auth_teacher()
        res = self.client.post('/api/invitations/', {
            'email': 'new@test.com', 'full_name': 'New Student',
            'user_type': 'student', 'phone_number': '+123',
            'bio': 'A student', 'date_of_birth': '2000-01-15',
        })
        self.assertEqual(res.status_code, 201)
        inv = Invitation.objects.first()
        self.assertEqual(inv.phone_number, '+123')

    def test_create_invitation_student_forbidden(self):
        self._auth_student()
        res = self.client.post('/api/invitations/', {
            'email': 'new@test.com', 'full_name': 'New',
            'user_type': 'student',
        })
        self.assertEqual(res.status_code, 403)

    def test_create_invitation_duplicate_email(self):
        self._auth_teacher()
        res = self.client.post('/api/invitations/', {
            'email': 'student@test.com', 'full_name': 'Dup',
            'user_type': 'student',
        })
        self.assertEqual(res.status_code, 400)

    def test_list_invitations(self):
        self._auth_teacher()
        Invitation.objects.create(invited_by=self.teacher, email='a@b.com')
        res = self.client.get('/api/invitations/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 1)

    def test_list_invitations_only_own(self):
        teacher2 = User.objects.create_user(
            username='teacher2', password='p', user_type='teacher',
        )
        Invitation.objects.create(invited_by=self.teacher, email='a@b.com')
        Invitation.objects.create(invited_by=teacher2, email='c@d.com')
        self._auth_teacher()
        res = self.client.get('/api/invitations/')
        self.assertEqual(len(res.data), 1)

    def test_resend_invitation(self):
        self._auth_teacher()
        inv = Invitation.objects.create(
            invited_by=self.teacher, email='a@b.com')
        old_expires = inv.expires_at
        res = self.client.post(f'/api/invitations/{inv.id}/resend/')
        self.assertEqual(res.status_code, 200)
        inv.refresh_from_db()
        self.assertGreater(inv.expires_at, old_expires)

    def test_resend_accepted_fails(self):
        self._auth_teacher()
        inv = Invitation.objects.create(
            invited_by=self.teacher, email='a@b.com', status='accepted',
        )
        res = self.client.post(f'/api/invitations/{inv.id}/resend/')
        self.assertEqual(res.status_code, 400)

    def test_resend_expired_resets_status(self):
        self._auth_teacher()
        inv = Invitation.objects.create(
            invited_by=self.teacher, email='a@b.com', status='expired',
        )
        res = self.client.post(f'/api/invitations/{inv.id}/resend/')
        self.assertEqual(res.status_code, 200)
        inv.refresh_from_db()
        self.assertEqual(inv.status, 'pending')

    def test_bulk_upload_valid_csv(self):
        self._auth_teacher()
        csv_file = self._make_csv([
            ['full_name', 'email', 'user_type',
                'date_of_birth', 'phone_number', 'bio'],
            ['Alice', 'alice@new.com', 'student', '2000-01-15', '+123', 'Bio'],
            ['Bob', 'bob@new.com', 'teacher', '1990-05-20', '+456', 'Teacher bio'],
        ])
        csv_file.name = 'test.csv'
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['success']), 2)
        self.assertEqual(len(res.data['errors']), 0)
        self.assertEqual(res.data['total'], 2)
        self.assertEqual(Invitation.objects.count(), 2)

    def test_bulk_upload_wrong_file_type(self):
        self._auth_teacher()
        csv_file = self._make_csv([['a']])
        csv_file.name = 'test.xlsx'
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn('.csv', res.data['detail'])

    def test_bulk_upload_no_file(self):
        self._auth_teacher()
        res = self.client.post(
            '/api/invitations/bulk_upload/', {}, format='multipart')
        self.assertEqual(res.status_code, 400)

    def test_bulk_upload_invalid_headers(self):
        self._auth_teacher()
        csv_file = self._make_csv([
            ['name', 'email', 'type', 'dob', 'phone', 'bio'],
            ['Alice', 'alice@new.com', 'student', '2000-01-15', '+123', 'Bio'],
        ])
        csv_file.name = 'test.csv'
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['errors']), 1)
        self.assertIn('Invalid headers', res.data['errors'][0]['error'])

    def test_bulk_upload_empty_file(self):
        # Arrange: create an empty CSV file with only headers
        self._auth_teacher()
        csv_file = self._make_csv([
            ['full_name', 'email', 'user_type',
                'date_of_birth', 'phone_number', 'bio'],
        ])
        csv_file.name = 'test.csv'
        # Act: upload the CSV
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        # Assert: check that it returns an error about no data rows
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['errors']), 1)
        self.assertIn('no data rows', res.data['errors'][0]['error'])

    def test_bulk_upload_mixed_rows(self):
        # Arrange: set up a CSV with valid and invalid rows
        self._auth_teacher()
        csv_file = self._make_csv([
            ['full_name', 'email', 'user_type',
                'date_of_birth', 'phone_number', 'bio'],
            ['Valid', 'valid@new.com', 'student', '2000-01-15', '+123', 'Bio'],
            ['No Email', '', 'student', '2000-01-15', '+123', 'Bio'],
            ['Bad Type', 'bad@new.com', 'admin', '2000-01-15', '+123', 'Bio'],
            ['Bad Date', 'date@new.com', 'student', 'not-a-date', '+123', 'Bio'],
        ])
        csv_file.name = 'test.csv'
        # Act: upload the CSV
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        # Assert: check that the valid row succeeded and the invalid rows produced errors
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['success']), 1)
        self.assertEqual(len(res.data['errors']), 3)
        self.assertEqual(res.data['total'], 4)

    def test_bulk_upload_duplicate_email(self):
        # Arrange: create an existing user with the same email as in the CSV
        self._auth_teacher()
        csv_file = self._make_csv([
            ['full_name', 'email', 'user_type',
                'date_of_birth', 'phone_number', 'bio'],
            ['Dup', 'student@test.com', 'student', '', '', ''],
        ])
        csv_file.name = 'test.csv'
        # Act: upload the CSV
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        # Assert: check that it returns an error about the email already existing
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['errors']), 1)
        self.assertIn('already exists', res.data['errors'][0]['error'])

    def test_bulk_upload_existing_pending_invitation(self):
        self._auth_teacher()
        Invitation.objects.create(
            invited_by=self.teacher, email='pending@test.com', status='pending',
        )
        csv_file = self._make_csv([
            ['full_name', 'email', 'user_type',
                'date_of_birth', 'phone_number', 'bio'],
            ['Pending', 'pending@test.com', 'student', '', '', ''],
        ])
        csv_file.name = 'test.csv'
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['errors']), 1)
        self.assertIn('active invitation', res.data['errors'][0]['error'])

    def test_bulk_upload_short_row(self):
        self._auth_teacher()
        csv_file = self._make_csv([
            ['full_name', 'email', 'user_type',
                'date_of_birth', 'phone_number', 'bio'],
            ['Short', 'short@test.com'],
        ])
        csv_file.name = 'test.csv'
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['errors']), 1)
        self.assertIn('fewer than 6', res.data['errors'][0]['error'])

    def test_bulk_upload_no_date_of_birth(self):
        self._auth_teacher()
        csv_file = self._make_csv([
            ['full_name', 'email', 'user_type',
                'date_of_birth', 'phone_number', 'bio'],
            ['No DOB', 'nodob@new.com', 'student', '', '+123', 'Bio'],
        ])
        csv_file.name = 'test.csv'
        res = self.client.post(
            '/api/invitations/bulk_upload/',
            {'csv_file': csv_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['success']), 1)
        inv = Invitation.objects.get(email='nodob@new.com')
        self.assertIsNone(inv.date_of_birth)

    def test_download_template(self):
        self._auth_teacher()
        res = self.client.get('/api/invitations/download_template/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res['Content-Type'], 'text/csv')
        self.assertIn('invitation_template.csv', res['Content-Disposition'])
        content = res.content.decode('utf-8')
        self.assertIn('full_name', content)
        self.assertIn('email', content)


class PublicInviteAPITest(APITestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username='teacher1', password='pass1234', user_type='teacher',
        )
        self.invitation = Invitation.objects.create(
            invited_by=self.teacher, email='inv@test.com',
            full_name='Invited User', user_type='student',
            phone_number='+123', bio='A bio',
        )

    def test_validate_valid_token(self):
        res = self.client.get(f'/api/invite/{self.invitation.token}/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['email'], 'inv@test.com')
        self.assertEqual(res.data['full_name'], 'Invited User')

    def test_validate_invalid_token(self):
        res = self.client.get('/api/invite/bad-token-123/')
        self.assertEqual(res.status_code, 404)

    def test_validate_expired_token(self):
        self.invitation.expires_at = timezone.now() - timedelta(days=1)
        self.invitation.save()
        res = self.client.get(f'/api/invite/{self.invitation.token}/')
        self.assertEqual(res.status_code, 400)
        self.assertIn('expired', res.data['detail'].lower())

    def test_validate_expired_updates_status(self):
        self.invitation.expires_at = timezone.now() - timedelta(days=1)
        self.invitation.save()
        self.client.get(f'/api/invite/{self.invitation.token}/')
        self.invitation.refresh_from_db()
        self.assertEqual(self.invitation.status, 'expired')

    def test_validate_accepted_token(self):
        self.invitation.status = 'accepted'
        self.invitation.save()
        res = self.client.get(f'/api/invite/{self.invitation.token}/')
        self.assertEqual(res.status_code, 400)
        self.assertIn('already been used', res.data['detail'])

    def test_accept_invitation(self):
        res = self.client.post(f'/api/invite/{self.invitation.token}/accept/', {
            'username': 'newuser', 'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
        })
        self.assertEqual(res.status_code, 201)
        self.assertIn('token', res.data)
        self.invitation.refresh_from_db()
        self.assertEqual(self.invitation.status, 'accepted')
        self.assertIsNotNone(self.invitation.created_user)

    def test_accept_creates_user_with_invitation_data(self):
        self.client.post(f'/api/invite/{self.invitation.token}/accept/', {
            'username': 'newuser', 'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
        })
        user = User.objects.get(username='newuser')
        self.assertEqual(user.email, 'inv@test.com')
        self.assertEqual(user.full_name, 'Invited User')
        self.assertEqual(user.user_type, 'student')
        self.assertEqual(user.phone_number, '+123')
        self.assertEqual(user.bio, 'A bio')

    def test_accept_invalid_token(self):
        res = self.client.post('/api/invite/bad-token/accept/', {
            'username': 'newuser', 'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
        })
        self.assertEqual(res.status_code, 404)

    def test_accept_duplicate_username(self):
        User.objects.create_user(username='taken', password='p')
        res = self.client.post(f'/api/invite/{self.invitation.token}/accept/', {
            'username': 'taken', 'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
        })
        self.assertEqual(res.status_code, 400)

    def test_accept_password_mismatch(self):
        res = self.client.post(f'/api/invite/{self.invitation.token}/accept/', {
            'username': 'newuser', 'password': 'StrongPass123!',
            'password_confirm': 'Different123!',
        })
        self.assertEqual(res.status_code, 400)

    def test_accept_expired_invitation(self):
        self.invitation.expires_at = timezone.now() - timedelta(days=1)
        self.invitation.save()
        res = self.client.post(f'/api/invite/{self.invitation.token}/accept/', {
            'username': 'newuser', 'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
        })
        self.assertEqual(res.status_code, 400)

    def test_accept_already_accepted(self):
        self.invitation.status = 'accepted'
        self.invitation.save()
        res = self.client.post(f'/api/invite/{self.invitation.token}/accept/', {
            'username': 'newuser', 'password': 'StrongPass123!',
            'password_confirm': 'StrongPass123!',
        })
        self.assertEqual(res.status_code, 400)

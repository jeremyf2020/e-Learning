from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from accounts.models import User, StatusUpdate


class UserAPITest(APITestCase):
    def setUp(self):
        self.teacher = User.objects.create_user(
            username='teacher1', password='pass1234',
            email='teacher@test.com', user_type='teacher', full_name='Teacher One',
        )
        self.student = User.objects.create_user(
            username='student1', password='pass1234',
            email='student@test.com', user_type='student', full_name='Student One',
        )
        self.teacher_token = Token.objects.create(user=self.teacher)
        self.student_token = Token.objects.create(user=self.student)

    def test_list_users(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.get('/api/users/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 2)

    def test_list_excludes_blocked_users(self):
        self.student.is_blocked = True
        self.student.save()
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.get('/api/users/')
        usernames = [u['username'] for u in res.data]
        self.assertNotIn('student1', usernames)

    def test_list_users_unauthenticated(self):
        res = self.client.get('/api/users/')
        self.assertIn(res.status_code, [401, 403])

    def test_retrieve_user(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.get(f'/api/users/{self.student.id}/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['username'], 'student1')

    def test_retrieve_returns_status_updates(self):
        StatusUpdate.objects.create(user=self.student, content='Hello')
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.get(f'/api/users/{self.student.id}/')
        self.assertIn('status_updates', res.data)
        self.assertEqual(len(res.data['status_updates']), 1)

    def test_search_users_by_name(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.get('/api/users/search/', {'q': 'Student'})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['results']), 1)

    def test_search_users_by_type(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.get('/api/users/search/', {'user_type': 'student'})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data['results']), 1)

    def test_search_excludes_self(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.get('/api/users/search/', {'q': 'Teacher'})
        self.assertEqual(len(res.data['results']), 0)

    def test_search_by_email(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.get('/api/users/search/', {'q': 'student@test'})
        self.assertEqual(len(res.data['results']), 1)

    def test_update_profile(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.student_token.key}')
        res = self.client.patch('/api/users/update_profile/', {'bio': 'Updated bio'})
        self.assertEqual(res.status_code, 200)
        self.student.refresh_from_db()
        self.assertEqual(self.student.bio, 'Updated bio')

    def test_block_user_as_teacher(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.post(f'/api/users/{self.student.id}/block/')
        self.assertEqual(res.status_code, 200)
        self.student.refresh_from_db()
        self.assertTrue(self.student.is_blocked)

    def test_block_user_as_student_fails(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.student_token.key}')
        res = self.client.post(f'/api/users/{self.teacher.id}/block/')
        self.assertEqual(res.status_code, 403)

    def test_unblock_user(self):
        self.student.is_blocked = True
        self.student.save()
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.post(f'/api/users/{self.student.id}/unblock/')
        self.assertEqual(res.status_code, 200)
        self.student.refresh_from_db()
        self.assertFalse(self.student.is_blocked)

    def test_unblock_nonexistent_user(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.teacher_token.key}')
        res = self.client.post('/api/users/9999/unblock/')
        self.assertEqual(res.status_code, 404)

    def test_unblock_as_student_fails(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.student_token.key}')
        res = self.client.post(f'/api/users/{self.teacher.id}/unblock/')
        self.assertEqual(res.status_code, 403)

    def test_me_endpoint(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.student_token.key}')
        res = self.client.get('/api/users/me/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['username'], 'student1')


class StatusUpdateAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='u1', password='p')
        self.token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.token.key}')

    def test_create_status_update(self):
        res = self.client.post('/api/status-updates/', {'content': 'Hello'})
        self.assertEqual(res.status_code, 201)
        self.assertEqual(StatusUpdate.objects.count(), 1)

    def test_list_own_status_updates(self):
        StatusUpdate.objects.create(user=self.user, content='Test')
        user2 = User.objects.create_user(username='u2', password='p')
        StatusUpdate.objects.create(user=user2, content='Other')
        res = self.client.get('/api/status-updates/')
        self.assertEqual(len(res.data), 1)

    def test_unauthenticated_access_denied(self):
        self.client.credentials()
        res = self.client.get('/api/status-updates/')
        self.assertIn(res.status_code, [401, 403])

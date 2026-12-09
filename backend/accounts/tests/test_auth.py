from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from accounts.models import User


class AuthAPITest(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='testuser', password='TestPass123!',
            email='test@test.com', user_type='student', full_name='Test User',
        )
        self.token = Token.objects.create(user=self.user)

    def test_login_success(self):
        res = self.client.post('/api/auth/login/', {
            'username': 'testuser', 'password': 'TestPass123!',
        })
        self.assertEqual(res.status_code, 200)
        self.assertIn('token', res.data)
        self.assertEqual(res.data['user']['username'], 'testuser')

    def test_login_returns_user_data(self):
        res = self.client.post('/api/auth/login/', {
            'username': 'testuser', 'password': 'TestPass123!',
        })
        self.assertEqual(res.data['user']['email'], 'test@test.com')
        self.assertEqual(res.data['user']['user_type'], 'student')

    def test_login_wrong_password(self):
        res = self.client.post('/api/auth/login/', {
            'username': 'testuser', 'password': 'wrong',
        })
        self.assertEqual(res.status_code, 401)

    def test_login_nonexistent_user(self):
        res = self.client.post('/api/auth/login/', {
            'username': 'noone', 'password': 'pass',
        })
        self.assertEqual(res.status_code, 401)

    def test_login_blocked_user(self):
        self.user.is_blocked = True
        self.user.save()
        res = self.client.post('/api/auth/login/', {
            'username': 'testuser', 'password': 'TestPass123!',
        })
        self.assertEqual(res.status_code, 403)

    def test_register_success(self):
        res = self.client.post('/api/auth/register/', {
            'username': 'newuser', 'email': 'new@test.com',
            'full_name': 'New User', 'user_type': 'student',
            'password': 'StrongPass123!', 'password_confirm': 'StrongPass123!',
        })
        self.assertEqual(res.status_code, 201)
        self.assertIn('token', res.data)
        self.assertEqual(res.data['user']['username'], 'newuser')

    def test_register_creates_user(self):
        """Open registration forces student role regardless of user_type sent"""
        self.client.post('/api/auth/register/', {
            'username': 'newuser', 'email': 'new@test.com',
            'full_name': 'New User', 'user_type': 'teacher',
            'password': 'StrongPass123!', 'password_confirm': 'StrongPass123!',
        })
        user = User.objects.get(username='newuser')
        self.assertEqual(user.user_type, 'student')
        self.assertTrue(user.check_password('StrongPass123!'))

    def test_register_duplicate_username(self):
        res = self.client.post('/api/auth/register/', {
            'username': 'testuser', 'email': 'new2@test.com',
            'full_name': 'Dup', 'user_type': 'student',
            'password': 'StrongPass123!', 'password_confirm': 'StrongPass123!',
        })
        self.assertEqual(res.status_code, 400)

    def test_register_password_mismatch(self):
        res = self.client.post('/api/auth/register/', {
            'username': 'newuser2', 'email': 'new3@test.com',
            'full_name': 'New', 'user_type': 'student',
            'password': 'StrongPass123!', 'password_confirm': 'DifferentPass!',
        })
        self.assertEqual(res.status_code, 400)

    def test_auth_me_authenticated(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.token.key}')
        res = self.client.get('/api/auth/me/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['username'], 'testuser')

    def test_auth_me_unauthenticated(self):
        res = self.client.get('/api/auth/me/')
        self.assertIn(res.status_code, [401, 403])

from datetime import timedelta
from io import BytesIO

from django.contrib import admin
from django.contrib.auth import authenticate, get_user_model
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import Client, RequestFactory, TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from django_otp import DEVICE_ID_SESSION_KEY
from django_otp.plugins.otp_totp.models import TOTPDevice
from django_otp.oath import totp
from PIL import Image

from .models import Post
from .validators import validate_image, validate_local_image

def sample_post(**overrides):
    values = dict(title='História da comunidade', slug='historia', excerpt='Uma nova ação.',
                  category='Comunidade', body='Texto público.', archive_image='/images/mulheres-sdv.jpg',
                  image_alt='Equipe SDV', image_credit='SDV', status='published',
                  published_at=timezone.now() - timedelta(days=1))
    values.update(overrides)
    return Post.objects.create(**values)

class PublicApiTests(TestCase):
    def test_only_published_past_posts_are_visible(self):
        sample_post()
        sample_post(slug='draft', status='draft')
        sample_post(slug='future', published_at=timezone.now() + timedelta(days=1))
        sample_post(slug='archived', status='archived')
        response = self.client.get('/api/posts/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['slug'] for item in response.json()['results']], ['historia'])
        for slug in ['draft', 'future', 'archived']:
            self.assertEqual(self.client.get(f'/api/posts/{slug}/').status_code, 404)

    def test_public_api_is_read_only(self):
        post = sample_post()
        for method in ['post', 'put', 'patch', 'delete']:
            for path in ['/api/posts/', f'/api/posts/{post.slug}/']:
                self.assertEqual(getattr(self.client, method)(path).status_code, 405)
        self.assertEqual(Post.objects.count(), 1)

    def test_response_does_not_expose_author_or_private_metadata(self):
        user = get_user_model().objects.create_user('private-editor', email='private@example.invalid')
        sample_post(author=user)
        payload = self.client.get('/api/posts/').json()['results'][0]
        self.assertNotIn('author', payload)
        self.assertNotIn('rights_confirmed', payload)
        self.assertNotIn('private@example.invalid', str(payload))

    def test_security_headers(self):
        response = self.client.get('/api/posts/')
        self.assertEqual(response['X-Frame-Options'], 'DENY')
        self.assertEqual(response['X-Content-Type-Options'], 'nosniff')
        self.assertIn("frame-ancestors 'none'", response['Content-Security-Policy'])
        self.assertIn('camera=()', response['Permissions-Policy'])

    def test_seed_preserves_editor_changes_and_does_not_duplicate(self):
        call_command('seed_content', verbosity=0)
        post = Post.objects.first()
        post.title = 'Editado pela equipe'
        post.save()
        count = Post.objects.count()
        call_command('seed_content', verbosity=0)
        self.assertEqual(Post.objects.count(), count)
        post.refresh_from_db()
        self.assertEqual(post.title, 'Editado pela equipe')

class AuthenticationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_superuser('admin-test', 'test@example.invalid', 'Local-test-password-43!')

    def test_admin_requires_two_factor_even_after_password_login(self):
        self.client.force_login(self.user)
        response = self.client.get('/gestao/')
        self.assertEqual(response.status_code, 302)
        self.assertNotIn('Histórias que continuam', response.content.decode())
        request = RequestFactory().get('/gestao/')
        request.user = self.user
        self.user.is_verified = lambda: False
        self.assertFalse(admin.site.has_permission(request))

    def test_first_login_routes_to_two_factor_setup(self):
        self.client.force_login(self.user)
        response = self.client.get('/gestao/login/?next=/gestao/')
        self.assertRedirects(response, reverse('two_factor:setup'), fetch_redirect_response=False)

    def test_real_password_and_otp_login_can_publish_and_edit(self):
        device = TOTPDevice.objects.create(user=self.user, name='default', confirmed=True)
        url = reverse('two_factor:login')
        self.client.get(url)
        response = self.client.post(url, {
            'login_view-current_step': 'auth',
            'auth-username': 'admin-test', 'auth-password': 'Local-test-password-43!',
        })
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'token-otp_token')
        self.assertEqual(self.client.get('/api/posts/').json()['count'], 0)
        token = str(totp(device.bin_key, step=device.step, t0=device.t0, digits=device.digits)).zfill(6)
        response = self.client.post(url, {'login_view-current_step': 'token', 'token-otp_token': token})
        self.assertEqual(response.status_code, 302)
        self.assertEqual(self.client.get('/gestao/').status_code, 200)
        values = {
            'title': 'Publicação pelo painel', 'slug': 'publicacao-painel', 'excerpt': 'Uma ação da equipe.',
            'category': 'Comunidade', 'body': 'Nossa história publicada.',
            'archive_image': '/images/mulheres-sdv.jpg', 'image_alt': 'Equipe', 'image_credit': 'SDV',
            'status': 'published', 'published_at_0': '2026-01-01', 'published_at_1': '12:00:00', '_save': 'Salvar',
        }
        response = self.client.post('/gestao/journal/post/add/', values)
        self.assertEqual(response.status_code, 302)
        post = Post.objects.get(slug='publicacao-painel')
        self.assertEqual(self.client.get('/api/posts/').json()['results'][0]['title'], values['title'])
        values['title'] = 'História atualizada'
        self.assertEqual(self.client.post(f'/gestao/journal/post/{post.pk}/change/', values).status_code, 302)
        self.assertEqual(post.revisions.count(), 1)
        self.assertEqual(post.revisions.first().snapshot['title'], 'Publicação pelo painel')

    def test_verified_session_can_access_admin(self):
        device = TOTPDevice.objects.create(user=self.user, name='default', confirmed=True)
        self.client.force_login(self.user)
        session = self.client.session
        session[DEVICE_ID_SESSION_KEY] = device.persistent_id
        session.save()
        response = self.client.get('/gestao/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('no-store', response['Cache-Control'])

    def test_nonstaff_verified_user_has_no_admin_access(self):
        user = get_user_model().objects.create_user('visitor')
        device = TOTPDevice.objects.create(user=user, name='default')
        self.client.force_login(user)
        session = self.client.session
        session[DEVICE_ID_SESSION_KEY] = device.persistent_id
        session.save()
        self.assertEqual(self.client.get('/gestao/').status_code, 302)

    def test_login_requires_csrf(self):
        client = Client(enforce_csrf_checks=True)
        response = client.post(reverse('two_factor:login'), {'username': 'admin-test', 'password': 'wrong'})
        self.assertEqual(response.status_code, 403)

    def test_password_attempts_are_locked(self):
        request = RequestFactory().post('/account/login/')
        for _ in range(5):
            self.assertIsNone(authenticate(request=request, username='admin-test', password='wrong'))
        self.assertIsNone(authenticate(request=request, username='admin-test', password='Local-test-password-43!'))

    def test_editor_has_no_user_management_or_delete_permission(self):
        call_command('seed_content', verbosity=0)
        from django.contrib.auth.models import Group
        user = get_user_model().objects.create_user('editor', is_staff=True)
        user.groups.add(Group.objects.get(name='Editoras SDV'))
        self.assertTrue(user.has_perm('journal.add_post'))
        self.assertTrue(user.has_perm('journal.change_post'))
        self.assertFalse(user.has_perm('journal.delete_post'))
        self.assertFalse(user.has_perm('auth.add_user'))

@override_settings(ADMIN_REQUIRE_2FA=False)
class LocalPasswordAccessTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_superuser('local-editor', password='Local-test-password-43!')

    def test_password_login_opens_the_panel_without_enrollment(self):
        client = Client(enforce_csrf_checks=True)
        response = client.get('/gestao/login/')
        token = response.context['csrf_token']
        response = client.post('/gestao/login/', {
            'username': self.user.username, 'password': 'Local-test-password-43!',
            'csrfmiddlewaretoken': token, 'next': '/gestao/',
        }, follow=True)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.request['PATH_INFO'], '/gestao/')
        self.assertContains(response, 'Histórias que continuam circulando')
        self.assertIn('no-store', response['Cache-Control'])
        self.assertFalse(TOTPDevice.objects.filter(user=self.user).exists())

    def test_anonymous_and_nonstaff_users_cannot_access_the_panel(self):
        self.assertEqual(self.client.get('/gestao/').status_code, 302)
        visitor = get_user_model().objects.create_user('local-visitor')
        self.client.force_login(visitor)
        self.assertEqual(self.client.get('/gestao/').status_code, 302)

    def test_password_login_still_requires_csrf(self):
        client = Client(enforce_csrf_checks=True)
        response = client.post('/gestao/login/', {'username': self.user.username, 'password': 'Local-test-password-43!'})
        self.assertEqual(response.status_code, 403)

    def test_old_two_factor_links_follow_the_local_mode(self):
        self.client.force_login(self.user)
        for path in ['/account/login/', '/account/two_factor/setup/']:
            self.assertRedirects(self.client.get(path), '/gestao/')

    def test_reenabling_two_factor_blocks_password_only_session(self):
        self.client.force_login(self.user)
        self.assertEqual(self.client.get('/gestao/').status_code, 200)
        with override_settings(ADMIN_REQUIRE_2FA=True):
            self.assertEqual(self.client.get('/gestao/').status_code, 302)
            self.assertRedirects(
                self.client.get('/gestao/login/'), reverse('two_factor:setup'),
                fetch_redirect_response=False,
            )


class UploadTests(TestCase):
    def test_disguised_svg_is_rejected(self):
        upload = SimpleUploadedFile('photo.jpg', b'<svg onload="alert(1)"></svg>', content_type='image/jpeg')
        with self.assertRaises(ValidationError):
            validate_image(upload)

    def test_large_upload_is_rejected(self):
        upload = SimpleUploadedFile('photo.jpg', b'x' * (5 * 1024 * 1024 + 1))
        with self.assertRaises(ValidationError):
            validate_image(upload)

    def test_archive_image_does_not_accept_remote_or_traversal(self):
        for path in ['https://tracker.invalid/image.jpg', '/images/../secret', '//evil.invalid/x']:
            with self.assertRaises(ValidationError):
                validate_local_image(path)

    def test_image_is_reencoded_as_webp_without_exif(self):
        output = BytesIO()
        img = Image.new('RGB', (32, 32), 'pink')
        exif = img.getexif()
        exif[270] = 'Sensitive metadata'
        img.save(output, format='JPEG', exif=exif)
        upload = SimpleUploadedFile('image.jpg', output.getvalue(), content_type='image/jpeg')
        post = sample_post(image=upload, rights_confirmed=True)
        with Image.open(post.image) as saved:
            self.assertEqual(saved.format, 'WEBP')
            self.assertFalse(saved.getexif())

    def test_rights_confirmation_required_for_new_upload(self):
        output = BytesIO()
        Image.new('RGB', (16, 16)).save(output, 'PNG')
        post = Post(title='New', image=SimpleUploadedFile('photo.png', output.getvalue()))
        with self.assertRaises(ValidationError):
            post.clean()

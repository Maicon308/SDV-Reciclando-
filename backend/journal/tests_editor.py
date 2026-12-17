import json
from datetime import timedelta
from io import BytesIO

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, override_settings
from django.utils import timezone
from django_otp import DEVICE_ID_SESSION_KEY
from django_otp.plugins.otp_totp.models import TOTPDevice
from PIL import Image

from .models import EditorialImage, Post, PostRevision
from .tests import sample_post


def document(text='Uma história de transformação.'):
    return {'type': 'doc', 'content': [{'type': 'paragraph', 'content': [{'type': 'text', 'text': text, 'marks': [{'type': 'bold'}]}]}]}


def image_file():
    output = BytesIO()
    image = Image.new('RGB', (24, 24), 'pink')
    exif = image.getexif()
    exif[270] = 'Private metadata'
    image.save(output, 'JPEG', exif=exif)
    return SimpleUploadedFile('photo.jpg', output.getvalue(), content_type='image/jpeg')


@override_settings(ADMIN_REQUIRE_2FA=False)
class EditorApiTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user('writer-test', password='Isolated-test-pass-43!', is_staff=True)
        self.user.user_permissions.add(*Permission.objects.filter(content_type__app_label='journal', codename__in=['view_post', 'add_post', 'change_post']))
        self.client.force_login(self.user)

    def save(self, data, pk=None, **files):
        path = f'/api/editor/posts/{pk}/' if pk else '/api/editor/posts/'
        return self.client.post(path, {'data': json.dumps(data), **files})

    def complete(self, **overrides):
        return {'title': 'Dia de transformação', 'slug': '', 'excerpt': 'Nossa comunidade se encontra.',
                'category': 'Comunidade', 'body_document': document(), 'archive_image': '/images/mulheres-sdv.jpg',
                'image_alt': 'Mulheres da SDV', 'image_credit': 'SDV', 'status': 'published', **overrides}

    def test_real_csrf_login_and_logout(self):
        client = Client(enforce_csrf_checks=True)
        token = client.get('/api/editor/session/').json()['csrf_token']
        self.assertEqual(client.post('/api/editor/login/', {'username': self.user.username, 'password': 'Isolated-test-pass-43!'}).status_code, 403)
        response = client.post('/api/editor/login/', {'username': self.user.username, 'password': 'Isolated-test-pass-43!'}, HTTP_X_CSRFTOKEN=token)
        self.assertTrue(response.json()['authenticated'])
        self.assertTrue(response.json()['user']['can_create'])
        new_token = response.json()['csrf_token']
        self.assertEqual(client.post('/api/editor/posts/', {'data': '{}'}).status_code, 403)
        self.assertEqual(client.post('/api/editor/posts/', {'data': '{}'}, HTTP_X_CSRFTOKEN=new_token).status_code, 201)
        self.assertEqual(client.get('/api/editor/logout/').status_code, 405)
        self.assertEqual(client.post('/api/editor/logout/', HTTP_X_CSRFTOKEN=new_token).status_code, 200)
        self.assertEqual(client.get('/api/editor/posts/').status_code, 401)

    def test_password_attempts_are_rate_limited(self):
        client = Client()
        for _ in range(5):
            client.post('/api/editor/login/', {'username': self.user.username, 'password': 'wrong'})
        response = client.post('/api/editor/login/', {'username': self.user.username, 'password': 'Isolated-test-pass-43!'})
        self.assertEqual(response.status_code, 429)
        self.assertFalse(client.get('/api/editor/session/').json()['authenticated'])

    def test_anonymous_nonstaff_and_missing_permissions_are_denied(self):
        self.client.logout()
        self.assertEqual(self.client.get('/api/editor/posts/').status_code, 401)
        outsider = get_user_model().objects.create_user('outsider', is_staff=True)
        self.client.force_login(outsider)
        self.assertEqual(self.client.get('/api/editor/posts/').status_code, 403)
        outsider.is_staff = False
        outsider.is_superuser = True
        outsider.save()
        self.assertEqual(self.client.get('/api/editor/posts/').status_code, 403)

    def test_readonly_staff_cannot_mutate(self):
        self.user.user_permissions.remove(*Permission.objects.filter(codename__in=['add_post', 'change_post']))
        self.assertEqual(self.client.get('/api/editor/posts/').status_code, 200)
        post = sample_post()
        self.assertEqual(self.save({}, post.pk).status_code, 403)
        self.assertEqual(self.save({}).status_code, 403)
        self.assertEqual(self.client.post('/api/editor/images/').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/editor/posts/{post.pk}/').status_code, 405)

    @override_settings(ADMIN_REQUIRE_2FA=True)
    def test_two_factor_cannot_be_bypassed_by_private_api(self):
        self.assertTrue(self.client.get('/api/editor/session/').json()['requires_2fa'])
        self.assertEqual(self.client.get('/api/editor/posts/').status_code, 403)
        self.assertEqual(self.save({}).status_code, 403)
        self.assertEqual(self.client.post('/api/editor/images/').status_code, 403)
        device = TOTPDevice.objects.create(user=self.user, confirmed=True)
        session = self.client.session
        session[DEVICE_ID_SESSION_KEY] = device.persistent_id
        session.save()
        self.assertTrue(self.client.get('/api/editor/session/').json()['authenticated'])
        self.assertEqual(self.client.get('/api/editor/posts/').status_code, 200)

    def test_incomplete_draft_can_be_saved_but_not_published(self):
        response = self.save({})
        self.assertEqual(response.status_code, 201)
        payload = response.json()
        self.assertEqual(payload['status'], 'draft')
        self.assertEqual(self.client.get('/api/posts/').json()['count'], 0)
        response = self.save({'status': 'published', 'updated_at': payload['updated_at']}, payload['id'])
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Post.objects.get().status, 'draft')
        self.assertEqual(self.save({'image_alt': 'x' * 251}).status_code, 400)

    def test_publish_edit_revision_conflict_and_archive(self):
        response = self.save(self.complete())
        self.assertEqual(response.status_code, 201, response.content)
        first = response.json()
        public = self.client.get(f"/api/posts/{first['slug']}/").json()
        self.assertEqual(public['body_document'], document())
        self.assertEqual(public['body'], 'Uma história de transformação.')
        second = self.save({'title': 'História atualizada', 'updated_at': first['updated_at']}, first['id'])
        self.assertEqual(second.status_code, 200)
        self.assertEqual(PostRevision.objects.get().snapshot['title'], first['title'])
        conflict = self.save({'title': 'Edição antiga', 'updated_at': first['updated_at']}, first['id'])
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(Post.objects.get().title, 'História atualizada')
        archived = self.save({'status': 'archived', 'updated_at': second.json()['updated_at']}, first['id'])
        self.assertEqual(archived.status_code, 200)
        self.assertEqual(self.client.get(f"/api/posts/{first['slug']}/").status_code, 404)

    def test_scheduling_filters_and_unique_slug(self):
        first = self.save(self.complete(published_at=(timezone.now() + timedelta(days=2)).isoformat())).json()
        second = self.save(self.complete()).json()
        self.assertNotEqual(first['slug'], second['slug'])
        self.assertEqual(self.client.get('/api/posts/').json()['count'], 1)
        filtered = self.client.get('/api/editor/posts/?status=scheduled&q=transformação').json()
        self.assertEqual(filtered['total'], 1)
        self.assertEqual(filtered['counts']['published'], 1)
        self.assertEqual(filtered['counts']['scheduled'], 1)

    def test_unsafe_links_and_nodes_are_rejected_without_changes(self):
        for url in ['javascript:alert(1)', 'data:text/html,x', 'https://[bad', '//evil.invalid', 'https://user@evil.invalid']:
            doc = document()
            doc['content'][0]['content'][0]['marks'] = [{'type': 'link', 'attrs': {'href': url}}]
            self.assertEqual(self.save(self.complete(body_document=doc)).status_code, 400)
        for node in [{'type': 'iframe'}, {'type': 'image', 'attrs': {'src': 'https://tracker.invalid/x.jpg'}}, {'type': 'paragraph', 'content': [{'type': 'doc'}]}]:
            self.assertEqual(self.save(self.complete(body_document={'type': 'doc', 'content': [node]})).status_code, 400)
        self.assertEqual(Post.objects.count(), 0)

    def test_rich_text_is_escaped_data_and_unknown_attributes_are_removed(self):
        doc = document('<script>alert(1)</script>')
        doc['content'][0]['attrs'] = {'onclick': 'alert(1)'}
        response = self.save(self.complete(body_document=doc))
        self.assertEqual(response.status_code, 201)
        self.assertNotIn('onclick', json.dumps(response.json()['body_document']))
        # Content stays text for React to escape, never HTML.
        self.assertEqual(response.json()['body_document']['content'][0]['content'][0]['text'], '<script>alert(1)</script>')

    def test_inline_upload_normalizes_image_and_credits(self):
        invalid = self.client.post('/api/editor/images/', {'image': image_file(), 'alt': 'Foto', 'credit': 'SDV'})
        self.assertEqual(invalid.status_code, 400)
        response = self.client.post('/api/editor/images/', {'image': image_file(), 'alt': 'Nossa equipe', 'credit': 'Fotógrafa SDV', 'rights_confirmed': 'true'})
        self.assertEqual(response.status_code, 201, response.content)
        photo = EditorialImage.objects.get()
        with Image.open(photo.image) as img:
            self.assertEqual(img.format, 'WEBP')
            self.assertFalse(img.getexif())
        doc = document()
        doc['content'].append({'type': 'image', 'attrs': {**response.json(), 'title': 'Crédito adulterado', 'onerror': 'alert(1)'}})
        saved = self.save(self.complete(body_document=doc))
        self.assertEqual(saved.status_code, 201, saved.content)
        self.assertEqual(saved.json()['body_document']['content'][1]['attrs'], response.json())

    def test_cover_upload_and_forged_photo(self):
        forged = SimpleUploadedFile('fake.jpg', b'<svg onload="alert(1)"></svg>', content_type='image/jpeg')
        self.assertEqual(self.save(self.complete(rights_confirmed=True), image=forged).status_code, 400)
        response = self.save(self.complete(rights_confirmed=True), image=image_file())
        self.assertEqual(response.status_code, 201, response.content)
        self.assertTrue(response.json()['image'].startswith('/media/posts/'))
        self.assertEqual(self.save(self.complete(archive_image='/images/../secret')).status_code, 400)

    def test_private_responses_are_not_cached_or_indexed(self):
        for path in ['/api/editor/session/', '/api/editor/posts/']:
            response = self.client.get(path)
            self.assertEqual(response['Cache-Control'], 'no-store, private')
            self.assertEqual(response['X-Robots-Tag'], 'noindex, nofollow')

    def test_malformed_document_and_impossible_dates_return_validation_errors(self):
        self.assertEqual(self.save(self.complete(published_at='2030-02-31T10:00:00Z')).status_code, 400)
        self.assertEqual(self.save(self.complete(body_document={'type': 'doc', 'content': [{'type': []}]})).status_code, 400)

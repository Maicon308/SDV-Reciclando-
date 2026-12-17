from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.contrib.auth.views import LogoutView
from django.urls import include, path
from two_factor.urls import urlpatterns as tf_urls

from .admin import SDVAdminSite

from journal import views, editor_views

admin.site.__class__ = SDVAdminSite
admin.site.site_header = 'SDV Reciclando · Espaço das gurias'
admin.site.site_title = 'Gestão SDV'
admin.site.index_title = 'Histórias que continuam circulando'

urlpatterns = [
    path('api/editor/session/', editor_views.session),
    path('api/editor/login/', editor_views.sign_in),
    path('api/editor/logout/', editor_views.sign_out),
    path('api/editor/posts/', editor_views.publications),
    path('api/editor/posts/<int:pk>/', editor_views.publication),
    path('api/editor/images/', editor_views.upload_image),
    path('', include(tf_urls)),
    path('account/logout/', LogoutView.as_view(), name='logout'),
    path('gestao/', admin.site.urls),
    path('api/posts/', views.posts, name='posts'),
    path('api/posts/<slug:slug>/', views.post_detail, name='post-detail'),
    path('api/health/', views.health, name='health'),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

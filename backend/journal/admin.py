from django.contrib import admin
from django.forms.models import model_to_dict
from django.db import transaction

from .models import Post, PostRevision

@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ['title', 'category', 'status', 'published_at', 'author']
    list_filter = ['status', 'category']
    search_fields = ['title', 'excerpt', 'body']
    prepopulated_fields = {'slug': ('title',)}
    date_hierarchy = 'published_at'
    readonly_fields = ['author', 'created_at', 'updated_at']
    list_per_page = 25
    save_on_top = True
    fieldsets = [
        ('Sua história', {'fields': ('title', 'slug', 'category', 'excerpt', 'body')}),
        ('Fotografia', {'fields': ('image', 'archive_image', 'image_alt', 'image_credit', 'rights_confirmed')}),
        ('Fonte e referência', {'fields': ('source_name', 'source_url')}),
        ('Publicação', {'fields': ('status', 'published_at')}),
        ('Registro', {'fields': ('author', 'created_at', 'updated_at'), 'classes': ('collapse',)}),
    ]

    @transaction.atomic
    def save_model(self, request, obj, form, change):
        if change:
            old = Post.objects.select_for_update().get(pk=obj.pk)
            snapshot = model_to_dict(old, exclude=['image', 'author', 'published_at'])
            snapshot['image'] = old.image.name
            snapshot['published_at'] = old.published_at.isoformat()
            PostRevision.objects.create(post=old, editor=request.user, snapshot=snapshot)
        if not obj.author_id:
            obj.author = request.user
        if 'body' in form.changed_data:
            obj.body_document = {}
        super().save_model(request, obj, form, change)

    def has_delete_permission(self, request, obj=None):
        # Editors can archive a post. Only administrators can permanently delete.
        return request.user.is_superuser

@admin.register(PostRevision)
class PostRevisionAdmin(admin.ModelAdmin):
    list_display = ['post', 'editor', 'created_at']
    readonly_fields = ['post', 'editor', 'snapshot', 'created_at']
    def has_add_permission(self, request):
        return False
    def has_change_permission(self, request, obj=None):
        return False
    def has_delete_permission(self, request, obj=None):
        return False

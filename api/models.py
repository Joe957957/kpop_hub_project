from django.db import models
from django.db.models import Q, F

class User(models.Model):
    ROLE_CHOICES = [
        ('user', 'user'),
        ('admin', 'admin'),
    ]
    
    user_id = models.AutoField(primary_key=True)
    username = models.CharField(max_length=50, unique=True, null=False)
    email = models.CharField(max_length=100, unique=True, null=False)
    password_hash = models.CharField(max_length=255, null=False)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='user', null=False)

    class Meta:
        db_table = 'User'

    def __str__(self):
        return self.username


class Artist(models.Model):
    artist_id = models.AutoField(primary_key=True)
    stage_name = models.CharField(max_length=100, null=False)
    real_name = models.CharField(max_length=100, null=True, blank=True)
    birth_date = models.DateField(null=True, blank=True)
    agency = models.CharField(max_length=100, null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    is_active = models.BooleanField(default=True, null=False)
    source_id = models.CharField(max_length=50, unique=True, null=True, blank=True)
    instagram_handle = models.CharField(max_length=100, unique=True, null=True, blank=True) # 依據文件 P.25 ALTER TABLE 新增

    class Meta:
        db_table = 'Artist'
        constraints = [
            models.UniqueConstraint(fields=['stage_name', 'agency'], name='uq_artist_agency')
        ]

    def __str__(self):
        return self.stage_name


class Group(models.Model):
    group_id = models.AutoField(primary_key=True)
    group_name = models.CharField(max_length=100, null=False)
    agency = models.CharField(max_length=100, null=True, blank=True)
    debut_date = models.DateField(null=True, blank=True)
    description = models.TextField(null=True, blank=True)
    is_active = models.BooleanField(default=True, null=False)
    source_id = models.CharField(max_length=50, unique=True, null=True, blank=True)

    class Meta:
        db_table = 'Group'
        constraints = [
            models.UniqueConstraint(fields=['group_name', 'agency'], name='uq_group_agency')
        ]

    def __str__(self):
        return self.group_name


class ArtistGroup(models.Model):
    artist = models.ForeignKey(Artist, on_delete=models.CASCADE, db_column='artist_id')
    group = models.ForeignKey(Group, on_delete=models.CASCADE, db_column='group_id')
    join_date = models.DateField(null=False)
    leave_date = models.DateField(null=True, blank=True)
    role_in_group = models.CharField(max_length=50, null=True, blank=True)

    class Meta:
        db_table = 'Artist_Group'
        # Django 不原生支援複合主鍵，使用 unique_together 達到相同資料約束效果
        unique_together = (('artist', 'group', 'join_date'),)
        constraints = [
            models.CheckConstraint(
                check=Q(leave_date__isnull=True) | Q(leave_date__gte=F('join_date')),
                name='chk_dates'
            )
        ]


class FavoriteArtist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, db_column='user_id')
    artist = models.ForeignKey(Artist, on_delete=models.CASCADE, db_column='artist_id')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'Favorite_Artist'
        unique_together = (('user', 'artist'),)


class FavoriteGroup(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, db_column='user_id')
    group = models.ForeignKey(Group, on_delete=models.CASCADE, db_column='group_id')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'Favorite_Group'
        unique_together = (('user', 'group'),)


class Media(models.Model):
    MEDIA_TYPES = [('image', 'image'), ('video', 'video')]
    PLATFORM_CHOICES = [
        ('Instagram', 'Instagram'),
        ('Weverse', 'Weverse'),
        ('YouTube', 'YouTube'),
        ('Berriz', 'Berriz')
    ]

    media_id = models.AutoField(primary_key=True)
    artist = models.ForeignKey(Artist, on_delete=models.CASCADE, db_column='artist_id', null=True, blank=True)
    group = models.ForeignKey(Group, on_delete=models.CASCADE, db_column='group_id', null=True, blank=True)
    url = models.CharField(max_length=500, unique=True, null=False)
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPES, null=False)
    platform_source = models.CharField(max_length=20, choices=PLATFORM_CHOICES, null=False)
    title = models.CharField(max_length=255, null=True, blank=True)
    upload_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'Media'
        constraints = [
            # 確保 media_id 必須屬於一位藝人 或 一個團體，且不能同時屬於兩者
            models.CheckConstraint(
                check=(Q(artist__isnull=False) & Q(group__isnull=True)) | 
                      (Q(artist__isnull=True) & Q(group__isnull=False)),
                name='chk_media_owner'
            )
        ]


class AdminLog(models.Model):
    ACTION_CHOICES = [('C', 'C'), ('R', 'R'), ('U', 'U'), ('D', 'D')]

    log_id = models.AutoField(primary_key=True)
    admin = models.ForeignKey(User, on_delete=models.CASCADE, db_column='admin_id')
    action_type = models.CharField(max_length=1, choices=ACTION_CHOICES, null=False)
    target_table = models.CharField(max_length=50, null=False)
    target_id = models.IntegerField(null=False)
    old_value = models.TextField(null=True, blank=True)
    new_value = models.TextField(null=True, blank=True)
    action_time = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'Admin_Log'
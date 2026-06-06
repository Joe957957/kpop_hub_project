from rest_framework import serializers
from .models import Artist, Group, Media, FavoriteArtist, FavoriteGroup, AdminLog, ArtistGroup

class ArtistGroupNestedSerializer(serializers.ModelSerializer):
    group_name = serializers.CharField(source='group.group_name', read_only=True)
    group_id = serializers.IntegerField(source='group.group_id', read_only=True)

    class Meta:
        model = ArtistGroup
        fields = ['group_id', 'group_name', 'join_date', 'leave_date', 'role_in_group']

class ArtistSerializer(serializers.ModelSerializer):
    groups = ArtistGroupNestedSerializer(source='artistgroup_set', many=True, read_only=True)

    class Meta:
        model = Artist
        fields = '__all__'

class GroupMemberSerializer(serializers.ModelSerializer):
    stage_name = serializers.CharField(source='artist.stage_name', read_only=True)
    artist_id = serializers.IntegerField(source='artist.artist_id', read_only=True)

    class Meta:
        model = ArtistGroup
        fields = ['artist_id', 'stage_name', 'join_date', 'leave_date', 'role_in_group']

class GroupSerializer(serializers.ModelSerializer):
    members = GroupMemberSerializer(source='artistgroup_set', many=True, read_only=True)

    class Meta:
        model = Group
        fields = '__all__'

class MediaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Media
        fields = '__all__'

class FavoriteArtistSerializer(serializers.ModelSerializer):
    class Meta:
        model = FavoriteArtist
        fields = '__all__'

class FavoriteGroupSerializer(serializers.ModelSerializer):
    class Meta:
        model = FavoriteGroup
        fields = '__all__'

class AdminLogSerializer(serializers.ModelSerializer):
    admin_username = serializers.CharField(source='admin.username', read_only=True)

    class Meta:
        model = AdminLog
        fields = '__all__'
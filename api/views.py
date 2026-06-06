from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, generics
from rest_framework.pagination import PageNumberPagination
from django.db.models import Q
from django.shortcuts import get_object_or_404
from .models import Artist, Group, Media, FavoriteArtist, FavoriteGroup, AdminLog, User, ArtistGroup
from .serializers import (ArtistSerializer, GroupSerializer, MediaSerializer,
                          FavoriteArtistSerializer, FavoriteGroupSerializer,
                          AdminLogSerializer)
from scraper import scrape_artist_profile, scrape_media_posts

# ==========================================
# Pagination
# ==========================================
class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100

# ==========================================
# F1: 偶像與團體檢索系統 (UC-01)
# ==========================================
class ArtistListView(generics.ListAPIView):
    serializer_class = ArtistSerializer
    pagination_class = StandardResultsSetPagination

    def get_queryset(self):
        queryset = Artist.objects.all()
        keyword = self.request.query_params.get('keyword', None)
        if keyword:
            # PDF 核心目標1: 支援藝名、本名、經紀公司搜尋
            queryset = queryset.filter(
                Q(stage_name__icontains=keyword) |
                Q(real_name__icontains=keyword) |
                Q(agency__icontains=keyword)
            )
        return queryset

class ArtistDetailView(APIView):
    def get(self, request, id):
        artist = get_object_or_404(Artist, pk=id)
        serializer = ArtistSerializer(artist)
        return Response(serializer.data, status=status.HTTP_200_OK)

class GroupListView(generics.ListAPIView):
    serializer_class = GroupSerializer
    pagination_class = StandardResultsSetPagination

    def get_queryset(self):
        queryset = Group.objects.all()
        keyword = self.request.query_params.get('keyword', None)
        if keyword:
            queryset = queryset.filter(
                Q(group_name__icontains=keyword) |
                Q(agency__icontains=keyword)
            )
        return queryset

class GroupDetailView(APIView):
    def get(self, request, id):
        group = get_object_or_404(Group, pk=id)
        serializer = GroupSerializer(group)
        return Response(serializer.data, status=status.HTTP_200_OK)

# 藝人所屬所有團體歷史 (F1 延伸)
class ArtistGroupsView(APIView):
    def get(self, request, id):
        artist = get_object_or_404(Artist, pk=id)
        memberships = ArtistGroup.objects.filter(artist=artist).select_related('group')
        result = []
        for m in memberships:
            result.append({
                'group_id': m.group.group_id,
                'group_name': m.group.group_name,
                'agency': m.group.agency,
                'join_date': m.join_date,
                'leave_date': m.leave_date,
                'role_in_group': m.role_in_group,
                'is_current': m.leave_date is None,
            })
        return Response(result, status=status.HTTP_200_OK)

# 團體所有成員（含歷任） (F1 延伸)
class GroupMembersView(APIView):
    def get(self, request, id):
        group = get_object_or_404(Group, pk=id)
        memberships = ArtistGroup.objects.filter(group=group).select_related('artist')
        result = []
        for m in memberships:
            result.append({
                'artist_id': m.artist.artist_id,
                'stage_name': m.artist.stage_name,
                'real_name': m.artist.real_name,
                'join_date': m.join_date,
                'leave_date': m.leave_date,
                'role_in_group': m.role_in_group,
                'is_current': m.leave_date is None,
            })
        return Response(result, status=status.HTTP_200_OK)

# ==========================================
# F2: 多媒體資源視覺化 (UC-02)
# ==========================================
class ArtistMediaView(APIView):
    def get(self, request, id):
        media = Media.objects.filter(artist_id=id)
        serializer = MediaSerializer(media, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

class GroupMediaView(APIView):
    def get(self, request, id):
        media = Media.objects.filter(group_id=id)
        serializer = MediaSerializer(media, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

# ==========================================
# F3: 使用者個人收藏管理 (UC-03)
# ==========================================
class FavoriteArtistView(APIView):
    def get(self, request):
        user_id = request.query_params.get('user_id', 1)
        favs = FavoriteArtist.objects.filter(user_id=user_id).select_related('artist')
        result = []
        for fav in favs:
            data = ArtistSerializer(fav.artist).data
            data['favorited_at'] = fav.created_at
            result.append(data)
        return Response(result, status=status.HTTP_200_OK)

    def post(self, request):
        user_id = request.data.get('user_id')
        artist_id = request.data.get('artist_id')
        if not user_id or not artist_id:
            return Response({"error": "Missing user_id or artist_id"}, status=status.HTTP_400_BAD_REQUEST)
        user = get_object_or_404(User, pk=user_id)
        artist = get_object_or_404(Artist, pk=artist_id)
        fav, created = FavoriteArtist.objects.get_or_create(user=user, artist=artist)
        return Response({
            "message": "收藏成功" if created else "已在收藏名單中",
            "created_at": fav.created_at
        }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

class FavoriteArtistDetailView(APIView):
    def delete(self, request, id):
        user_id = request.data.get('user_id') or request.query_params.get('user_id')
        if not user_id:
            return Response({"error": "Missing user_id"}, status=status.HTTP_401_UNAUTHORIZED)
        fav = get_object_or_404(FavoriteArtist, user_id=user_id, artist_id=id)
        fav.delete()
        return Response({"message": "移除收藏成功"}, status=status.HTTP_204_NO_CONTENT)

class FavoriteGroupView(APIView):
    def get(self, request):
        user_id = request.query_params.get('user_id', 1)
        favs = FavoriteGroup.objects.filter(user_id=user_id).select_related('group')
        result = []
        for fav in favs:
            data = GroupSerializer(fav.group).data
            data['favorited_at'] = fav.created_at
            result.append(data)
        return Response(result, status=status.HTTP_200_OK)

    def post(self, request):
        user_id = request.data.get('user_id')
        group_id = request.data.get('group_id')
        if not user_id or not group_id:
            return Response({"error": "Missing user_id or group_id"}, status=status.HTTP_400_BAD_REQUEST)
        user = get_object_or_404(User, pk=user_id)
        group = get_object_or_404(Group, pk=group_id)
        fav, created = FavoriteGroup.objects.get_or_create(user=user, group=group)
        return Response({
            "message": "收藏成功" if created else "已在收藏名單中",
            "created_at": fav.created_at
        }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

class FavoriteGroupDetailView(APIView):
    def delete(self, request, id):
        user_id = request.data.get('user_id') or request.query_params.get('user_id')
        if not user_id:
            return Response({"error": "Missing user_id"}, status=status.HTTP_401_UNAUTHORIZED)
        fav = get_object_or_404(FavoriteGroup, user_id=user_id, group_id=id)
        fav.delete()
        return Response({"message": "移除收藏成功"}, status=status.HTTP_204_NO_CONTENT)

# ==========================================
# F4 & F5: 自動化採集控制後台與異動管理 (UC-04~07)
# ==========================================
class AdminScrapeArtistView(APIView):
    def post(self, request):
        ig_handle = request.data.get('ig_handle', '')
        stage_name = request.data.get('stage_name')
        agency = request.data.get('agency', '')
        if not stage_name:
            return Response({"error": "Missing stage_name"}, status=status.HTTP_400_BAD_REQUEST)
        artist = scrape_artist_profile(ig_handle, stage_name, agency)
        if artist:
            # UC-05 稽核日誌
            admin_user = User.objects.filter(role='admin').first()
            if admin_user:
                AdminLog.objects.create(admin=admin_user, action_type='C',
                    target_table='Artist', target_id=artist.artist_id,
                    new_value=f"Scraped: {artist.stage_name}")
            return Response({
                "message": "成功採集藝人資料",
                "artist_id": artist.artist_id,
                "stage_name": artist.stage_name
            }, status=status.HTTP_201_CREATED)
        else:
            return Response({"error": "採集失敗"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AdminScrapeGroupView(APIView):
    """F4.2: 採集 Group 資料"""
    def post(self, request):
        group_name = request.data.get('group_name')
        agency = request.data.get('agency', '')
        debut_date = request.data.get('debut_date', None)
        source_id = request.data.get('source_id', None)
        if not group_name:
            return Response({"error": "Missing group_name"}, status=status.HTTP_400_BAD_REQUEST)
        group, created = Group.objects.update_or_create(
            source_id=source_id or f"manual_{group_name}",
            defaults={'group_name': group_name, 'agency': agency, 'debut_date': debut_date}
        )
        admin_user = User.objects.filter(role='admin').first()
        if admin_user:
            AdminLog.objects.create(admin=admin_user, action_type='C' if created else 'U',
                target_table='Group', target_id=group.group_id,
                new_value=f"{'新增' if created else '更新'}: {group.group_name}")
        return Response({
            "message": "成功新增/更新團體資料" if created else "團體資料已更新",
            "group_id": group.group_id,
            "group_name": group.group_name
        }, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

class AdminScrapeMediaView(APIView):
    def post(self, request):
        artist_id = request.data.get('artist_id')
        if not artist_id:
            return Response({"error": "Missing artist_id"}, status=status.HTTP_400_BAD_REQUEST)
        artist = get_object_or_404(Artist, pk=artist_id)
        scrape_media_posts(artist)
        return Response({"message": "多媒體採集任務已執行", "artist_id": artist_id}, status=status.HTTP_200_OK)

class AdminMediaDetailView(APIView):
    """UC-05: 手動更正媒體 + 寫入 AdminLog"""
    def put(self, request, id):
        media = get_object_or_404(Media, pk=id)
        old_url = media.url
        serializer = MediaSerializer(media, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            admin_user = User.objects.filter(role='admin').first()
            if admin_user:
                AdminLog.objects.create(admin=admin_user, action_type='U',
                    target_table='Media', target_id=id,
                    old_value=f"url: {old_url}",
                    new_value=f"url: {serializer.data.get('url', old_url)}")
            return Response({"message": "媒體資料更新成功", "data": serializer.data}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, id):
        media = get_object_or_404(Media, pk=id)
        media_url = media.url
        media.delete()
        admin_user = User.objects.filter(role='admin').first()
        if admin_user:
            AdminLog.objects.create(admin=admin_user, action_type='D',
                target_table='Media', target_id=id,
                old_value=f"url: {media_url}")
        return Response({"message": "媒體資料已刪除", "log": "Action recorded in Admin_Log"}, status=status.HTTP_204_NO_CONTENT)

# UC-06: 後台手動新增藝人
class AdminArtistView(APIView):
    def get(self, request):
        artists = Artist.objects.all().order_by('-artist_id')[:50]
        serializer = ArtistSerializer(artists, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ArtistSerializer(data=request.data)
        if serializer.is_valid():
            artist = serializer.save()
            admin_user = User.objects.filter(role='admin').first()
            if admin_user:
                AdminLog.objects.create(admin=admin_user, action_type='C',
                    target_table='Artist', target_id=artist.artist_id,
                    new_value=f"手動新增: {artist.stage_name}")
            return Response({"message": "藝人新增成功", "artist_id": artist.artist_id}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class AdminArtistDetailView(APIView):
    """UC-06 延伸：刪除與更新特定藝人"""
    def delete(self, request, id):
        artist = get_object_or_404(Artist, pk=id)
        name = artist.stage_name
        artist.delete()
        admin_user = User.objects.filter(role='admin').first()
        if admin_user:
            AdminLog.objects.create(admin=admin_user, action_type='D',
                target_table='Artist', target_id=id,
                old_value=f"刪除藝人: {name}")
        return Response({"message": f"藝人 '{name}' 已刪除"}, status=status.HTTP_204_NO_CONTENT)

    def put(self, request, id):
        artist = get_object_or_404(Artist, pk=id)
        old_name = artist.stage_name
        serializer = ArtistSerializer(artist, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            admin_user = User.objects.filter(role='admin').first()
            if admin_user:
                AdminLog.objects.create(admin=admin_user, action_type='U',
                    target_table='Artist', target_id=id,
                    old_value=f"舊藝名: {old_name}",
                    new_value=f"新藝名: {serializer.data['stage_name']}")
            return Response({"message": "藝人更新成功", "data": serializer.data}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# UC-07: 後台手動新增多媒體
class AdminMediaCreateView(APIView):
    def post(self, request):
        serializer = MediaSerializer(data=request.data)
        if serializer.is_valid():
            media = serializer.save()
            admin_user = User.objects.filter(role='admin').first()
            if admin_user:
                AdminLog.objects.create(admin=admin_user, action_type='C',
                    target_table='Media', target_id=media.media_id,
                    new_value=f"手動新增: {media.url}")
            return Response({"message": "多媒體新增成功", "media_id": media.media_id}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# F5.3: 查詢 AdminLog
class AdminLogView(APIView):
    def get(self, request):
        logs = AdminLog.objects.all().order_by('-action_time')[:50]
        serializer = AdminLogSerializer(logs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

# ==========================================
# Authentication (Register & Login)
# ==========================================
from django.contrib.auth.hashers import make_password, check_password

class UserRegisterView(APIView):
    def post(self, request):
        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password')
        
        if not username or not email or not password:
            return Response({'error': '請提供完整註冊資訊'}, status=status.HTTP_400_BAD_REQUEST)
        
        if User.objects.filter(Q(username=username) | Q(email=email)).exists():
            return Response({'error': '帳號或信箱已被使用'}, status=status.HTTP_400_BAD_REQUEST)
            
        user = User.objects.create(
            username=username,
            email=email,
            password_hash=make_password(password),
            role='user'
        )
        return Response({'message': '註冊成功', 'user_id': user.user_id}, status=status.HTTP_201_CREATED)

class UserLoginView(APIView):
    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        
        if not username or not password:
            return Response({'error': '請提供帳號與密碼'}, status=status.HTTP_400_BAD_REQUEST)
            
        user = User.objects.filter(username=username).first()
        if user and check_password(password, user.password_hash):
            return Response({
                'message': '登入成功',
                'user_id': user.user_id,
                'username': user.username,
                'role': user.role
            }, status=status.HTTP_200_OK)
            
        # 為了相容 populate_db.py 預設寫死的明文 hash (如 hash_admin)，特別做個 fallback 檢查
        if user and user.password_hash == f"hash_{password}":
            return Response({
                'message': '登入成功 (Fallback)',
                'user_id': user.user_id,
                'username': user.username,
                'role': user.role
            }, status=status.HTTP_200_OK)
            
        return Response({'error': '帳號或密碼錯誤'}, status=status.HTTP_401_UNAUTHORIZED)
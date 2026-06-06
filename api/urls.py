from django.urls import path
from . import views

urlpatterns = [
    # F1: 偶像與團體檢索 (UC-01)
    path('artists/', views.ArtistListView.as_view(), name='artist-list'),
    path('artists/<int:id>/', views.ArtistDetailView.as_view(), name='artist-detail'),
    path('artists/<int:id>/groups/', views.ArtistGroupsView.as_view(), name='artist-groups'),  # 藝人歷史團體
    path('groups/', views.GroupListView.as_view(), name='group-list'),
    path('groups/<int:id>/', views.GroupDetailView.as_view(), name='group-detail'),
    path('groups/<int:id>/members/', views.GroupMembersView.as_view(), name='group-members'),  # 團體所有成員

    # F2: 多媒體資源 (UC-02)
    path('artists/<int:id>/media/', views.ArtistMediaView.as_view(), name='artist-media'),
    path('groups/<int:id>/media/', views.GroupMediaView.as_view(), name='group-media'),

    # F3: 收藏管理 (UC-03)
    path('favorites/artists/', views.FavoriteArtistView.as_view(), name='favorite-artist'),
    path('favorites/artists/<int:id>/', views.FavoriteArtistDetailView.as_view(), name='favorite-artist-detail'),
    path('favorites/groups/', views.FavoriteGroupView.as_view(), name='favorite-group'),
    path('favorites/groups/<int:id>/', views.FavoriteGroupDetailView.as_view(), name='favorite-group-detail'),

    # F4: 自動化採集後台 (UC-04)
    path('admin/scrape/artists/', views.AdminScrapeArtistView.as_view(), name='admin-scrape-artists'),
    path('admin/scrape/groups/', views.AdminScrapeGroupView.as_view(), name='admin-scrape-groups'),  # F4.2 新增
    path('admin/scrape/media/', views.AdminScrapeMediaView.as_view(), name='admin-scrape-media'),

    # F5: 數據異動管理 (UC-05)
    path('admin/media/<int:id>/', views.AdminMediaDetailView.as_view(), name='admin-media-detail'),
    path('admin/logs/', views.AdminLogView.as_view(), name='admin-logs'),  # F5.3 查詢日誌

    # UC-06: 手動新增藝人
    path('admin/artists/', views.AdminArtistView.as_view(), name='admin-artists'),
    path('admin/artists/<int:id>/', views.AdminArtistDetailView.as_view(), name='admin-artist-detail'),  # 刪除/更新特定藝人

    # UC-07: 手動新增多媒體
    path('admin/media/', views.AdminMediaCreateView.as_view(), name='admin-media-create'),

    # Authentication
    path('auth/register/', views.UserRegisterView.as_view(), name='auth-register'),
    path('auth/login/', views.UserLoginView.as_view(), name='auth-login'),
]
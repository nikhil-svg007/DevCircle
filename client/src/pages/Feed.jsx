import { useState, useEffect } from 'react';
import api from '../services/api';
import CreatePost from '../components/CreatePost';
import Post from '../components/Post';
import { useLocation } from 'react-router-dom';
import { getSocket } from '../services/socket';

const socket = getSocket();

const Feed = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const location = useLocation();
  const q = new URLSearchParams(location.search).get('q') || '';
  const limit = 10;

  useEffect(() => {
    let isCancelled = false;

    const fetchPosts = async () => {
      try {
        setLoading(true);
        setLoadingMore(false);

        const res = await api.get('/posts', {
          params: {
            page: 1,
            limit,
            ...(q ? { q } : {}),
          },
        });

        if (isCancelled) return;
        setPosts(res.data.posts);
        setHasMore(res.data.hasMore);
        setPage(1);
      } catch (error) {
        console.error('Error fetching posts', error);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    fetchPosts();
    return () => {
      isCancelled = true;
    };
  }, [q]);

  const handlePostCreated = (newPost) => {
    // If filtering by search query, only insert matching posts.
    if (q) {
      const matches = newPost?.text?.toLowerCase?.().includes(q.toLowerCase());
      if (!matches) return;
    }
    setPosts((prev) => [newPost, ...prev]);
  };

  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) => prev.map((p) => (p._id === updatedPost._id ? updatedPost : p)));
  };

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);

      const nextPage = page + 1;
      const res = await api.get('/posts', {
        params: {
          page: nextPage,
          limit,
          ...(q ? { q } : {}),
        },
      });

      setPosts((prev) => [...prev, ...res.data.posts]);
      setHasMore(res.data.hasMore);
      setPage(nextPage);
    } catch (error) {
      console.error('Error loading more posts', error);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <CreatePost onPostCreated={handlePostCreated} />

      {loading ? (
        // Skeleton Loaders
        [1, 2, 3].map(i => (
          <div key={i} className="bg-slate-800 rounded-xl p-4 border border-slate-700 shadow-sm animate-pulse mb-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-slate-700 rounded-full"></div>
              <div className="space-y-2">
                <div className="h-4 bg-slate-700 rounded w-24"></div>
                <div className="h-3 bg-slate-700 rounded w-16"></div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-4 bg-slate-700 rounded w-full"></div>
              <div className="h-4 bg-slate-700 rounded w-5/6"></div>
              <div className="h-4 bg-slate-700 rounded w-4/6"></div>
            </div>
          </div>
        ))
      ) : posts.length === 0 ? (
        <div className="text-center py-10 text-slate-400">
          No posts yet. Be the first to share something!
        </div>
      ) : (
        posts.map((post) => (
          <Post
            key={`${post._id}_${post.updatedAt || ''}`}
            post={post}
            socket={socket}
            onPostUpdated={handlePostUpdated}
            onPostDeleted={handlePostDeleted}
          />
        ))
      )}

      {posts.length > 0 && hasMore && (
        <div className="flex justify-center pb-4">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="bg-slate-700 hover:bg-slate-600 disabled:bg-slate-700/60 text-white font-medium py-2 px-6 rounded-lg transition"
          >
            {loadingMore ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
    </div>
  );
};

export default Feed;

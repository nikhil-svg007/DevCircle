import { useState, useContext } from 'react';
import { ThumbsUp, MessageSquare, Share2, Trash2, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import moment from 'moment';
import ReactMarkdown from 'react-markdown';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const Post = ({ post, socket, onPostUpdated, onPostDeleted }) => {
  const { user } = useContext(AuthContext);
  const [upvotes, setUpvotes] = useState(post.upvotes || []);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [newComment, setNewComment] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || '');
  const [editTags, setEditTags] = useState((post.tags || []).join(', '));
  const [editImage, setEditImage] = useState(post.image || '');

  const canEdit = user?._id && post?.user?._id && String(post.user._id) === String(user._id);

  const isUpvoted = upvotes.some((id) => String(id) === String(user?._id));

  const handleUpvote = async () => {
    try {
      const res = await api.put(`/posts/${post._id}/upvote`);
      setUpvotes(res.data);
      
      // Emit socket event if we just upvoted (not removed upvote)
      if (
        !isUpvoted &&
        socket &&
        String(post.user._id) !== String(user._id)
      ) {
        socket.emit('like_post', { username: user.username, postOwnerId: post.user._id });
      }
    } catch (err) {
      console.error('Failed to upvote', err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const res = await api.post(`/posts/${post._id}/comments`, { text: newComment });
      setComments(res.data);
      setNewComment('');

      // Notify post owner (only for comments on other people's posts).
      if (socket && user && post.user._id !== user._id) {
        socket.emit('comment_post', {
          username: user.username,
          postOwnerId: post.user._id,
        });
      }
    } catch (err) {
      console.error('Failed to add comment', err);
    }
  };

  const handleUpvoteComment = async (commentId) => {
    try {
      const res = await api.put(`/posts/${post._id}/comments/${commentId}/upvote`);
      setComments(res.data);
    } catch (err) {
      console.error('Failed to upvote comment', err);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      const res = await api.delete(`/posts/${post._id}/comments/${commentId}`);
      setComments(res.data);
    } catch (err) {
      console.error('Failed to delete comment', err);
    }
  };

  const handleDeletePost = async () => {
    try {
      await api.delete(`/posts/${post._id}`);
      onPostDeleted?.(post._id);
    } catch (err) {
      console.error('Failed to delete post', err);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      const tags = editTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const normalizedImage = editImage === '' ? null : editImage;
      const payload = {
        text: editText,
        image: normalizedImage,
        tags,
      };

      const res = await api.put(`/posts/${post._id}`, payload);
      onPostUpdated?.(res.data);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to edit post', err);
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl p-4 md:p-6 border border-slate-700 shadow-sm transition hover:border-slate-600 mb-6">
      <div className="flex items-center space-x-3 mb-4">
        <Link to={`/profile/${post.user.username}`}>
          <img 
            src={post.user.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg"} 
            alt="Avatar" 
            className="w-12 h-12 rounded-full border border-slate-600 hover:border-blue-500 transition"
          />
        </Link>
        <div>
          <Link to={`/profile/${post.user.username}`} className="font-semibold text-slate-100 hover:text-blue-400 transition">
            {post.user.username}
          </Link>
          <div className="text-xs text-slate-400">{moment(post.createdAt).fromNow()}</div>
        </div>
      </div>

      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="space-y-3 mb-4">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none resize-none min-h-[90px]"
          />
          <input
            type="text"
            value={editTags}
            onChange={(e) => setEditTags(e.target.value)}
            placeholder="Tags (comma separated)"
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-slate-300 focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            value={editImage}
            onChange={(e) => setEditImage(e.target.value)}
            placeholder="Image URL (optional)"
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-slate-300 focus:outline-none focus:border-blue-500"
          />
          <div className="flex items-center gap-3">
            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition">
              Save
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 px-4 rounded-lg transition"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="prose prose-invert max-w-none mb-4">
          <ReactMarkdown>{post.text}</ReactMarkdown>
        </div>
      )}

      {!isEditing && post.image && (
        <div className="mb-4 rounded-lg overflow-hidden border border-slate-700">
          <img src={post.image} alt="Post content" className="w-full h-auto object-cover max-h-96" />
        </div>
      )}

      {!isEditing && post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {post.tags.map((tag, i) => (
            <span key={i} className="text-xs text-blue-400 bg-blue-900/30 px-2 py-1 rounded-md">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center space-x-6 border-t border-slate-700 pt-4 mt-2">
        <button 
          onClick={handleUpvote} 
          className={`flex items-center space-x-2 transition ${isUpvoted ? 'text-blue-500' : 'text-slate-400 hover:text-blue-400'}`}
        >
          <ThumbsUp size={18} className={isUpvoted ? "fill-current" : ""} />
          <span>{upvotes.length}</span>
        </button>
        <button 
          onClick={() => setShowComments(!showComments)}
          className="flex items-center space-x-2 text-slate-400 hover:text-blue-400 transition"
        >
          <MessageSquare size={18} />
          <span>{comments.length}</span>
        </button>
        <button className="flex items-center space-x-2 text-slate-400 hover:text-blue-400 transition ml-auto">
          <Share2 size={18} />
        </button>

        {canEdit && !isEditing && (
          <div className="flex items-center gap-2 ml-2">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-2 text-slate-300 hover:text-white transition"
            >
              <Pencil size={16} />
              Edit
            </button>
            <button
              type="button"
              onClick={handleDeletePost}
              className="flex items-center gap-2 text-red-400 hover:text-red-300 transition"
            >
              <Trash2 size={16} />
              Delete
            </button>
          </div>
        )}
      </div>

      {showComments && (
        <div className="mt-4 pt-4 border-t border-slate-700 space-y-4">
          <form onSubmit={handleAddComment} className="flex items-center space-x-3">
            <input 
              type="text" 
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..." 
              className="flex-1 bg-slate-900 border border-slate-700 rounded-full px-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
            />
            <button 
              type="submit" 
              disabled={!newComment.trim()}
              className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white rounded-full px-4 py-2 text-sm transition"
            >
              Reply
            </button>
          </form>

          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment._id || comment.text} className="flex space-x-3">
                <img 
                  src={comment.user.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg"} 
                  alt="Avatar" 
                  className="w-8 h-8 rounded-full"
                />
                <div className="bg-slate-900 rounded-lg p-3 flex-1 border border-slate-700/50">
                  <div className="font-semibold text-sm text-slate-300">{comment.user.username}</div>
                  <div className="text-sm text-slate-400 mt-1">{comment.text}</div>

                  <div className="flex items-center gap-3 mt-3">
                    <button
                      type="button"
                      onClick={() => handleUpvoteComment(comment._id)}
                      disabled={!comment._id}
                      className={`text-sm transition ${
                        comment.upvotes?.some((id) => String(id) === String(user?._id))
                          ? 'text-blue-500'
                          : 'text-slate-400 hover:text-blue-400'
                      }`}
                    >
                      <ThumbsUp size={14} className="inline mr-1" />
                      {comment.upvotes?.length || 0}
                    </button>

                    {user?._id &&
                      comment?._id &&
                      comment?.user?._id &&
                      (String(comment.user._id) === String(user._id) || String(post.user._id) === String(user._id)) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment._id)}
                        className="text-sm text-red-400 hover:text-red-300 transition ml-auto"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Post;

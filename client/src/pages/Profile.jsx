import { useState, useEffect, useContext } from 'react';
import { useParams } from 'react-router-dom';
import { Users, Calendar, Code, Globe } from 'lucide-react';
import moment from 'moment';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import Post from '../components/Post';
import { getSocket } from '../services/socket';

const Profile = () => {
  const { username } = useParams();
  const { user: currentUser } = useContext(AuthContext);
  const socket = getSocket();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [bioInput, setBioInput] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [githubUrlInput, setGithubUrlInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const fetchUsername = username || currentUser?.username;
        if (!fetchUsername) return;

        const res = await api.get(`/users/${fetchUsername}`);
        setProfile(res.data.user);
        setPosts(res.data.posts);
        setFollowerCount(res.data.user.followers.length);
        setIsFollowing(
          res.data.user.followers.some((id) => String(id) === String(currentUser?._id))
        );
      } catch (error) {
        console.error('Error fetching profile', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [username, currentUser]);

  const openEditProfile = () => {
    if (!profile) return;
    setBioInput(profile.bio || '');
    setSkillsInput((profile.skills || []).join(', '));
    setGithubUrlInput(profile.githubUrl || '');
    setAvatarInput(profile.avatar || '');
    setIsEditingProfile(true);
  };

  const handleFollow = async () => {
    try {
      await api.put(`/users/${profile._id}/follow`);
      setIsFollowing(!isFollowing);
      setFollowerCount(isFollowing ? followerCount - 1 : followerCount + 1);
    } catch (err) {
      console.error('Follow failed', err);
    }
  };

  if (loading) {
    return <div className="text-center text-slate-400 py-10">Loading Profile...</div>;
  }

  if (!profile) {
    return <div className="text-center text-slate-400 py-10">User not found.</div>;
  }

  const isOwnProfile = currentUser?._id === profile._id;

  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) => prev.map((p) => (p._id === updatedPost._id ? updatedPost : p)));
  };

  const handlePostDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/users/me', {
        bio: bioInput,
        skills: skillsInput,
        githubUrl: githubUrlInput,
        avatar: avatarInput,
      });

      setProfile(res.data);
      setIsEditingProfile(false);
      setFollowerCount(res.data.followers?.length || 0);
      setIsFollowing(
        res.data.followers?.some((id) => String(id) === String(currentUser?._id)) || false
      );
    } catch (err) {
      console.error('Save profile failed', err);
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Profile Header */}
      <div className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 shadow-sm mb-6">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
          <img 
            src={profile.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg"} 
            alt="Avatar" 
            className="w-24 h-24 rounded-full border-4 border-slate-800 absolute -bottom-12 left-6 object-cover bg-white"
          />
        </div>
        
        <div className="pt-14 p-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{profile.username}</h1>
            <p className="text-slate-400 text-sm mb-4">{profile.bio || "No bio provided yet."}</p>
            
            <div className="flex flex-wrap gap-4 text-sm text-slate-400">
              <div className="flex items-center space-x-1">
                <Calendar size={16} />
                <span>Joined {moment(profile.createdAt).format('MMMM YYYY')}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Users size={16} />
                <span className="text-slate-200 font-medium">{followerCount}</span>
                <span>Followers</span>
              </div>
              <div className="flex items-center space-x-1">
                <span className="text-slate-200 font-medium">{profile.following?.length || 0}</span>
                <span>Following</span>
              </div>
              {profile.githubUrl && (
                <a href={profile.githubUrl} target="_blank" rel="noreferrer" className="flex items-center space-x-1 text-blue-400 hover:underline">
                  <Globe size={16} />
                  <span>GitHub</span>
                </a>
              )}
            </div>
          </div>
          
          {!isOwnProfile && (
            <button 
              onClick={handleFollow}
              className={`px-6 py-2 rounded-lg font-medium transition ${
                isFollowing 
                ? 'bg-slate-700 text-white hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/50 border border-transparent' 
                : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isFollowing ? 'Unfollow' : 'Follow'}
            </button>
          )}
          {isOwnProfile && (
            <button
              onClick={openEditProfile}
              className="px-6 py-2 rounded-lg font-medium bg-slate-700 text-white hover:bg-slate-600 transition"
            >
              Edit Profile
            </button>
          )}
        </div>
      </div>

      {isOwnProfile && isEditingProfile && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-sm p-6 mb-6">
          <h2 className="text-xl font-bold text-slate-200 mb-4">Update Profile</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Bio</label>
              <textarea
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none resize-none min-h-[90px]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Skills (comma separated)</label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">GitHub URL</label>
              <input
                type="text"
                value={githubUrlInput}
                onChange={(e) => setGithubUrlInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Avatar URL</label>
              <input
                type="text"
                value={avatarInput}
                onChange={(e) => setAvatarInput(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-lg transition"
              >
                {savingProfile ? 'Saving...' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 px-4 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Sidebar (Skills & Info) */}
        <div className="space-y-6">
          <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-sm">
            <h3 className="font-semibold text-lg text-slate-200 flex items-center mb-4">
              <Code size={18} className="mr-2 text-blue-500" />
              Skills & Tech Stack
            </h3>
            {profile.skills && profile.skills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, index) => (
                  <span key={index} className="px-3 py-1 bg-slate-900 border border-slate-700 text-blue-400 text-xs rounded-full">
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">No skills added yet.</p>
            )}
          </div>
        </div>

        {/* Right Side (User's Posts) */}
        <div className="md:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-slate-200 border-b border-slate-700 pb-2">
            Activity
          </h2>
          {posts.length === 0 ? (
            <div className="bg-slate-800 rounded-xl p-8 border border-slate-700 shadow-sm text-center">
              <p className="text-slate-400">This user hasn't posted anything yet.</p>
            </div>
          ) : (
            posts.map(post => (
              <Post
                key={`${post._id}_${post.updatedAt || ''}`}
                post={post}
                socket={socket}
                onPostUpdated={handlePostUpdated}
                onPostDeleted={handlePostDeleted}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;

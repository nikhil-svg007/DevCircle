import { useState, useContext } from 'react';
import { Image, X } from 'lucide-react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const CreatePost = ({ onPostCreated }) => {
  const { user } = useContext(AuthContext);
  const [text, setText] = useState('');
  const [tags, setTags] = useState('');
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await api.post('/upload', formData);
      setImage(res.data.url);
    } catch (err) {
      console.error('Image upload failed', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    try {
      const postTags = tags.split(',').map(tag => tag.trim()).filter(tag => tag);
      const res = await api.post('/posts', { text, tags: postTags, image });
      onPostCreated(res.data);
      setText('');
      setTags('');
      setImage('');
    } catch (err) {
      console.error('Failed to create post', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 shadow-sm mb-6">
      <div className="flex items-start space-x-4">
        <img 
          src={user?.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg"} 
          alt="Avatar" 
          className="w-10 h-10 rounded-full border border-slate-600"
        />
        <form onSubmit={handleSubmit} className="flex-1 space-y-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share what you are working on, ask a question, or post a code snippet (Markdown supported)..."
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-slate-200 focus:ring-2 focus:ring-blue-500 outline-none resize-none min-h-[100px]"
          />
          
          {image && (
            <div className="relative inline-block">
              <img src={image} alt="Upload preview" className="rounded-lg max-h-48" />
              <button 
                type="button" 
                onClick={() => setImage('')} 
                className="absolute top-2 right-2 bg-slate-900/70 p-1 rounded-full hover:bg-red-500 text-white transition"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <input 
              type="text" 
              placeholder="Tags (comma separated, e.g. React, API)" 
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full sm:w-1/2 bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-slate-300 focus:outline-none focus:border-blue-500"
            />
            
            <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
              <label className="cursor-pointer text-slate-400 hover:text-blue-500 transition flex items-center space-x-1">
                <Image size={20} />
                <span className="text-sm">Image</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleImageUpload}
                  disabled={loading}
                />
              </label>
              
              <button 
                type="submit" 
                disabled={loading || !text.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 disabled:cursor-not-allowed text-white font-medium py-2 px-6 rounded-lg transition"
              >
                {loading ? 'Posting...' : 'Post'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePost;

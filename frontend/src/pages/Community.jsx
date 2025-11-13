import { useState, useEffect } from 'react';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Plus, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

export const Community = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newPost, setNewPost] = useState({ title: '', content: '' });

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`${API}/posts`);
      setPosts(response.data);
    } catch (error) {
      toast.error('Failed to load posts');
    }
  };

  const createPost = async () => {
    if (!user) {
      toast.error('Please sign in to create posts');
      return;
    }

    if (!newPost.title.trim() || !newPost.content.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      await axios.post(`${API}/posts`, newPost, { withCredentials: true });
      toast.success('Post created successfully!');
      setNewPost({ title: '', content: '' });
      setDialogOpen(false);
      fetchPosts();
    } catch (error) {
      toast.error('Failed to create post');
    }
  };

  return (
    <div className="section" data-testid="community-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="section-title" style={{ textAlign: 'left', marginBottom: '0.5rem' }} data-testid="community-title">Community</h1>
          <p style={{ color: '#718096', fontSize: '1.125rem' }}>Share your experiences and discover new AI tools</p>
        </div>
        
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-primary" data-testid="create-post-button">
              <Plus size={20} style={{ marginRight: '0.5rem' }} />
              Create Post
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="create-post-dialog">
            <DialogHeader>
              <DialogTitle>Create a New Post</DialogTitle>
            </DialogHeader>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#2d3748' }}>Title</label>
                <Input
                  data-testid="post-title-input"
                  placeholder="Post title..."
                  value={newPost.title}
                  onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600', color: '#2d3748' }}>Content</label>
                <Textarea
                  data-testid="post-content-input"
                  placeholder="Share your thoughts, recommendations, or questions..."
                  value={newPost.content}
                  onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                  rows={6}
                />
              </div>
              <Button onClick={createPost} className="btn-primary" data-testid="submit-post-button">
                Publish Post
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Posts */}
      <div className="posts-grid">
        {posts.map((post) => (
          <div key={post.id} className="post-card" data-testid={`post-card-${post.id}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #ff6b9d 0%, #c06c84 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: '600'
              }}>
                {post.user_name?.charAt(0) || 'U'}
              </div>
              <div>
                <div style={{ fontWeight: '600', color: '#2d3748' }} data-testid={`post-author-${post.id}`}>{post.user_name || 'Anonymous'}</div>
                <div style={{ fontSize: '0.875rem', color: '#a0aec0' }} data-testid={`post-date-${post.id}`}>
                  {format(new Date(post.created_at), 'MMM d, yyyy')}
                </div>
              </div>
            </div>
            
            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#2d3748', marginBottom: '0.75rem' }} data-testid={`post-title-${post.id}`}>
              {post.title}
            </h3>
            <p style={{ color: '#4a5568', lineHeight: '1.6', whiteSpace: 'pre-wrap' }} data-testid={`post-content-${post.id}`}>
              {post.content}
            </p>
          </div>
        ))}
      </div>

      {posts.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#a0aec0' }} data-testid="no-posts-message">
          <MessageSquare size={64} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
          <p style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>No posts yet</p>
          <p>Be the first to share something with the community!</p>
        </div>
      )}
    </div>
  );
};
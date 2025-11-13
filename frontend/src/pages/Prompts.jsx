import { useState, useEffect } from 'react';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Copy, Check, Heart } from 'lucide-react';
import { toast } from 'sonner';

export const Prompts = () => {
  const { user } = useAuth();
  const [prompts, setPrompts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [favourites, setFavourites] = useState(new Set());

  useEffect(() => {
    fetchCategories();
    if (user) {
      fetchFavourites();
    }
  }, [user]);

  useEffect(() => {
    fetchPrompts();
  }, [selectedCategory]);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      toast.error('Failed to load categories');
    }
  };

  const fetchPrompts = async () => {
    try {
      const params = selectedCategory ? `?category=${encodeURIComponent(selectedCategory)}` : '';
      const response = await axios.get(`${API}/prompts${params}`);
      setPrompts(response.data);
    } catch (error) {
      toast.error('Failed to load prompts');
    }
  };

  const fetchFavourites = async () => {
    try {
      const response = await axios.get(`${API}/favourites/prompts`, { withCredentials: true });
      setFavourites(new Set(response.data.map(p => p.id)));
    } catch (error) {
      // User not authenticated
    }
  };

  const copyPrompt = (prompt) => {
    navigator.clipboard.writeText(prompt.description);
    setCopiedId(prompt.id);
    toast.success('Prompt copied to clipboard!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleFavourite = async (promptId) => {
    if (!user) {
      toast.error('Please sign in to save favourites');
      return;
    }

    try {
      if (favourites.has(promptId)) {
        await axios.delete(`${API}/favourites/prompts/${promptId}`, { withCredentials: true });
        setFavourites(prev => {
          const newSet = new Set(prev);
          newSet.delete(promptId);
          return newSet;
        });
        toast.success('Removed from favourites');
      } else {
        await axios.post(`${API}/favourites/prompts`, { item_id: promptId }, { withCredentials: true });
        setFavourites(prev => new Set([...prev, promptId]));
        toast.success('Added to favourites');
      }
    } catch (error) {
      toast.error('Failed to update favourites');
    }
  };

  return (
    <div className="section" data-testid="prompts-page">
      <h1 className="section-title" data-testid="prompts-title">AI Prompts Collection</h1>
      <p className="section-subtitle">Curated prompts to get the best results from AI tools</p>

      {/* Filter */}
      <div style={{ maxWidth: '400px', margin: '0 auto 3rem' }}>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger data-testid="prompts-category-filter">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="prompts-category-all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.name} data-testid={`prompts-category-${cat.id}`}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Prompts Grid */}
      <div className="prompts-grid">
        {prompts.map((prompt) => (
          <div key={prompt.id} className="prompt-card" data-testid={`prompt-card-${prompt.id}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#2d3748', marginBottom: '0.5rem' }} data-testid={`prompt-title-${prompt.id}`}>
                  {prompt.title}
                </h3>
                <span style={{
                  display: 'inline-block',
                  padding: '0.25rem 0.75rem',
                  background: 'linear-gradient(135deg, rgba(255, 107, 157, 0.2) 0%, rgba(192, 108, 132, 0.2) 100%)',
                  color: '#c06c84',
                  borderRadius: '50px',
                  fontSize: '0.875rem',
                  fontWeight: '600'
                }} data-testid={`prompt-category-${prompt.id}`}>
                  {prompt.category}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => toggleFavourite(prompt.id)}
                data-testid={`prompt-favourite-${prompt.id}`}
              >
                <Heart size={20} fill={favourites.has(prompt.id) ? '#ff6b9d' : 'none'} style={{ color: favourites.has(prompt.id) ? '#ff6b9d' : '#a0aec0' }} />
              </Button>
            </div>
            
            <p style={{ color: '#4a5568', lineHeight: '1.6', marginBottom: '1.5rem', whiteSpace: 'pre-wrap' }} data-testid={`prompt-description-${prompt.id}`}>
              {prompt.description}
            </p>
            
            <Button
              onClick={() => copyPrompt(prompt)}
              className={copiedId === prompt.id ? 'copied' : ''}
              style={{
                width: '100%',
                background: copiedId === prompt.id ? 'linear-gradient(135deg, #6bcf7f 0%, #4da664 100%)' : 'linear-gradient(135deg, #ff6b9d 0%, #c06c84 100%)',
                color: 'white',
                transition: 'background 0.3s'
              }}
              data-testid={`prompt-copy-${prompt.id}`}
            >
              {copiedId === prompt.id ? (
                <>
                  <Check size={18} style={{ marginRight: '0.5rem' }} />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={18} style={{ marginRight: '0.5rem' }} />
                  Copy Prompt
                </>
              )}
            </Button>
          </div>
        ))}
      </div>

      {prompts.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#a0aec0' }} data-testid="no-prompts-message">
          <p style={{ fontSize: '1.25rem' }}>No prompts found</p>
        </div>
      )}
    </div>
  );
};
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Star, Copy, Check, Heart } from 'lucide-react';
import { toast } from 'sonner';

export const Favourites = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [favouriteTools, setFavouriteTools] = useState([]);
  const [favouritePrompts, setFavouritePrompts] = useState([]);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    fetchFavourites();
  }, [user]);

  const fetchFavourites = async () => {
    try {
      const [toolsRes, promptsRes] = await Promise.all([
        axios.get(`${API}/favourites/tools`, { withCredentials: true }),
        axios.get(`${API}/favourites/prompts`, { withCredentials: true })
      ]);
      setFavouriteTools(toolsRes.data);
      setFavouritePrompts(promptsRes.data);
    } catch (error) {
      toast.error('Failed to load favourites');
    }
  };

  const removeTool = async (toolId) => {
    try {
      await axios.delete(`${API}/favourites/tools/${toolId}`, { withCredentials: true });
      setFavouriteTools(prev => prev.filter(t => t.id !== toolId));
      toast.success('Removed from favourites');
    } catch (error) {
      toast.error('Failed to remove');
    }
  };

  const removePrompt = async (promptId) => {
    try {
      await axios.delete(`${API}/favourites/prompts/${promptId}`, { withCredentials: true });
      setFavouritePrompts(prev => prev.filter(p => p.id !== promptId));
      toast.success('Removed from favourites');
    } catch (error) {
      toast.error('Failed to remove');
    }
  };

  const copyPrompt = (prompt) => {
    navigator.clipboard.writeText(prompt.description);
    setCopiedId(prompt.id);
    toast.success('Prompt copied!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getPricingClass = (pricing) => {
    const map = {
      'Free': 'pricing-free',
      'Freemium': 'pricing-freemium',
      'Paid': 'pricing-paid',
      'Subscription': 'pricing-subscription'
    };
    return map[pricing] || 'pricing-paid';
  };

  return (
    <div className="section" data-testid="favourites-page">
      <h1 className="section-title" data-testid="favourites-title">My Favourites</h1>
      <p className="section-subtitle">Your saved tools and prompts</p>

      <Tabs defaultValue="tools" style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <TabsList style={{ display: 'grid', width: '100%', gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: '2rem' }}>
          <TabsTrigger value="tools" data-testid="favourites-tools-tab">Tools ({favouriteTools.length})</TabsTrigger>
          <TabsTrigger value="prompts" data-testid="favourites-prompts-tab">Prompts ({favouritePrompts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="tools" data-testid="favourites-tools-content">
          {favouriteTools.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#a0aec0' }} data-testid="no-favourite-tools">
              <Heart size={64} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
              <p style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>No favourite tools yet</p>
              <p style={{ marginBottom: '1rem' }}>Start exploring and save your favourite tools</p>
              <Button onClick={() => navigate('/tools')} className="btn-primary">
                Browse Tools
              </Button>
            </div>
          ) : (
            <div className="tools-grid">
              {favouriteTools.map((tool) => (
                <div key={tool.id} className="tool-card" data-testid={`favourite-tool-${tool.id}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    <img src={tool.logo_url} alt={tool.name} className="tool-logo" />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#2d3748', marginBottom: '0.25rem' }}>
                        {tool.name}
                      </h3>
                      <span className={`pricing-badge ${getPricingClass(tool.pricing_model)}`}>
                        {tool.pricing_model}
                      </span>
                    </div>
                  </div>
                  <p style={{ color: '#718096', marginBottom: '1rem', lineHeight: '1.6' }}>
                    {tool.description.slice(0, 120)}...
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Button
                      onClick={() => navigate(`/tools/${tool.id}`)}
                      className="btn-primary"
                      style={{ flex: 1 }}
                      data-testid={`view-tool-${tool.id}`}
                    >
                      View Details
                    </Button>
                    <Button
                      onClick={() => removeTool(tool.id)}
                      variant="outline"
                      style={{ borderColor: '#ff6b9d', color: '#ff6b9d' }}
                      data-testid={`remove-tool-${tool.id}`}
                    >
                      <Heart size={18} fill="#ff6b9d" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="prompts" data-testid="favourites-prompts-content">
          {favouritePrompts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#a0aec0' }} data-testid="no-favourite-prompts">
              <Heart size={64} style={{ margin: '0 auto 1rem', opacity: 0.3 }} />
              <p style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>No favourite prompts yet</p>
              <p style={{ marginBottom: '1rem' }}>Browse prompts and save your favourites</p>
              <Button onClick={() => navigate('/prompts')} className="btn-primary">
                Browse Prompts
              </Button>
            </div>
          ) : (
            <div className="prompts-grid">
              {favouritePrompts.map((prompt) => (
                <div key={prompt.id} className="prompt-card" data-testid={`favourite-prompt-${prompt.id}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#2d3748', marginBottom: '0.5rem' }}>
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
                      }}>
                        {prompt.category}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removePrompt(prompt.id)}
                      data-testid={`remove-prompt-${prompt.id}`}
                    >
                      <Heart size={20} fill="#ff6b9d" style={{ color: '#ff6b9d' }} />
                    </Button>
                  </div>
                  
                  <p style={{ color: '#4a5568', lineHeight: '1.6', marginBottom: '1.5rem', whiteSpace: 'pre-wrap' }}>
                    {prompt.description}
                  </p>
                  
                  <Button
                    onClick={() => copyPrompt(prompt)}
                    className={copiedId === prompt.id ? 'copied' : ''}
                    style={{
                      width: '100%',
                      background: copiedId === prompt.id ? 'linear-gradient(135deg, #6bcf7f 0%, #4da664 100%)' : 'linear-gradient(135deg, #ff6b9d 0%, #c06c84 100%)',
                      color: 'white'
                    }}
                    data-testid={`copy-prompt-${prompt.id}`}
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
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
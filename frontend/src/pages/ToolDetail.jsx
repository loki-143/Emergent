import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Star, ExternalLink, Heart, ArrowLeft, Check } from 'lucide-react';
import { toast } from 'sonner';

export const ToolDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tool, setTool] = useState(null);
  const [isFavourite, setIsFavourite] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTool();
    if (user) {
      checkFavourite();
    }
  }, [id, user]);

  const fetchTool = async () => {
    try {
      const response = await axios.get(`${API}/tools/${id}`);
      setTool(response.data);
    } catch (error) {
      toast.error('Failed to load tool');
    } finally {
      setLoading(false);
    }
  };

  const checkFavourite = async () => {
    try {
      const response = await axios.get(`${API}/favourites/tools`, { withCredentials: true });
      setIsFavourite(response.data.some(t => t.id === id));
    } catch (error) {
      // User not authenticated or error
    }
  };

  const toggleFavourite = async () => {
    if (!user) {
      toast.error('Please sign in to save favourites');
      return;
    }

    try {
      if (isFavourite) {
        await axios.delete(`${API}/favourites/tools/${id}`, { withCredentials: true });
        setIsFavourite(false);
        toast.success('Removed from favourites');
      } else {
        await axios.post(`${API}/favourites/tools`, { item_id: id }, { withCredentials: true });
        setIsFavourite(true);
        toast.success('Added to favourites');
      }
    } catch (error) {
      toast.error('Failed to update favourites');
    }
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

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }} data-testid="loading-spinner">
        <div style={{ fontSize: '1.25rem', color: '#a0aec0' }}>Loading...</div>
      </div>
    );
  }

  if (!tool) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 2rem' }} data-testid="tool-not-found">
        <h2>Tool not found</h2>
        <Button onClick={() => navigate('/tools')} className="btn-primary" style={{ marginTop: '1rem' }}>
          Back to Tools
        </Button>
      </div>
    );
  }

  return (
    <div className="section" data-testid="tool-detail-page">
      <Button
        onClick={() => navigate('/tools')}
        variant="ghost"
        style={{ marginBottom: '2rem' }}
        data-testid="back-button"
      >
        <ArrowLeft size={20} style={{ marginRight: '0.5rem' }} />
        Back to Tools
      </Button>

      <div style={{
        background: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(12px)',
        borderRadius: '24px',
        padding: '3rem',
        maxWidth: '1000px',
        margin: '0 auto'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'start', gap: '2rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
          <img src={tool.logo_url} alt={tool.name} style={{ width: '120px', height: '120px', objectFit: 'contain', borderRadius: '16px', background: 'white', padding: '1rem' }} data-testid="tool-detail-logo" />
          
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: '2.5rem', fontWeight: '700', color: '#2d3748', marginBottom: '0.5rem' }} data-testid="tool-detail-name">
              {tool.name}
            </h1>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <span className={`pricing-badge ${getPricingClass(tool.pricing_model)}`} data-testid="tool-detail-pricing">
                {tool.pricing_model}
              </span>
              <div className="rating-badge" data-testid="tool-detail-rating">
                <Star size={20} fill="currentColor" />
                {tool.rating} ({tool.reviews} reviews)
              </div>
              <span style={{ color: '#a0aec0' }} data-testid="tool-detail-category">{tool.category}</span>
            </div>
            <p style={{ color: '#4a5568', fontSize: '1.125rem', lineHeight: '1.7', marginBottom: '1.5rem' }} data-testid="tool-detail-description">
              {tool.description}
            </p>
            
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <Button
                onClick={() => window.open(tool.link_url, '_blank')}
                className="btn-primary"
                style={{ fontSize: '1.125rem' }}
                data-testid="visit-website-button"
              >
                <ExternalLink size={20} style={{ marginRight: '0.5rem' }} />
                Visit Website
              </Button>
              <Button
                onClick={toggleFavourite}
                variant="outline"
                style={{
                  fontSize: '1.125rem',
                  borderColor: isFavourite ? '#ff6b9d' : '#e2e8f0',
                  color: isFavourite ? '#ff6b9d' : '#4a5568'
                }}
                data-testid="favourite-button"
              >
                <Heart size={20} style={{ marginRight: '0.5rem' }} fill={isFavourite ? '#ff6b9d' : 'none'} />
                {isFavourite ? 'Saved' : 'Save to Favourites'}
              </Button>
            </div>
          </div>
        </div>

        {/* Key Features */}
        {tool.key_features && tool.key_features.length > 0 && (
          <div style={{ marginTop: '3rem' }}>
            <h2 style={{ fontSize: '1.75rem', fontWeight: '600', color: '#2d3748', marginBottom: '1.5rem' }} data-testid="key-features-title">
              Key Features
            </h2>
            <div style={{ display: 'grid', gap: '1rem' }}>
              {tool.key_features.map((feature, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'start',
                    gap: '1rem',
                    padding: '1rem',
                    background: 'rgba(255, 107, 157, 0.05)',
                    borderRadius: '12px'
                  }}
                  data-testid={`feature-${index}`}
                >
                  <div style={{
                    minWidth: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #ff6b9d 0%, #c06c84 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white'
                  }}>
                    <Check size={18} />
                  </div>
                  <p style={{ color: '#4a5568', fontSize: '1rem', lineHeight: '1.6', flex: 1 }}>{feature}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
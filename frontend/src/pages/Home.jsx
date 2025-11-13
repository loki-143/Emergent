import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '@/App';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Star, TrendingUp, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

export const Home = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [allTools, setAllTools] = useState([]);
  const [displayTools, setDisplayTools] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch all tools
      const toolsRes = await axios.get(`${API}/tools`);
      setAllTools(toolsRes.data);
      setDisplayTools(toolsRes.data.slice(0, 6));

      // Fetch categories
      const categoriesRes = await axios.get(`${API}/categories`);
      setCategories(categoriesRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/tools?search=${encodeURIComponent(searchQuery)}`);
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

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section" data-testid="hero-section">
        <div className="hero-bg"></div>
        <div className="hero-gradient-1"></div>
        <div className="hero-gradient-2"></div>
        <div className="hero-gradient-3"></div>
        
        <div className="hero-content">
          <h1 className="hero-title" data-testid="hero-title">
            <span>Discover the Right</span>
            <span className="hero-title-gradient">AI Tool for Any Task</span>
          </h1>
          <p className="hero-subtitle" data-testid="hero-subtitle">
            Find, compare, and use the best AI & digital tools to boost productivity.
          </p>
          
          <form onSubmit={handleSearch} className="hero-search">
            <div style={{ position: 'relative' }}>
              <Search style={{ position: 'absolute', left: '1.5rem', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} size={20} />
              <Input
                data-testid="hero-search-input"
                type="text"
                placeholder="What do you need help with?"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  paddingLeft: '3.5rem',
                  paddingRight: '7rem',
                  height: '4rem',
                  borderRadius: '12px',
                  border: '1px solid #e5e7eb',
                  fontSize: '1rem',
                  background: 'white',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)'
                }}
              />
              <Button 
                type="submit" 
                className="btn-primary" 
                style={{ 
                  position: 'absolute', 
                  right: '0.625rem', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  height: '3rem',
                  padding: '0 1.5rem'
                }} 
                data-testid="hero-search-button"
              >
                Search
              </Button>
            </div>
          </form>

          <div className="hero-badges">
            <span className="hero-badge hero-badge-blue">5,000+ Tools</span>
            <span className="hero-badge hero-badge-green">100% Free Access</span>
            <span className="hero-badge hero-badge-purple">AI-Powered Recommendations</span>
          </div>

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2.5rem', flexWrap: 'wrap' }}>
            <Button onClick={() => navigate('/tools')} className="btn-primary" style={{ padding: '1rem 2rem' }} data-testid="hero-browse-button">
              Browse Categories
            </Button>
          </div>
        </div>
      </section>

      {/* Moving Text Section */}
      <section className="moving-text-section" data-testid="moving-text-section">
        <div className="moving-text-container">
          <div className="moving-text">
            <span>"POWERED BY STERO SONIC LABS" • "POWERED BY STERO SONIC LABS" • </span>
          </div>
        </div>
      </section>

      {/* Trending Tools */}
      <section className="section" style={{ background: 'rgba(255, 255, 255, 0.5)' }} data-testid="trending-section">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <TrendingUp size={32} style={{ color: '#ff6b9d' }} />
          <h2 className="section-title">Trending Tools</h2>
        </div>
        <p className="section-subtitle">Most popular AI tools loved by our community</p>
        
        <div className="tools-grid">
          {trendingTools.map((tool) => (
            <div
              key={tool.id}
              className="tool-card"
              onClick={() => navigate(`/tools/${tool.id}`)}
              style={{ cursor: 'pointer' }}
              data-testid={`trending-tool-${tool.id}`}
            >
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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#a0aec0', fontSize: '0.875rem' }}>{tool.category}</span>
                <div className="rating-badge">
                  <Star size={16} fill="currentColor" />
                  {tool.rating}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div style={{ textAlign: 'center', marginTop: '3rem' }}>
          <Button onClick={() => navigate('/tools')} className="btn-primary" data-testid="view-all-tools-button">
            View All Tools
          </Button>
        </div>
      </section>

      {/* Categories */}
      <section className="section" data-testid="categories-section">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Sparkles size={32} style={{ color: '#ff6b9d' }} />
          <h2 className="section-title">Popular Categories</h2>
        </div>
        <p className="section-subtitle">Explore AI tools by category</p>
        
        <div className="categories-grid">
          {categories.map((category) => (
            <div
              key={category.id}
              className="category-card"
              onClick={() => navigate(`/tools?category=${encodeURIComponent(category.name)}`)}
              data-testid={`category-${category.id}`}
            >
              <h3 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#2d3748', marginBottom: '0.5rem' }}>
                {category.name}
              </h3>
              <p style={{ color: '#718096', lineHeight: '1.6' }}>{category.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="section" style={{ background: 'rgba(255, 107, 157, 0.05)', textAlign: 'center' }} data-testid="cta-section">
        <h2 className="section-title" style={{ marginBottom: '1rem' }}>Ready to Discover Your Perfect Tool?</h2>
        <p className="section-subtitle" style={{ marginBottom: '2rem' }}>
          Join thousands of creators, developers, and innovators finding the best AI tools
        </p>
        <Button onClick={() => navigate('/tools')} className="btn-primary" style={{ fontSize: '1.125rem', padding: '1rem 2.5rem' }} data-testid="cta-explore-button">
          Start Exploring
        </Button>
      </section>
    </div>
  );
};
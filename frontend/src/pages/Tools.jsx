import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { API } from '@/App';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, Star, Filter } from 'lucide-react';
import { toast } from 'sonner';

export const Tools = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tools, setTools] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedPricing, setSelectedPricing] = useState('');
  const [minRating, setMinRating] = useState('');

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchTools();
  }, [searchQuery, selectedCategory, selectedPricing, minRating]);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      toast.error('Failed to load categories');
    }
  };

  const fetchTools = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedPricing) params.append('pricing', selectedPricing);
      if (minRating) params.append('min_rating', minRating);

      const response = await axios.get(`${API}/tools?${params.toString()}`);
      setTools(response.data);
    } catch (error) {
      toast.error('Failed to load tools');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchTools();
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedPricing('');
    setMinRating('');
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
    <div className="section" data-testid="tools-page">
      <h1 className="section-title" data-testid="tools-title">AI Tools Directory</h1>
      <p className="section-subtitle">Browse and discover the perfect AI tool for your needs</p>

      {/* Search Bar */}
      <form onSubmit={handleSearch} style={{ maxWidth: '800px', margin: '0 auto 2rem', position: 'relative' }}>
        <Search style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#a0aec0', zIndex: 1 }} size={20} />
        <Input
          data-testid="tools-search-input"
          type="text"
          placeholder="Search tools by name or keyword..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            paddingLeft: '3rem',
            height: '3rem',
            borderRadius: '50px',
            border: '2px solid rgba(255, 107, 157, 0.2)',
            background: 'rgba(255, 255, 255, 0.9)'
          }}
        />
      </form>

      {/* Filters */}
      <div className="filters-container" data-testid="filters-container">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#2d3748', fontWeight: '600' }}>
          <Filter size={20} />
          Filters:
        </div>
        
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger style={{ width: '200px' }} data-testid="category-filter">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="category-all">All Categories</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.name} data-testid={`category-${cat.id}`}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedPricing} onValueChange={setSelectedPricing}>
          <SelectTrigger style={{ width: '200px' }} data-testid="pricing-filter">
            <SelectValue placeholder="Pricing" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="pricing-all">All Pricing</SelectItem>
            <SelectItem value="Free" data-testid="pricing-free">Free</SelectItem>
            <SelectItem value="Freemium" data-testid="pricing-freemium">Freemium</SelectItem>
            <SelectItem value="Paid" data-testid="pricing-paid">Paid</SelectItem>
            <SelectItem value="Subscription" data-testid="pricing-subscription">Subscription</SelectItem>
          </SelectContent>
        </Select>

        <Select value={minRating} onValueChange={setMinRating}>
          <SelectTrigger style={{ width: '200px' }} data-testid="rating-filter">
            <SelectValue placeholder="Min Rating" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="rating-all">All Ratings</SelectItem>
            <SelectItem value="4" data-testid="rating-4">4+ Stars</SelectItem>
            <SelectItem value="4.5" data-testid="rating-4.5">4.5+ Stars</SelectItem>
            <SelectItem value="4.7" data-testid="rating-4.7">4.7+ Stars</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={clearFilters} variant="outline" data-testid="clear-filters-button">
          Clear Filters
        </Button>
      </div>

      {/* Results */}
      <div style={{ marginBottom: '1rem', color: '#718096' }} data-testid="tools-count">
        Showing {tools.length} tool{tools.length !== 1 ? 's' : ''}
      </div>

      {/* Tools Grid */}
      <div className="tools-grid">
        {tools.map((tool) => (
          <div
            key={tool.id}
            className="tool-card"
            onClick={() => navigate(`/tools/${tool.id}`)}
            style={{ cursor: 'pointer' }}
            data-testid={`tool-card-${tool.id}`}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
              <img src={tool.logo_url} alt={tool.name} className="tool-logo" data-testid={`tool-logo-${tool.id}`} />
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#2d3748', marginBottom: '0.25rem' }} data-testid={`tool-name-${tool.id}`}>
                  {tool.name}
                </h3>
                <span className={`pricing-badge ${getPricingClass(tool.pricing_model)}`} data-testid={`tool-pricing-${tool.id}`}>
                  {tool.pricing_model}
                </span>
              </div>
            </div>
            <p style={{ color: '#718096', marginBottom: '1rem', lineHeight: '1.6' }} data-testid={`tool-description-${tool.id}`}>
              {tool.description.slice(0, 150)}...
            </p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#a0aec0', fontSize: '0.875rem' }} data-testid={`tool-category-${tool.id}`}>{tool.category}</span>
              <div className="rating-badge" data-testid={`tool-rating-${tool.id}`}>
                <Star size={16} fill="currentColor" />
                {tool.rating} ({tool.reviews})
              </div>
            </div>
          </div>
        ))}
      </div>

      {tools.length === 0 && (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', color: '#a0aec0' }} data-testid="no-tools-message">
          <p style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>No tools found</p>
          <p>Try adjusting your filters or search query</p>
        </div>
      )}
    </div>
  );
};
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Menu, X, LogOut, Heart } from 'lucide-react';
import { useState } from 'react';

export const Navigation = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogin = () => {
    const redirectUrl = `${window.location.origin}/auth/callback`;
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50" style={{
      background: 'rgba(255, 255, 255, 0.9)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid rgba(255, 107, 157, 0.1)'
    }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2" data-testid="nav-logo">
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #ff6b9d 0%, #c06c84 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              color: 'white',
              fontSize: '1.25rem'
            }}>
              TC
            </div>
            <span style={{
              fontSize: '1.25rem',
              fontWeight: '700',
              background: 'linear-gradient(135deg, #ff6b9d 0%, #c06c84 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>ToolCompass</span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-6">
            <Link 
              to="/" 
              data-testid="nav-home"
              style={{
                fontWeight: isActive('/') ? '600' : '500',
                color: isActive('/') ? '#ff6b9d' : '#4a5568',
                textDecoration: 'none',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.color = '#ff6b9d'}
              onMouseLeave={(e) => !isActive('/') && (e.target.style.color = '#4a5568')}
            >
              Home
            </Link>
            <Link 
              to="/tools" 
              data-testid="nav-tools"
              style={{
                fontWeight: isActive('/tools') ? '600' : '500',
                color: isActive('/tools') || location.pathname.startsWith('/tools/') ? '#ff6b9d' : '#4a5568',
                textDecoration: 'none',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.color = '#ff6b9d'}
              onMouseLeave={(e) => !(isActive('/tools') || location.pathname.startsWith('/tools/')) && (e.target.style.color = '#4a5568')}
            >
              Tools
            </Link>
            <Link 
              to="/prompts" 
              data-testid="nav-prompts"
              style={{
                fontWeight: isActive('/prompts') ? '600' : '500',
                color: isActive('/prompts') ? '#ff6b9d' : '#4a5568',
                textDecoration: 'none',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.color = '#ff6b9d'}
              onMouseLeave={(e) => !isActive('/prompts') && (e.target.style.color = '#4a5568')}
            >
              Prompts
            </Link>
            <Link 
              to="/community" 
              data-testid="nav-community"
              style={{
                fontWeight: isActive('/community') ? '600' : '500',
                color: isActive('/community') ? '#ff6b9d' : '#4a5568',
                textDecoration: 'none',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.color = '#ff6b9d'}
              onMouseLeave={(e) => !isActive('/community') && (e.target.style.color = '#4a5568')}
            >
              Community
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button data-testid="user-menu-trigger" style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                    <Avatar>
                      <AvatarImage src={user.picture} alt={user.name} />
                      <AvatarFallback>{user.name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" data-testid="user-menu">
                  <DropdownMenuItem onClick={() => navigate('/favourites')} data-testid="nav-favourites">
                    <Heart className="mr-2 h-4 w-4" />
                    My Favourites
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={logout} data-testid="logout-button">
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button onClick={handleLogin} className="btn-primary" data-testid="login-button">
                Sign In
              </Button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="mobile-menu-button"
            style={{ border: 'none', background: 'none', cursor: 'pointer' }}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-4" data-testid="mobile-menu">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <Link to="/" onClick={() => setMobileMenuOpen(false)} data-testid="mobile-nav-home">
                Home
              </Link>
              <Link to="/tools" onClick={() => setMobileMenuOpen(false)} data-testid="mobile-nav-tools">
                Tools
              </Link>
              <Link to="/prompts" onClick={() => setMobileMenuOpen(false)} data-testid="mobile-nav-prompts">
                Prompts
              </Link>
              <Link to="/community" onClick={() => setMobileMenuOpen(false)} data-testid="mobile-nav-community">
                Community
              </Link>
              {user && (
                <Link to="/favourites" onClick={() => setMobileMenuOpen(false)} data-testid="mobile-nav-favourites">
                  My Favourites
                </Link>
              )}
              {user ? (
                <Button onClick={() => { logout(); setMobileMenuOpen(false); }} variant="outline" data-testid="mobile-logout-button">
                  Logout
                </Button>
              ) : (
                <Button onClick={handleLogin} className="btn-primary" data-testid="mobile-login-button">
                  Sign In
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};
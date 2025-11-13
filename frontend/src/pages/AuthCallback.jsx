import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { toast } from 'sonner';

export const AuthCallback = () => {
  const navigate = useNavigate();
  const { checkAuth } = useAuth();
  const [processing, setProcessing] = useState(true);

  useEffect(() => {
    processAuth();
  }, []);

  const processAuth = async () => {
    try {
      // Get session_id from URL fragment
      const hash = window.location.hash;
      const params = new URLSearchParams(hash.substring(1));
      const sessionId = params.get('session_id');

      if (!sessionId) {
        toast.error('No session ID found');
        navigate('/');
        return;
      }

      // Exchange session_id for session_token
      await axios.post(`${API}/auth/session`, { session_id: sessionId }, { withCredentials: true });
      
      // Clear URL fragment
      window.history.replaceState(null, '', '/auth/callback');
      
      // Refresh auth state
      await checkAuth();
      
      toast.success('Successfully signed in!');
      navigate('/');
    } catch (error) {
      toast.error('Authentication failed');
      navigate('/');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }} data-testid="auth-callback-loading">
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: '60px',
          height: '60px',
          border: '4px solid rgba(255, 107, 157, 0.2)',
          borderTop: '4px solid #ff6b9d',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 1rem'
        }}></div>
        <p style={{ fontSize: '1.25rem', color: '#4a5568' }}>Authenticating...</p>
      </div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
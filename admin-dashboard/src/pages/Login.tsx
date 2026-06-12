import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';

export function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const success = await login(email, password);
      if (!success) setError('Invalid credentials. Please try again.');
    } catch {
      setError('Connection error. Please check your network.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f0f0f0', fontFamily: 'sans-serif' }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        style={{
          background: '#fff',
          borderRadius: '16px',
          padding: '48px 40px',
          width: '100%',
          maxWidth: '520px',
          boxShadow: '0 4px 32px rgba(0,0,0,0.08)',
        }}
      >
        {/* Title */}
        <h1 style={{ textAlign: 'center', color: '#A855F7', fontWeight: 800, fontSize: '2rem', marginBottom: '8px' }}>
          SPL Admin
        </h1>
        <h2 style={{ textAlign: 'center', color: '#1a1a1a', fontWeight: 700, fontSize: '1.15rem', marginBottom: '40px' }}>
          Enter your login credentials
        </h2>

        <form onSubmit={handleSubmit}>

          {/* Email */}
          <div style={{ marginBottom: '28px' }}>
            <label style={{ display: 'block', fontWeight: 700, color: '#333', marginBottom: '12px', fontSize: '1rem' }}>
              Email:
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              required
              style={{
                width: '100%',
                padding: '13px 16px',
                border: '1.5px solid #e0e0e0',
                borderRadius: '8px',
                fontSize: '1rem',
                color: '#222',
                background: '#fafafa',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.2s',
              }}
              onFocus={e => (e.target.style.borderColor = '#A855F7')}
              onBlur={e => (e.target.style.borderColor = '#e0e0e0')}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '28px' }}>
            <label style={{ display: 'block', fontWeight: 700, color: '#333', marginBottom: '12px', fontSize: '1rem' }}>
              Password:
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your Password"
              required
              style={{
                width: '100%',
                padding: '13px 16px',
                border: '1.5px solid #e0e0e0',
                borderRadius: '8px',
                fontSize: '1rem',
                color: '#222',
                background: '#fafafa',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.2s',
              }}
              onFocus={e => (e.target.style.borderColor = '#A855F7')}
              onBlur={e => (e.target.style.borderColor = '#e0e0e0')}
            />
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '12px 16px',
                  background: '#fff5f5',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  color: '#dc2626',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  marginBottom: '20px',
                }}
              >
                <AlertCircle size={18} />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit */}
          <div style={{ marginTop: '8px' }}>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                width: '100%',
                padding: '16px',
                background: '#A855F7',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '1.1rem',
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.7 : 1,
                transition: 'background 0.2s',
              }}
              onMouseEnter={e => { if (!isSubmitting) (e.target as HTMLButtonElement).style.background = '#9333ea'; }}
              onMouseLeave={e => { (e.target as HTMLButtonElement).style.background = '#A855F7'; }}
            >
              {isSubmitting ? 'Signing in...' : 'Submit'}
            </button>
          </div>

        </form>

      </motion.div>
    </div>
  );
}

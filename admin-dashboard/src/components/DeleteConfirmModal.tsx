import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, Eye, EyeOff, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmModal({ isOpen, title, description, onConfirm, onCancel }: DeleteConfirmModalProps) {
  const { passwords } = useAuth();
  const [input, setInput] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');

  const reset = () => { setInput(''); setError(''); setShowPw(false); };

  const handleCancel = () => { reset(); onCancel(); };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (input !== passwords.super) {
      setError('Incorrect Super Admin password.');
      return;
    }
    reset();
    onConfirm();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div style={overlay}>
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            style={modal}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ShieldAlert size={20} color="#EF4444" />
                </div>
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>{title}</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '3px 0 0' }}>{description}</p>
                </div>
              </div>
              <button onClick={handleCancel} style={{ background: 'var(--bg-lavender)', border: 'none', borderRadius: 8, width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                <X size={15} color="var(--text-muted)" />
              </button>
            </div>

            <form onSubmit={handleConfirm}>
              <label style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: 8 }}>
                Enter Super Admin password to confirm
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  autoFocus
                  type={showPw ? 'text' : 'password'}
                  value={input}
                  onChange={e => { setInput(e.target.value); setError(''); }}
                  placeholder="Super Admin password"
                  style={{
                    width: '100%', padding: '11px 40px 11px 14px',
                    borderRadius: 10, border: `1.5px solid ${error ? '#EF4444' : 'var(--border)'}`,
                    fontSize: 14, background: '#F9FAFB', outline: 'none', boxSizing: 'border-box' as const,
                  }}
                />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#9CA3AF' }}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {error && <p style={{ fontSize: 12, color: '#EF4444', fontWeight: 600, margin: '6px 0 0' }}>{error}</p>}

              <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
                <button type="button" onClick={handleCancel}
                  style={{ padding: '10px 18px', borderRadius: 10, fontSize: 14, fontWeight: 600, color: 'var(--text-muted)', cursor: 'pointer', background: 'var(--bg-lavender)', border: 'none' }}>
                  Cancel
                </button>
                <button type="submit"
                  style={{ padding: '10px 18px', borderRadius: 10, fontSize: 14, fontWeight: 700, background: '#EF4444', color: '#fff', border: 'none', cursor: 'pointer' }}>
                  Delete
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
  backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
  justifyContent: 'center', zIndex: 200, padding: 20,
};
const modal: React.CSSProperties = {
  background: '#fff', borderRadius: 16, padding: 28,
  width: '100%', maxWidth: 420,
  boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
};

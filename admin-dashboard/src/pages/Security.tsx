import { useState } from 'react';
import { Save, Lock, CheckCircle, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import React from 'react';
import { useAuth } from '../hooks/useAuth';

export function Security() {
  const { user, changePasswords } = useAuth();
  const isSuper = user?.role === 'super';
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [pwError, setPwError] = useState('');
  const [showSuperPw, setShowSuperPw] = useState(false);
  const [showAdminPw, setShowAdminPw] = useState(false);
  const [settings, setSettings] = useState({
    superPassword: '',
    adminPassword: '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');

    // Validate password length if provided
    if (settings.superPassword && settings.superPassword.length < 6) {
      setPwError('Super Admin password must be at least 6 characters.');
      return;
    }
    if (settings.adminPassword && settings.adminPassword.length < 6) {
      setPwError('League Admin password must be at least 6 characters.');
      return;
    }

    setSaving(true);

    // Update passwords if provided (blanks = keep current)
    if (settings.superPassword || settings.adminPassword) {
      changePasswords(settings.superPassword, settings.adminPassword);
    }

    setTimeout(() => {
      setSaving(false);
      setSaved(true);
      // Reset password fields after save
      setSettings({ superPassword: '', adminPassword: '' });
      setTimeout(() => setSaved(false), 3500);
    }, 800);
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h2 style={styles.title}>Security Console</h2>
        <p style={styles.subtitle}>Manage administrative access and security credentials</p>
      </header>

      <div style={styles.centeredContent}>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
          style={styles.settingsCard}
        >
          <div style={styles.cardHeader}>
             <Lock size={20} color="var(--primary)" />
             <h3 style={styles.cardTitle}>Credential Management</h3>
          </div>
          <form onSubmit={handleSave} style={styles.form}>
            
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
              Update administrative passwords. Leave a field blank to keep the current password.
            </p>

            <div style={styles.inputGroup}>
              <label style={styles.label}>Super Admin Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showSuperPw ? 'text' : 'password'}
                  style={{ ...styles.input, paddingRight: '44px', opacity: isSuper ? 1 : 0.5, boxSizing: 'border-box' as const, width: '100%' }}
                  placeholder={isSuper ? 'Enter new password (min 6 chars)' : 'Restricted to Super Admin'}
                  disabled={!isSuper}
                  value={settings.superPassword}
                  onChange={(e) => setSettings({ ...settings, superPassword: e.target.value })}
                />
                {isSuper && (
                  <button
                    type="button"
                    onClick={() => setShowSuperPw(v => !v)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 0 }}
                  >
                    {showSuperPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                )}
              </div>
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>League Admin Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showAdminPw ? 'text' : 'password'}
                  style={{ ...styles.input, paddingRight: '44px', opacity: isSuper ? 1 : 0.5, boxSizing: 'border-box' as const, width: '100%' }}
                  placeholder={isSuper ? 'Enter new password (min 6 chars)' : 'Restricted to Super Admin'}
                  disabled={!isSuper}
                  value={settings.adminPassword}
                  onChange={(e) => setSettings({ ...settings, adminPassword: e.target.value })}
                />
                {isSuper && (
                  <button
                    type="button"
                    onClick={() => setShowAdminPw(v => !v)}
                    style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 0 }}
                  >
                    {showAdminPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                )}
              </div>
            </div>

            {/* Error message */}
            {pwError && (
              <p style={{ fontSize: '13px', color: '#EF4444', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <AlertCircle size={14} /> {pwError}
              </p>
            )}

            <button type="submit" disabled={saving || !isSuper} style={{ ...styles.saveBtn, opacity: isSuper ? 1 : 0.5, cursor: isSuper ? 'pointer' : 'not-allowed' }}>
              <Save size={18} />
              <span>{saving ? 'Saving...' : 'Update Passwords'}</span>
            </button>

            {/* Success toast */}
            <AnimatePresence>
              {saved && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '10px', color: '#16A34A', fontSize: '14px', fontWeight: 600 }}
                >
                  <CheckCircle size={16} /> Passwords updated successfully!
                </motion.div>
              )}
            </AnimatePresence>

            {!isSuper && (
              <p style={{ fontSize: '12px', color: '#EF4444', marginTop: '10px', textAlign: 'center' }}>
                <Lock size={12} style={{ display: 'inline', marginRight: '4px' }} />
                Only the Super Admin is authorized to change access credentials.
              </p>
            )}
          </form>
        </motion.div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '24px',
  },
  header: {
    marginBottom: '8px',
  },
  title: {
    fontSize: '24px',
    fontWeight: '800',
    color: 'var(--text-main)',
    letterSpacing: '-0.5px',
  },
  subtitle: {
    fontSize: '14px',
    color: 'var(--text-muted)',
    marginTop: '4px',
  },
  centeredContent: {
    display: 'flex',
    justifyContent: 'center',
    marginTop: '20px',
  },
  settingsCard: {
    padding: '40px',
    maxWidth: '560px',
    width: '100%',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '32px',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '24px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
  label: {
    fontSize: '14px',
    fontWeight: '700',
    color: 'var(--text-main)',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    fontSize: '14px',
    backgroundColor: '#F9FAFB',
    outline: 'none',
  },
  saveBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '14px',
    borderRadius: '12px',
    backgroundColor: 'var(--primary)',
    color: '#FFF',
    fontWeight: '700',
    marginTop: '12px',
    boxShadow: '0 4px 12px rgba(168, 85, 247, 0.2)',
  },
};

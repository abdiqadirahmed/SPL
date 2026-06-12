import React, { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, Users, X, Upload, Image } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '../utils/cropUtils';
import type { Team } from '../types';

// ─── helpers ──────────────────────────────────────────────────────────────
async function uploadImage(base64: string, bucket: string, path: string): Promise<string | null> {
  try {
    const res = await fetch(base64);
    const blob = await res.blob();
    const { error } = await supabase.storage.from(bucket).upload(path, blob, { upsert: true, contentType: blob.type });
    if (error) {
      console.warn('Storage upload failed:', error.message);
      return base64; // fall back to base64
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  } catch {
    return base64; // fall back to base64
  }
}

export function Teams() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super';
  const [teams, setTeams] = useState<Team[]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [formData, setFormData] = useState({ name: '', short_name: '', stadium: '', logo_url: '' });
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // Cropping State
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<{ x: number, y: number, width: number, height: number } | null>(null);

  useEffect(() => { fetchTeams(); }, []);

  const fetchTeams = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('teams')
      .select('*, players(count)')
      .order('name');
    if (!error) setTeams(data || []);
    else console.error(error);
    setLoading(false);
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setCropImageSrc(e.target?.result as string);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
    };
    reader.readAsDataURL(file);
  };

  const onCropComplete = (_croppedArea: unknown, croppedAreaPixels: { x: number, y: number, width: number, height: number }) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const applyCrop = async () => {
    try {
      if (!cropImageSrc || !croppedAreaPixels) return;
      const croppedImage = await getCroppedImg(cropImageSrc, croppedAreaPixels);
      setPreview(croppedImage);
      setCropImageSrc(null); // close crop modal
    } catch (e) {
      console.error(e);
      alert('Error cropping image');
    }
  };

  const openAdd = () => {
    setEditingTeam(null);
    setFormData({ name: '', short_name: '', stadium: '', logo_url: '' });
    setPreview('');
    setIsModalOpen(true);
  };

  const openEdit = (team: Team) => {
    setEditingTeam(team);
    setFormData({
      name: team.name || '',
      short_name: team.short_name || '',
      stadium: team.stadium || '',
      logo_url: team.logo_url || '',
    });
    setPreview(team.logo_url || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let logoUrl = formData.logo_url;

      // If preview is a base64, upload it to Supabase Storage
      if (preview && preview.startsWith('data:')) {
        const ext = preview.split(';')[0].split('/')[1];
        const path = `logos/${Date.now()}.${ext}`;
        const uploaded = await uploadImage(preview, 'images', path);
        if (uploaded) logoUrl = uploaded;
      }

      const payload = { ...formData, logo_url: logoUrl };

      if (editingTeam) {
        const { error } = await supabase.from('teams').update(payload).eq('id', editingTeam.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('teams').insert([payload]);
        if (error) throw error;
      }
      setIsModalOpen(false);
      fetchTeams();
    } catch (err: unknown) {
      console.error('Error saving team:', err);
      const message = err instanceof Error ? err.message : 'Unknown error';
      alert('Error: ' + message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDeleteId) return;
    const { error } = await supabase.from('teams').delete().eq('id', pendingDeleteId);
    if (!error) fetchTeams();
    setPendingDeleteId(null);
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div>
          <h2 style={styles.title}>Teams</h2>
          <p style={styles.subtitle}>Manage league participants and their rosters</p>
        </div>
        {isSuperAdmin && (
          <button style={styles.addBtn} onClick={openAdd}>
            <Plus size={18} /><span>Add New Team</span>
          </button>
        )}
      </header>

      <div style={styles.teamGrid}>
        {loading ? (
          <p style={styles.loadingText}>Loading teams...</p>
        ) : teams.length === 0 ? (
          <p style={styles.loadingText}>No teams yet. Add one above!</p>
        ) : teams.map((team) => (
          <motion.div
            key={team.id}
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card"
            style={styles.teamCard}
          >
            <div style={styles.cardInfo}>
              {team.logo_url ? (
                <img src={team.logo_url} style={styles.logo} alt="" />
              ) : (
                <div style={styles.logoPlaceholder}>{team.name.charAt(0)}</div>
              )}
              <div style={styles.teamDetails}>
                <h3 style={styles.teamName}>{team.name}</h3>
                <div style={styles.playerCount}>
                  <Users size={14} color="var(--text-muted)" />
                  <span>{team.players?.[0]?.count || 0} Players</span>
                </div>
                {team.stadium && <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{team.stadium}</p>}
              </div>
            </div>
            {isSuperAdmin && (
              <div style={styles.actions}>
                <button style={styles.iconBtn} onClick={() => openEdit(team)}>
                  <Pencil size={16} color="var(--primary)" />
                </button>
                <button style={styles.iconBtn} onClick={() => setPendingDeleteId(team.id)}>
                  <Trash2 size={16} color="#EF4444" />
                </button>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      <DeleteConfirmModal
        isOpen={!!pendingDeleteId}
        title="Delete Team"
        description="This will permanently remove the team and all its players."
        onConfirm={handleDelete}
        onCancel={() => setPendingDeleteId(null)}
      />

      <AnimatePresence>
        {cropImageSrc && (
          <div style={{ ...styles.overlay, zIndex: 200 }}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="card"
              style={{ ...styles.modal, padding: 0, display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ padding: '24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={styles.modalTitle}>Adjust Logo</h3>
                <button onClick={() => setCropImageSrc(null)} style={styles.closeBtn}><X size={16} /></button>
              </div>
              <div style={styles.cropperWrapper}>
                <Cropper
                  image={cropImageSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                />
              </div>
              <div style={{ padding: '24px', borderTop: '1px solid var(--border)' }}>
                <input
                  type="range"
                  value={zoom}
                  min={1}
                  max={3}
                  step={0.1}
                  aria-labelledby="Zoom"
                  onChange={(e) => setZoom(Number(e.target.value))}
                  style={{ width: '100%', marginBottom: '20px' }}
                />
                <div style={styles.modalActions}>
                  <button type="button" style={styles.cancelBtn} onClick={() => setCropImageSrc(null)}>Cancel</button>
                  <button type="button" style={styles.submitBtn} onClick={applyCrop}>Apply Crop</button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {isModalOpen && !cropImageSrc && (
          <div style={styles.overlay}>
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="card"
              style={styles.modal}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={styles.modalTitle}>{editingTeam ? 'Edit Team' : 'New Team'}</h3>
                <button onClick={() => setIsModalOpen(false)} style={styles.closeBtn}><X size={16} /></button>
              </div>

              <form onSubmit={handleSubmit} style={styles.form}>
                {/* Logo upload */}
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Team Logo</label>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div
                      style={{
                        width: 72, height: 72, borderRadius: 12,
                        border: '2px dashed var(--border)',
                        background: '#F9FAFB',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        overflow: 'hidden', flexShrink: 0,
                      }}
                    >
                      {preview ? <img src={preview} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                        : <Image size={24} color="#C4B5FD" />}
                    </div>
                    <div
                      onClick={() => fileRef.current?.click()}
                      style={{
                        flex: 1, border: '2px dashed var(--border)', borderRadius: 12,
                        padding: '16px', textAlign: 'center', cursor: 'pointer',
                        background: '#FAFAFF',
                      }}
                    >
                      <Upload size={18} color="var(--primary)" style={{ margin: '0 auto 6px' }} />
                      <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)', margin: 0 }}>Click to upload</p>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>PNG, JPG, SVG</p>
                    </div>
                    <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
                  </div>
                </div>

                {/* Name */}
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Team Name *</label>
                  <input style={styles.input} value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Manchester United" required />
                </div>

                {/* Short name + Stadium */}
                <div style={styles.row}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Short Name</label>
                    <input style={styles.input} value={formData.short_name}
                      onChange={(e) => setFormData({ ...formData, short_name: e.target.value })}
                      placeholder="e.g. MUN" maxLength={4} />
                  </div>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Stadium</label>
                    <input style={styles.input} value={formData.stadium}
                      onChange={(e) => setFormData({ ...formData, stadium: e.target.value })}
                      placeholder="e.g. Old Trafford" />
                  </div>
                </div>

                <div style={styles.modalActions}>
                  <button type="button" style={styles.cancelBtn} onClick={() => setIsModalOpen(false)}>Cancel</button>
                  <button type="submit" style={styles.submitBtn} disabled={saving}>
                    {saving ? 'Saving...' : editingTeam ? 'Save Changes' : 'Create Team'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: '24px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  title: { fontSize: '24px', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.5px' },
  subtitle: { fontSize: '14px', color: 'var(--text-muted)', marginTop: '4px' },
  addBtn: {
    display: 'flex', alignItems: 'center', gap: '8px',
    padding: '12px 20px', borderRadius: '12px',
    backgroundColor: 'var(--primary)', color: '#FFF',
    fontWeight: '700', fontSize: '14px',
    boxShadow: '0 4px 12px rgba(168, 85, 247, 0.2)', cursor: 'pointer',
  },
  teamGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' },
  teamCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px' },
  cardInfo: { display: 'flex', alignItems: 'center', gap: '16px' },
  logo: { width: '36px', height: '36px', borderRadius: '10px', objectFit: 'contain', backgroundColor: '#F9FAFB' },
  logoPlaceholder: {
    width: '36px', height: '36px', borderRadius: '10px',
    backgroundColor: 'var(--bg-lavender)', color: 'var(--primary)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '16px', fontWeight: '800',
  },
  teamDetails: { display: 'flex', flexDirection: 'column', gap: '4px' },
  teamName: { fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' },
  playerCount: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '500' },
  actions: { display: 'flex', gap: '8px' },
  iconBtn: {
    width: '30px', height: '30px', borderRadius: '8px',
    backgroundColor: 'var(--bg-lavender)', display: 'flex',
    alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s',
  },
  overlay: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px',
  },
  modal: { width: '100%', maxWidth: '480px', padding: '32px', maxHeight: '90vh', overflowY: 'auto' },
  modalTitle: { fontSize: '20px', fontWeight: '800', color: 'var(--text-main)' },
  closeBtn: {
    width: 32, height: 32, borderRadius: 8, background: 'var(--bg-lavender)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-muted)',
  },
  form: { display: 'flex', flexDirection: 'column', gap: '20px' },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' },
  input: {
    width: '100%', padding: '12px 16px', borderRadius: '10px',
    border: '1px solid var(--border)', fontSize: '14px',
    backgroundColor: '#F9FAFB', outline: 'none', boxSizing: 'border-box',
  },
  modalActions: { display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' },
  cancelBtn: { padding: '12px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)', cursor: 'pointer' },
  submitBtn: { padding: '12px 24px', borderRadius: '10px', fontSize: '14px', fontWeight: '700', backgroundColor: 'var(--primary)', color: '#FFF', cursor: 'pointer' },
  loadingText: { gridColumn: '1 / -1', textAlign: 'center', padding: '60px', color: 'var(--text-muted)' },
  cropperWrapper: {
    position: 'relative' as const,
    height: '400px',
    width: '100%',
    backgroundColor: '#333'
  },
};

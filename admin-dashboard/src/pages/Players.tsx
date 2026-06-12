import React, { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Trash2, UserCircle2, X, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { DeleteConfirmModal } from '../components/DeleteConfirmModal';
import { ImageCropModal } from '../components/ImageCropModal';
import type { Player, Team } from '../types';

// Position mapping: admin display → fan app short code
const POSITIONS = [
  { label: 'Goalkeeper', code: 'GK' },
  { label: 'Defender',   code: 'DEF' },
  { label: 'Midfielder', code: 'MID' },
  { label: 'Forward',    code: 'FWD' },
];

async function uploadImage(base64: string, bucket: string, path: string): Promise<string | null> {
  try {
    const res = await fetch(base64);
    const blob = await res.blob();
    const { error } = await supabase.storage.from(bucket).upload(path, blob, { upsert: true, contentType: blob.type });
    if (error) { console.warn('Storage upload failed:', error.message); return base64; }
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  } catch { return base64; }
}

const emptyForm = { name: '', position: 'MID', jersey_number: '', team_id: '', photo_url: '' };

export function Players() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super';
  const [players, setPlayers] = useState<Player[]>([]);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [teams, setTeams]   = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [formData, setFormData] = useState({ ...emptyForm });
  const [filterTeam, setFilterTeam] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState('');
  const [rawImage, setRawImage] = useState('');     // uncropped source for the cropper
  const [cropOpen, setCropOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    const [{ data: playersData }, { data: teamsData }] = await Promise.all([
      supabase.from('players').select('*, teams(name)').order('name'),
      supabase.from('teams').select('id, name').order('name'),
    ]);
    setPlayers(playersData || []);
    setTeams(teamsData || []);
    setLoading(false);
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setRawImage(e.target?.result as string);
      setCropOpen(true);   // open cropper immediately
    };
    reader.readAsDataURL(file);
  };

  const openAdd = () => {
    setEditingPlayer(null);
    setFormData({ ...emptyForm, team_id: teams[0]?.id?.toString() || '' });
    setPreview('');
    setIsModalOpen(true);
  };

  const openEdit = (player: Player) => {
    setEditingPlayer(player);
    setFormData({
      name: player.name,
      position: player.position || 'MID',
      jersey_number: player.jersey_number?.toString() || '',
      team_id: player.team_id.toString(),
      photo_url: player.photo_url || '',
    });
    setPreview(player.photo_url || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let photoUrl = formData.photo_url;
      if (preview && preview.startsWith('data:')) {
        const ext = preview.split(';')[0].split('/')[1];
        const path = `players/${Date.now()}.${ext}`;
        const uploaded = await uploadImage(preview, 'images', path);
        if (uploaded) photoUrl = uploaded;
      }
      const payload = {
        name: formData.name,
        position: formData.position,
        jersey_number: formData.jersey_number ? parseInt(formData.jersey_number) : null,
        team_id: formData.team_id,
        photo_url: photoUrl,
      };
      if (editingPlayer) {
        const { error } = await supabase.from('players').update(payload).eq('id', editingPlayer.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('players').insert([payload]);
        if (error) throw error;
      }
      setIsModalOpen(false);
      fetchAll();
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Unknown error';
      alert('Error: ' + message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDeleteId) return;
    await supabase.from('players').delete().eq('id', pendingDeleteId);
    setPendingDeleteId(null);
    fetchAll();
  };

  const filtered = filterTeam ? players.filter(p => p.team_id === filterTeam) : players;
  const posLabel = (code: string) => POSITIONS.find(p => p.code === code)?.label || code;

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div>
          <h2 style={styles.title}>Players</h2>
          <p style={styles.subtitle}>Manage player rosters and profiles</p>
        </div>
        {isSuperAdmin && (
          <button style={styles.addBtn} onClick={openAdd}>
            <Plus size={18} /><span>Add Player</span>
          </button>
        )}
      </header>

      {/* Team filter chips */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button onClick={() => setFilterTeam('')} style={{ ...styles.chip, ...(filterTeam === '' ? styles.chipActive : {}) }}>
          All Teams
        </button>
        {teams.map(t => (
          <button key={t.id} onClick={() => setFilterTeam(t.id)}
            style={{ ...styles.chip, ...(filterTeam === t.id ? styles.chipActive : {}) }}>
            {t.name}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <p style={styles.loadingText}>Loading players...</p>
      ) : filtered.length === 0 ? (
        <p style={styles.loadingText}>No players found. Add one above!</p>
      ) : (
        <div style={styles.grid}>
          {filtered.map(player => (
            <motion.div key={player.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="card" style={styles.card}>
              <div style={styles.photoWrap}>
                {player.photo_url
                  ? <img src={player.photo_url} alt="" style={styles.photo} />
                  : <UserCircle2 size={52} color="#C4B5FD" />}
              </div>
              <div style={styles.info}>
                <h3 style={styles.playerName}>{player.name}</h3>
                <p style={styles.playerMeta}>{posLabel(player.position)}</p>
                <p style={styles.playerTeam}>{player.teams?.name || '—'}</p>
              </div>
              {player.jersey_number && <div style={styles.jersey}>#{player.jersey_number}</div>}
              {isSuperAdmin && (
                <div style={styles.actions}>
                  <button style={styles.iconBtn} onClick={() => openEdit(player)}><Pencil size={15} color="var(--primary)" /></button>
                  <button style={styles.iconBtn} onClick={() => setPendingDeleteId(player.id)}><Trash2 size={15} color="#EF4444" /></button>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Crop modal – shown above everything else */}
      {cropOpen && rawImage && (
        <ImageCropModal
          imageSrc={rawImage}
          onSave={(cropped) => { setPreview(cropped); setCropOpen(false); }}
          onCancel={() => setCropOpen(false)}
        />
      )}

      {/* Delete confirmation modal */}
      <DeleteConfirmModal
        isOpen={!!pendingDeleteId}
        title="Delete Player"
        description="This will permanently remove the player from the league."
        onConfirm={handleDelete}
        onCancel={() => setPendingDeleteId(null)}
      />

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div style={styles.overlay}>
            <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }} className="card" style={styles.modal}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={styles.modalTitle}>{editingPlayer ? 'Edit Player' : 'New Player'}</h3>
                <button style={styles.closeBtn} onClick={() => setIsModalOpen(false)}><X size={18} /></button>
              </div>

              <form onSubmit={handleSubmit} style={styles.form}>
                {/* Photo upload */}
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Profile Photo</label>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{
                      width: 80, height: 80, borderRadius: '50%', border: '2px dashed var(--border)',
                      background: '#F9FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      overflow: 'hidden', flexShrink: 0,
                    }}>
                      {preview
                        ? <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        : <UserCircle2 size={36} color="#C4B5FD" />}
                    </div>
                    <div onClick={() => fileRef.current?.click()} style={{
                      flex: 1, border: '2px dashed var(--border)', borderRadius: 12,
                      padding: '16px', textAlign: 'center', cursor: 'pointer', background: '#FAFAFF',
                    }}>
                      <Upload size={18} color="var(--primary)" style={{ margin: '0 auto 6px' }} />
                      <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)', margin: 0 }}>Click to upload</p>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Passport-size photo</p>
                    </div>
                    <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
                  </div>
                </div>

                {/* Name */}
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Full Name *</label>
                  <input style={styles.input} value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Mohamed Salah" required />
                </div>

                {/* Team + Jersey */}
                <div style={styles.row}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Team *</label>
                    <select style={styles.input} value={formData.team_id}
                      onChange={(e) => setFormData({ ...formData, team_id: e.target.value })} required>
                      <option value="">Select team</option>
                      {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Jersey #</label>
                    <input style={styles.input} type="number" min="1" max="99"
                      value={formData.jersey_number}
                      onChange={(e) => setFormData({ ...formData, jersey_number: e.target.value })}
                      placeholder="e.g. 10" />
                  </div>
                </div>

                {/* Position */}
                <div style={styles.inputGroup}>
                  <label style={styles.label}>Position</label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {POSITIONS.map(pos => (
                      <button key={pos.code} type="button"
                        onClick={() => setFormData({ ...formData, position: pos.code })}
                        style={{
                          padding: '8px 14px', borderRadius: '8px', cursor: 'pointer',
                          border: `2px solid ${formData.position === pos.code ? 'var(--primary)' : 'var(--border)'}`,
                          background: formData.position === pos.code ? 'var(--bg-lavender)' : '#fff',
                          color: formData.position === pos.code ? 'var(--primary)' : 'var(--text-muted)',
                          fontWeight: 600, fontSize: '13px',
                        }}>
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={styles.modalActions}>
                  <button type="button" style={styles.cancelBtn} onClick={() => setIsModalOpen(false)}>Cancel</button>
                  <button type="submit" style={styles.submitBtn} disabled={saving}>
                    {saving ? 'Saving...' : editingPlayer ? 'Save Changes' : 'Add Player'}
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
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: '24px', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.5px' },
  subtitle: { fontSize: '14px', color: 'var(--text-muted)', marginTop: '4px' },
  addBtn: {
    display: 'flex', alignItems: 'center', gap: '8px',
    padding: '12px 20px', borderRadius: '12px',
    backgroundColor: 'var(--primary)', color: '#FFF',
    fontWeight: '700', fontSize: '14px', cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(168, 85, 247, 0.2)',
  },
  chip: { padding: '7px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: 600, border: '1.5px solid var(--border)', color: 'var(--text-muted)', background: '#fff', cursor: 'pointer' },
  chipActive: { borderColor: 'var(--primary)', color: 'var(--primary)', background: 'var(--bg-lavender)' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' },
  card: { padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', textAlign: 'center', position: 'relative' },
  photoWrap: { width: '60px', height: '60px', borderRadius: '50%', overflow: 'hidden', border: '2px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F9FAFB' },
  photo: { width: '100%', height: '100%', objectFit: 'cover' },
  info: { display: 'flex', flexDirection: 'column', gap: '3px' },
  playerName: { fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' },
  playerMeta: { fontSize: '11.5px', color: 'var(--primary)', fontWeight: 600 },
  playerTeam: { fontSize: '10.5px', color: 'var(--text-muted)' },
  jersey: { position: 'absolute', top: '14px', right: '14px', background: 'var(--bg-lavender)', color: 'var(--primary)', fontSize: '12px', fontWeight: 800, padding: '3px 8px', borderRadius: '8px' },
  actions: { display: 'flex', gap: '8px', marginTop: '4px' },
  iconBtn: { width: '28px', height: '28px', borderRadius: '8px', background: 'var(--bg-lavender)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  loadingText: { textAlign: 'center', padding: '60px', color: 'var(--text-muted)' },
  overlay: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' },
  modal: { width: '100%', maxWidth: '520px', padding: '32px', maxHeight: '90vh', overflowY: 'auto' },
  modalTitle: { fontSize: '20px', fontWeight: 800, color: 'var(--text-main)' },
  closeBtn: { width: '32px', height: '32px', borderRadius: '8px', background: 'var(--bg-lavender)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-muted)' },
  form: { display: 'flex', flexDirection: 'column', gap: '20px' },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' },
  input: { width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1.5px solid var(--border)', fontSize: '14px', background: '#F9FAFB', outline: 'none', boxSizing: 'border-box' },
  modalActions: { display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' },
  cancelBtn: { padding: '11px 20px', borderRadius: '10px', fontSize: '14px', fontWeight: 600, color: 'var(--text-muted)', cursor: 'pointer' },
  submitBtn: { padding: '11px 24px', borderRadius: '10px', fontSize: '14px', fontWeight: 700, background: 'var(--primary)', color: '#FFF', cursor: 'pointer' },
};

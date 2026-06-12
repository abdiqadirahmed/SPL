import React, { useCallback, useState } from 'react';
import Cropper from 'react-easy-crop';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, Check, X } from 'lucide-react';

interface Area { x: number; y: number; width: number; height: number; }

interface ImageCropModalProps {
  imageSrc: string;           // raw base64 source to crop
  onSave: (cropped: string) => void;
  onCancel: () => void;
  aspectRatio?: number;       // default 1 (square for avatars)
}

// ── draw the cropped canvas and return a base64 PNG ──────────────────────────
async function getCroppedImg(imageSrc: string, pixelCrop: Area, outputSize = 400): Promise<string> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.src = imageSrc;
    img.onload = () => resolve(img);
    img.onerror = reject;
  });

  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d')!;

  // Draw the cropped region scaled to outputSize × outputSize
  ctx.drawImage(
    image,
    pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height,
    0, 0, outputSize, outputSize,
  );

  return canvas.toDataURL('image/jpeg', 0.92);
}

export function ImageCropModal({ imageSrc, onSave, onCancel, aspectRatio = 1 }: ImageCropModalProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const onCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleSave = async () => {
    if (!croppedAreaPixels) return;
    const cropped = await getCroppedImg(imageSrc, croppedAreaPixels);
    onSave(cropped);
  };

  return (
    <div style={overlay}>
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        style={modal}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text-main)' }}>Crop Photo</h3>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
              Drag to reposition · Pinch or use slider to zoom
            </p>
          </div>
          <button onClick={onCancel} style={iconBtn}><X size={16} color="var(--text-muted)" /></button>
        </div>

        {/* Crop area */}
        <div style={{ position: 'relative', height: 340, borderRadius: 12, overflow: 'hidden', background: '#111' }}>
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={aspectRatio}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        {/* Zoom slider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20 }}>
          <ZoomOut size={18} color="var(--text-muted)" />
          <input
            type="range"
            min={1} max={3} step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            style={{ flex: 1, accentColor: 'var(--primary)' }}
          />
          <ZoomIn size={18} color="var(--text-muted)" />
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
          <button onClick={onCancel} style={cancelBtn}>Cancel</button>
          <button onClick={handleSave} style={saveBtn}>
            <Check size={16} /> Apply Crop
          </button>
        </div>
      </motion.div>
    </div>
  );
}

const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
  backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center',
  justifyContent: 'center', zIndex: 300, padding: 20,
};
const modal: React.CSSProperties = {
  background: '#fff', borderRadius: 16, padding: 28,
  width: '100%', maxWidth: 480,
  boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
};
const iconBtn: React.CSSProperties = {
  width: 32, height: 32, borderRadius: 8, background: 'var(--bg-lavender)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', border: 'none',
};
const cancelBtn: React.CSSProperties = {
  padding: '10px 18px', borderRadius: 10, fontSize: 14, fontWeight: 600,
  color: 'var(--text-muted)', background: 'var(--bg-lavender)', border: 'none', cursor: 'pointer',
};
const saveBtn: React.CSSProperties = {
  padding: '10px 20px', borderRadius: 10, fontSize: 14, fontWeight: 700,
  background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer',
  display: 'flex', alignItems: 'center', gap: 6,
};

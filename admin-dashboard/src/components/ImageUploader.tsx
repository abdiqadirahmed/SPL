import React, { useRef, useState } from 'react';
import { UploadCloud, X } from 'lucide-react';

interface ImageUploaderProps {
  value: string;             // current base64 or URL
  onChange: (base64: string) => void;
  label?: string;
  hint?: string;
  size?: 'sm' | 'md';       // sm = compact for logos, md = larger for portraits
}

export function ImageUploader({ value, onChange, label, hint, size = 'md' }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const previewSize = size === 'sm' ? 72 : 100;

  const readFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) onChange(e.target.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) readFile(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
  };

  return (
    <div>
      {label && <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '10px' }}>{label}</p>}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {/* Preview */}
        <div
          style={{
            width: previewSize,
            height: previewSize,
            borderRadius: size === 'sm' ? '12px' : '50%',
            border: '2px dashed var(--border)',
            overflow: 'hidden',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#F9FAFB',
            position: 'relative',
          }}
        >
          {value ? (
            <>
              <img
                src={value}
                alt="preview"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <button
                type="button"
                onClick={() => onChange('')}
                style={{
                  position: 'absolute', top: 2, right: 2,
                  background: 'rgba(0,0,0,0.55)', border: 'none', borderRadius: '50%',
                  width: 20, height: 20, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', cursor: 'pointer',
                }}
              >
                <X size={12} color="#fff" />
              </button>
            </>
          ) : (
            <UploadCloud size={24} color="#C4B5FD" />
          )}
        </div>

        {/* Drop zone / trigger */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          style={{
            flex: 1,
            border: `2px dashed ${dragging ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: '12px',
            padding: '20px',
            textAlign: 'center',
            cursor: 'pointer',
            background: dragging ? 'var(--bg-lavender)' : '#FAFAFF',
            transition: 'all 0.2s',
          }}
        >
          <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)', marginBottom: '4px' }}>
            Click to upload or drag & drop
          </p>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {hint || 'PNG, JPG, WEBP (max 5 MB)'}
          </p>
        </div>

        {/* Hidden input */}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleChange}
        />
      </div>
    </div>
  );
}

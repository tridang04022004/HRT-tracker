import React, { useRef } from 'react';
import { usePitchAnalysis } from '../../hooks/usePitchAnalysis.ts';
import type { PitchResult } from '../../hooks/usePitchAnalysis.ts';
import { Mic, Square, Folder } from 'lucide-react';

interface Props {
  onResult: (result: PitchResult) => void;
}

export default function VoiceRecorder({ onResult }: Props) {
  const { recording, processing, error, startRecording, stopRecording, analyzeFile } = usePitchAnalysis();
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleToggle() {
    if (recording) {
      const result = await stopRecording();
      onResult(result);
    } else {
      await startRecording();
    }
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const result = await analyzeFile(file);
    onResult(result);
    e.target.value = '';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Record button */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <button
          onClick={handleToggle}
          disabled={processing}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 20px',
            borderRadius: 24,
            border: 'none',
            background: recording ? 'var(--color-danger)' : 'var(--color-blue)',
            color: '#fff',
            fontWeight: 600,
            fontSize: 14,
            cursor: processing ? 'not-allowed' : 'pointer',
            opacity: processing ? 0.6 : 1,
            transition: 'background 0.2s',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center' }}>
            {recording ? <Square size={18} fill="currentColor" /> : <Mic size={18} />}
          </span>
          {recording ? 'Stop recording' : 'Start recording'}
        </button>

        {recording && (
          <span style={{ fontSize: 13, color: 'var(--color-danger)', fontWeight: 500 }}>
            ● Recording…
          </span>
        )}
        {processing && (
          <span style={{ fontSize: 13, color: 'var(--color-muted)' }}>
            Analyzing pitch…
          </span>
        )}
      </div>

      {/* Upload */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 13, color: 'var(--color-muted)' }}>or</span>
        <button
          className="btn-ghost"
          onClick={() => fileRef.current?.click()}
          disabled={recording || processing}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Folder size={14} /> Upload audio file
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          style={{ display: 'none' }}
          onChange={handleFile}
        />
        <span style={{ fontSize: 12, color: 'var(--color-muted)' }}>(.wav, .mp3, .ogg, .webm)</span>
      </div>

      {error && (
        <p style={{ fontSize: 13, color: 'var(--color-danger)' }}>{error}</p>
      )}
    </div>
  );
}

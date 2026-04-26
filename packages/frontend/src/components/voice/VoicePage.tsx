import React from 'react';
import { Mic } from 'lucide-react';

export default function VoicePage() {
  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Voice Pitch</h1>
        <p className="page-subtitle">Track your vocal pitch changes over time</p>
      </div>
      <div style={{
        textAlign: 'center',
        padding: '64px 24px',
        color: 'var(--color-muted)',
      }}>
        <div style={{ marginBottom: 14, opacity: 0.35, display: 'flex', justifyContent: 'center' }}>
          <Mic size={40} />
        </div>
        <p style={{ fontSize: 15, fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}>Coming soon</p>
        <p style={{ fontSize: 13, maxWidth: 280, margin: '0 auto', lineHeight: 1.6 }}>
          Voice pitch tracking will be implemented in a future update.
        </p>
      </div>
    </div>
  );
}

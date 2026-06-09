import React, { useEffect, useState } from 'react';
import { useEEGStore } from '../store/eeg';
import { ThresholdAlert, ThresholdMetric } from '../types';

const METRIC_INFO: Record<ThresholdMetric, { label: string; icon: string; color: string }> = {
  focus: { label: '专注度', icon: '🎯', color: '#1976d2' },
  relaxation: { label: '放松度', icon: '🍃', color: '#388e3c' },
  fatigue: { label: '疲劳度', icon: '😴', color: '#d32f2f' },
};

const AlertItem: React.FC<{ alert: ThresholdAlert; onDismiss: (id: string) => void }> = ({ alert, onDismiss }) => {
  const [visible, setVisible] = useState(false);
  const info = METRIC_INFO[alert.metric];

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(alert.id), 300);
    }, 5000);
    return () => clearTimeout(timer);
  }, [alert.id, onDismiss]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '10px',
        padding: '12px 14px',
        background: '#fff',
        borderRadius: '10px',
        boxShadow: `0 4px 16px ${info.color}30, 0 0 0 1px ${info.color}20`,
        borderLeft: `4px solid ${info.color}`,
        transform: visible ? 'translateX(0)' : 'translateX(120%)',
        opacity: visible ? 1 : 0,
        transition: 'transform 0.3s ease-out, opacity 0.3s ease-out',
        maxWidth: '320px',
        cursor: 'pointer',
      }}
      onClick={() => { setVisible(false); setTimeout(() => onDismiss(alert.id), 300); }}
    >
      <div style={{
        fontSize: '24px',
        lineHeight: 1,
        flexShrink: 0,
        animation: 'alertShake 0.5s ease-in-out',
      }}>
        {info.icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
          <span style={{ fontSize: '13px', fontWeight: 700, color: info.color }}>
            {info.label}
          </span>
          <span style={{
            fontSize: '11px',
            fontWeight: 600,
            color: '#fff',
            background: info.color,
            padding: '1px 6px',
            borderRadius: '8px',
          }}>
            {alert.direction === 'above' ? '超出上限' : '低于下限'}
          </span>
        </div>
        <div style={{ fontSize: '12px', color: '#666' }}>
          当前值 <span style={{ fontWeight: 700, color: info.color, fontSize: '16px' }}>{alert.value.toFixed(1)}</span>
        </div>
        <div style={{ fontSize: '10px', color: '#bbb', marginTop: '2px' }}>
          {new Date(alert.timestamp).toLocaleTimeString()}
        </div>
      </div>
      <div style={{
        fontSize: '14px',
        color: '#ccc',
        flexShrink: 0,
        lineHeight: 1,
      }}>
        ✕
      </div>
    </div>
  );
};

export const ThresholdNotification: React.FC = () => {
  const { thresholdAlerts, dismissAlert, clearAlerts } = useEEGStore();
  const [historyOpen, setHistoryOpen] = useState(false);
  const activeAlerts = thresholdAlerts.slice(0, 5);

  if (thresholdAlerts.length === 0 && !historyOpen) return null;

  return (
    <>
      <div style={{
        position: 'fixed',
        top: '16px',
        right: '16px',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        pointerEvents: 'none',
      }}>
        {activeAlerts.map((alert) => (
          <div key={alert.id} style={{ pointerEvents: 'auto' }}>
            <AlertItem alert={alert} onDismiss={dismissAlert} />
          </div>
        ))}

        {thresholdAlerts.length > 0 && (
          <div style={{ pointerEvents: 'auto', display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
            <button
              onClick={() => setHistoryOpen(!historyOpen)}
              style={{
                padding: '4px 10px',
                background: 'rgba(0,0,0,0.7)',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '11px',
                cursor: 'pointer',
              }}
            >
              {historyOpen ? '收起' : `全部 (${thresholdAlerts.length})`}
            </button>
            <button
              onClick={clearAlerts}
              style={{
                padding: '4px 10px',
                background: 'rgba(0,0,0,0.7)',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '11px',
                cursor: 'pointer',
              }}
            >
              清空
            </button>
          </div>
        )}
      </div>

      {historyOpen && thresholdAlerts.length > 5 && (
        <div style={{
          position: 'fixed',
          top: '16px',
          right: '360px',
          zIndex: 9998,
          width: '280px',
          maxHeight: '400px',
          overflow: 'auto',
          background: '#fff',
          borderRadius: '10px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
          padding: '12px',
        }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#333', marginBottom: '8px' }}>
            全部提醒记录
          </div>
          {thresholdAlerts.map((alert) => {
            const info = METRIC_INFO[alert.metric];
            return (
              <div
                key={alert.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px',
                  borderRadius: '6px',
                  borderLeft: `3px solid ${info.color}`,
                  background: `${info.color}08`,
                  marginBottom: '6px',
                  cursor: 'pointer',
                }}
                onClick={() => dismissAlert(alert.id)}
              >
                <span style={{ fontSize: '14px' }}>{info.icon}</span>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: info.color }}>{info.label}</span>
                  <span style={{ fontSize: '11px', color: '#888', marginLeft: '6px' }}>
                    {alert.direction === 'above' ? '偏高' : '偏低'} {alert.value.toFixed(1)}
                  </span>
                </div>
                <span style={{ fontSize: '10px', color: '#bbb' }}>
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <style>{`
        @keyframes alertShake {
          0%, 100% { transform: rotate(0deg); }
          20% { transform: rotate(-8deg); }
          40% { transform: rotate(8deg); }
          60% { transform: rotate(-4deg); }
          80% { transform: rotate(4deg); }
        }
      `}</style>
    </>
  );
};

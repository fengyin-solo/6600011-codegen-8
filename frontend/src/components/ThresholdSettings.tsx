import React, { useState } from 'react';
import { useEEGStore } from '../store/eeg';
import { ThresholdConfig, ThresholdMetric } from '../types';

const METRIC_LABELS: Record<ThresholdMetric, { label: string; icon: string; color: string }> = {
  focus: { label: '专注度', icon: '🎯', color: '#1976d2' },
  relaxation: { label: '放松度', icon: '🍃', color: '#388e3c' },
  fatigue: { label: '疲劳度', icon: '😴', color: '#d32f2f' },
};

export const ThresholdSettings: React.FC = () => {
  const { thresholdConfig, updateThresholdConfig, brainState } = useEEGStore();
  const [expanded, setExpanded] = useState(false);
  const [localConfig, setLocalConfig] = useState<ThresholdConfig>(thresholdConfig);

  const handleToggleEnabled = (metric: ThresholdMetric) => {
    const updated: ThresholdConfig = {
      ...localConfig,
      [metric]: {
        ...localConfig[metric],
        enabled: !localConfig[metric].enabled,
      },
    };
    setLocalConfig(updated);
    updateThresholdConfig(updated);
  };

  const handleMinChange = (metric: ThresholdMetric, value: number) => {
    const clamped = Math.max(0, Math.min(value, localConfig[metric].max - 1));
    const updated: ThresholdConfig = {
      ...localConfig,
      [metric]: { ...localConfig[metric], min: clamped },
    };
    setLocalConfig(updated);
    updateThresholdConfig(updated);
  };

  const handleMaxChange = (metric: ThresholdMetric, value: number) => {
    const clamped = Math.min(100, Math.max(value, localConfig[metric].min + 1));
    const updated: ThresholdConfig = {
      ...localConfig,
      [metric]: { ...localConfig[metric], max: clamped },
    };
    setLocalConfig(updated);
    updateThresholdConfig(updated);
  };

  const getExceedStatus = (metric: ThresholdMetric): 'above' | 'below' | null => {
    if (!brainState || !localConfig[metric].enabled) return null;
    const val = brainState[metric];
    if (val > localConfig[metric].max) return 'above';
    if (val < localConfig[metric].min) return 'below';
    return null;
  };

  return (
    <div style={{ padding: '16px', background: '#fff', borderRadius: '12px', margin: '16px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }}
        onClick={() => setExpanded(!expanded)}
      >
        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>🔔</span>
          阈值提醒设置
        </h3>
        <span style={{
          fontSize: '12px',
          color: '#666',
          background: '#f0f0f0',
          padding: '2px 8px',
          borderRadius: '10px',
          transition: 'transform 0.2s',
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
          display: 'inline-block',
        }}>
          ▼
        </span>
      </div>

      {expanded && (
        <div style={{ marginTop: '16px' }}>
          <div style={{
            padding: '10px 14px',
            background: '#e3f2fd',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '12px',
            color: '#1565c0',
            lineHeight: '1.6',
          }}>
            设定各项指标的正常范围。当实时数值超出设定范围时，将立即弹出提醒通知。
          </div>

          {(Object.keys(METRIC_LABELS) as ThresholdMetric[]).map((metric) => {
            const meta = METRIC_LABELS[metric];
            const range = localConfig[metric];
            const exceed = getExceedStatus(metric);
            const currentValue = brainState ? brainState[metric] : null;

            return (
              <div
                key={metric}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  border: exceed
                    ? `2px solid ${meta.color}`
                    : '1px solid #e8e8e8',
                  marginBottom: '12px',
                  background: exceed
                    ? `${meta.color}08`
                    : '#fafafa',
                  transition: 'border-color 0.3s, background 0.3s',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '18px' }}>{meta.icon}</span>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#333' }}>{meta.label}</span>
                    {exceed && (
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#fff',
                        background: meta.color,
                        padding: '1px 8px',
                        borderRadius: '10px',
                        animation: 'alertBlink 1s infinite',
                      }}>
                        {exceed === 'above' ? '偏高' : '偏低'}
                      </span>
                    )}
                  </div>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: range.enabled ? meta.color : '#999',
                  }}>
                    <div
                      onClick={(e) => { e.stopPropagation(); handleToggleEnabled(metric); }}
                      style={{
                        width: '36px',
                        height: '20px',
                        borderRadius: '10px',
                        background: range.enabled ? meta.color : '#ccc',
                        position: 'relative',
                        transition: 'background 0.2s',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <div style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        background: '#fff',
                        position: 'absolute',
                        top: '2px',
                        left: range.enabled ? '18px' : '2px',
                        transition: 'left 0.2s',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                      }} />
                    </div>
                    {range.enabled ? '已启用' : '已禁用'}
                  </label>
                </div>

                {range.enabled && (
                  <>
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '8px' }}>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '11px', color: '#888', marginBottom: '4px', display: 'block' }}>下限</label>
                        <input
                          type="number"
                          min={0}
                          max={99}
                          value={range.min}
                          onChange={(e) => handleMinChange(metric, parseInt(e.target.value) || 0)}
                          style={{
                            width: '100%',
                            padding: '6px 10px',
                            border: '1px solid #ddd',
                            borderRadius: '6px',
                            fontSize: '13px',
                            boxSizing: 'border-box',
                            outline: 'none',
                          }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '11px', color: '#888', marginBottom: '4px', display: 'block' }}>上限</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={range.max}
                          onChange={(e) => handleMaxChange(metric, parseInt(e.target.value) || 100)}
                          style={{
                            width: '100%',
                            padding: '6px 10px',
                            border: '1px solid #ddd',
                            borderRadius: '6px',
                            fontSize: '13px',
                            boxSizing: 'border-box',
                            outline: 'none',
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ position: 'relative', height: '6px', background: '#e0e0e0', borderRadius: '3px', overflow: 'visible' }}>
                      <div style={{
                        position: 'absolute',
                        left: `${range.min}%`,
                        right: `${100 - range.max}%`,
                        top: 0,
                        height: '100%',
                        background: `${meta.color}40`,
                        borderRadius: '3px',
                      }} />
                      {currentValue !== null && (
                        <div style={{
                          position: 'absolute',
                          left: `${Math.min(100, Math.max(0, currentValue))}%`,
                          top: '-3px',
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          background: exceed ? meta.color : '#fff',
                          border: `2px solid ${exceed ? meta.color : '#666'}`,
                          transform: 'translateX(-50%)',
                          transition: 'left 0.3s, background 0.3s, border-color 0.3s',
                        }} />
                      )}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#aaa', marginTop: '4px' }}>
                      <span>0</span>
                      <span style={{ color: meta.color }}>正常: {range.min} - {range.max}</span>
                      <span>100</span>
                    </div>
                  </>
                )}
              </div>
            );
          })}

          <style>{`
            @keyframes alertBlink {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.5; }
            }
          `}</style>
        </div>
      )}
    </div>
  );
};

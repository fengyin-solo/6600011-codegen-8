import { create } from 'zustand';
import { EEGData, BandPower, BrainState, CorrelationData, Recording, RecordingFrame, PlaybackState, ThresholdConfig, ThresholdAlert, ThresholdMetric } from '../types';

const STORAGE_KEY = 'eeg_recordings';
const THRESHOLD_KEY = 'eeg_threshold_config';

const DEFAULT_THRESHOLD: ThresholdConfig = {
  focus: { enabled: true, min: 0, max: 80 },
  relaxation: { enabled: true, min: 0, max: 70 },
  fatigue: { enabled: true, min: 0, max: 60 },
};

const loadThresholdConfig = (): ThresholdConfig => {
  try {
    const stored = localStorage.getItem(THRESHOLD_KEY);
    return stored ? JSON.parse(stored) : DEFAULT_THRESHOLD;
  } catch {
    return DEFAULT_THRESHOLD;
  }
};

const saveThresholdConfig = (config: ThresholdConfig) => {
  try {
    localStorage.setItem(THRESHOLD_KEY, JSON.stringify(config));
  } catch {}
};

const loadRecordings = (): Recording[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

const saveRecordings = (recordings: Recording[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recordings));
  } catch {}
};

interface EEGState {
  eegData: EEGData | null;
  selectedChannel: string;
  bandPower: BandPower | null;
  isStreaming: boolean;
  brainState: BrainState | null;
  correlationData: CorrelationData | null;
  isRecording: boolean;
  recordingStartTime: number;
  currentRecordingFrames: RecordingFrame[];
  recordings: Recording[];
  playbackMode: boolean;
  activeRecording: Recording | null;
  playbackState: PlaybackState;
  thresholdConfig: ThresholdConfig;
  thresholdAlerts: ThresholdAlert[];
  setEEGData: (d: EEGData | null) => void;
  setChannel: (c: string) => void;
  setBandPower: (b: BandPower | null) => void;
  setStreaming: (v: boolean) => void;
  setBrainState: (s: BrainState | null) => void;
  setCorrelationData: (c: CorrelationData | null) => void;
  startRecording: () => void;
  stopRecording: (name: string) => void;
  addRecordingFrame: (eeg: EEGData, bands: BandPower, brainState: BrainState) => void;
  deleteRecording: (id: string) => void;
  enterPlaybackMode: (recording: Recording) => void;
  exitPlaybackMode: () => void;
  setPlaybackTime: (time: number) => void;
  togglePlayback: () => void;
  setPlaybackPlaying: (playing: boolean) => void;
  updateThresholdConfig: (config: ThresholdConfig) => void;
  dismissAlert: (id: string) => void;
  clearAlerts: () => void;
}

export const useEEGStore = create<EEGState>((set, get) => ({
  eegData: null,
  selectedChannel: 'Fp1',
  bandPower: null,
  isStreaming: false,
  brainState: null,
  correlationData: null,
  isRecording: false,
  recordingStartTime: 0,
  currentRecordingFrames: [],
  recordings: loadRecordings(),
  playbackMode: false,
  activeRecording: null,
  playbackState: {
    isPlaying: false,
    currentTime: 0,
    currentFrame: null,
  },
  thresholdConfig: loadThresholdConfig(),
  thresholdAlerts: [],
  setEEGData: (d) => set({ eegData: d }),
  setChannel: (c) => set({ selectedChannel: c }),
  setBandPower: (b) => set({ bandPower: b }),
  setStreaming: (v) => set({ isStreaming: v }),
  setBrainState: (s) => {
    const { thresholdConfig, thresholdAlerts } = get();
    const newAlerts: ThresholdAlert[] = [];
    if (s) {
      const metrics: { key: ThresholdMetric; value: number }[] = [
        { key: 'focus', value: s.focus },
        { key: 'relaxation', value: s.relaxation },
        { key: 'fatigue', value: s.fatigue },
      ];
      for (const { key, value } of metrics) {
        const range = thresholdConfig[key];
        if (!range.enabled) continue;
        if (value > range.max) {
          newAlerts.push({
            id: `alert_${Date.now()}_${key}_above`,
            metric: key,
            value,
            direction: 'above',
            timestamp: Date.now(),
          });
        } else if (value < range.min) {
          newAlerts.push({
            id: `alert_${Date.now()}_${key}_below`,
            metric: key,
            value,
            direction: 'below',
            timestamp: Date.now(),
          });
        }
      }
    }
    const existingIds = new Set(thresholdAlerts.map(a => a.id));
    const uniqueNew = newAlerts.filter(a => !existingIds.has(a.id));
    set({
      brainState: s,
      thresholdAlerts: uniqueNew.length > 0 ? [...uniqueNew, ...thresholdAlerts].slice(0, 50) : thresholdAlerts,
    });
  },
  setCorrelationData: (c) => set({ correlationData: c }),
  startRecording: () => {
    const { selectedChannel } = get();
    set({
      isRecording: true,
      recordingStartTime: Date.now(),
      currentRecordingFrames: [],
      playbackMode: false,
      activeRecording: null,
    });
  },
  stopRecording: (name: string) => {
    const { currentRecordingFrames, recordingStartTime, selectedChannel } = get();
    if (currentRecordingFrames.length === 0) {
      set({ isRecording: false, currentRecordingFrames: [] });
      return;
    }
    const endTime = Date.now();
    const duration = (endTime - recordingStartTime) / 1000;
    const newRecording: Recording = {
      id: `rec_${endTime}`,
      name: name || `录制 ${new Date(recordingStartTime).toLocaleString()}`,
      channel: selectedChannel,
      startTime: recordingStartTime,
      endTime,
      duration,
      frames: currentRecordingFrames,
    };
    const recordings = [...get().recordings, newRecording];
    saveRecordings(recordings);
    set({
      isRecording: false,
      recordingStartTime: 0,
      currentRecordingFrames: [],
      recordings,
    });
  },
  addRecordingFrame: (eeg, bands, brainState) => {
    const { isRecording, recordingStartTime, currentRecordingFrames } = get();
    if (!isRecording) return;
    const relativeTime = (Date.now() - recordingStartTime) / 1000;
    const frame: RecordingFrame = { relativeTime, eeg, bands, brainState };
    set({ currentRecordingFrames: [...currentRecordingFrames, frame] });
  },
  deleteRecording: (id) => {
    const recordings = get().recordings.filter(r => r.id !== id);
    saveRecordings(recordings);
    const { activeRecording } = get();
    if (activeRecording?.id === id) {
      set({ recordings, playbackMode: false, activeRecording: null });
    } else {
      set({ recordings });
    }
  },
  enterPlaybackMode: (recording) => {
    if (recording.frames.length === 0) return;
    set({
      playbackMode: true,
      activeRecording: recording,
      playbackState: {
        isPlaying: false,
        currentTime: 0,
        currentFrame: recording.frames[0],
      },
      eegData: recording.frames[0].eeg,
      bandPower: recording.frames[0].bands,
      brainState: recording.frames[0].brainState,
    });
  },
  exitPlaybackMode: () => {
    set({
      playbackMode: false,
      activeRecording: null,
      playbackState: {
        isPlaying: false,
        currentTime: 0,
        currentFrame: null,
      },
    });
  },
  setPlaybackTime: (time) => {
    const { activeRecording } = get();
    if (!activeRecording || activeRecording.frames.length === 0) return;
    const frames = activeRecording.frames;
    let frameIndex = 0;
    for (let i = 0; i < frames.length; i++) {
      if (frames[i].relativeTime <= time) {
        frameIndex = i;
      } else {
        break;
      }
    }
    const frame = frames[frameIndex];
    set({
      playbackState: {
        ...get().playbackState,
        currentTime: time,
        currentFrame: frame,
      },
      eegData: frame.eeg,
      bandPower: frame.bands,
      brainState: frame.brainState,
    });
  },
  togglePlayback: () => {
    const { playbackState } = get();
    set({
      playbackState: {
        ...playbackState,
        isPlaying: !playbackState.isPlaying,
      },
    });
  },
  setPlaybackPlaying: (playing) => {
    set({
      playbackState: {
        ...get().playbackState,
        isPlaying: playing,
      },
    });
  },
  updateThresholdConfig: (config) => {
    saveThresholdConfig(config);
    set({ thresholdConfig: config });
  },
  dismissAlert: (id) => {
    set({ thresholdAlerts: get().thresholdAlerts.filter(a => a.id !== id) });
  },
  clearAlerts: () => {
    set({ thresholdAlerts: [] });
  },
}));

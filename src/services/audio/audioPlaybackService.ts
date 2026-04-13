import { createId } from '../../utils/id';
import type { PadAssignment, PlaybackItem, Sound, TriggerSource } from '../../types/models';
import { soundLibraryService } from '../soundLibrary/soundLibraryService';

export interface PlayRequest {
  sound: Sound;
  pad: PadAssignment;
  sourceTrigger: TriggerSource;
}

type PlaybackListener = (items: PlaybackItem[]) => void;
type PreviewListener = (soundId: string | null) => void;

export interface AudioPlaybackService {
  ensureReady(): Promise<void>;
  setMasterVolume(value: number): void;
  play(request: PlayRequest): Promise<void>;
  preview(sound: Sound): Promise<void>;
  stopPreview(): void;
  stopPad(padId: number): void;
  stopAll(): void;
  subscribe(listener: PlaybackListener): () => void;
  subscribePreview(listener: PreviewListener): () => void;
}

class WebAudioPlaybackService implements AudioPlaybackService {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private activeByPlaybackId = new Map<string, { source: AudioBufferSourceNode; gain: GainNode; item: PlaybackItem }>();
  private listeners = new Set<PlaybackListener>();
  private previewListeners = new Set<PreviewListener>();
  private activePreview: { soundId: string; source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private pendingMasterVolume = 0.85;

  async ensureReady(): Promise<void> {
    if (!this.audioContext) {
      this.audioContext = new AudioContext({ latencyHint: 'interactive' });
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = this.pendingMasterVolume;
      this.masterGain.connect(this.audioContext.destination);
    }
    if (this.audioContext.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch {
        // Resume can be blocked until the next user gesture. Playback will retry later.
      }
    }
  }

  setMasterVolume(value: number): void {
    this.pendingMasterVolume = value;
    if (this.masterGain) {
      this.masterGain.gain.value = value;
    }
  }

  async play({ sound, pad, sourceTrigger }: PlayRequest): Promise<void> {
    await this.ensureReady();
    if (!this.audioContext || !this.masterGain) {
      throw new Error('Audio context not available');
    }

    const existingItems = this.getItems().filter((item) => item.padId === pad.padId && item.status === 'playing');
    if (pad.behaviorMode === 'ignore' && existingItems.length > 0) {
      return;
    }
    if (pad.behaviorMode === 'toggle-stop' && existingItems.length > 0) {
      this.stopPad(pad.padId);
      return;
    }
    if (pad.behaviorMode === 'restart' && existingItems.length > 0) {
      this.stopPad(pad.padId);
    }

    const audioBuffer = await this.loadBuffer(sound);
    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    const gain = this.audioContext.createGain();
    source.connect(gain);
    gain.connect(this.masterGain);

    const item: PlaybackItem = {
      id: createId('playback'),
      soundId: sound.id,
      padId: pad.padId,
      startedAt: new Date().toISOString(),
      status: 'playing',
      sourceTrigger,
      soundName: sound.name
    };

    this.activeByPlaybackId.set(item.id, { source, gain, item });
    this.emit();

    source.onended = () => {
      const current = this.activeByPlaybackId.get(item.id);
      if (!current) {
        return;
      }
      current.item.status = 'stopped';
      this.activeByPlaybackId.delete(item.id);
      this.emit();
    };

    source.start(0);
  }

  async preview(sound: Sound): Promise<void> {
    await this.ensureReady();
    if (!this.audioContext || !this.masterGain) {
      throw new Error('Audio context not available');
    }

    if (this.activePreview?.soundId === sound.id) {
      this.stopPreview();
      return;
    }

    this.stopPreview();

    const audioBuffer = await this.loadBuffer(sound);
    const source = this.audioContext.createBufferSource();
    source.buffer = audioBuffer;
    const gain = this.audioContext.createGain();
    source.connect(gain);
    gain.connect(this.masterGain);

    this.activePreview = { soundId: sound.id, source, gain };
    this.emitPreview();

    source.onended = () => {
      if (this.activePreview?.source !== source) {
        return;
      }
      this.activePreview = null;
      this.emitPreview();
    };

    source.start(0);
  }

  stopPreview(): void {
    if (!this.activePreview) {
      return;
    }
    const current = this.activePreview;
    this.activePreview = null;
    current.source.stop();
    this.emitPreview();
  }

  stopPad(padId: number): void {
    for (const [playbackId, active] of this.activeByPlaybackId.entries()) {
      if (active.item.padId === padId) {
        active.source.stop();
        this.activeByPlaybackId.delete(playbackId);
      }
    }
    this.emit();
  }

  stopAll(): void {
    this.stopPreview();
    for (const [playbackId, active] of this.activeByPlaybackId.entries()) {
      active.source.stop();
      this.activeByPlaybackId.delete(playbackId);
    }
    this.emit();
  }

  subscribe(listener: PlaybackListener): () => void {
    this.listeners.add(listener);
    listener(this.getItems());
    return () => {
      this.listeners.delete(listener);
    };
  }

  subscribePreview(listener: PreviewListener): () => void {
    this.previewListeners.add(listener);
    listener(this.activePreview?.soundId ?? null);
    return () => {
      this.previewListeners.delete(listener);
    };
  }

  private async loadBuffer(sound: Sound): Promise<AudioBuffer> {
    const cached = this.bufferCache.get(sound.id);
    if (cached) {
      return cached;
    }
    if (!this.audioContext) {
      throw new Error('Audio context not initialized');
    }

    const blob = await soundLibraryService.getBlob(sound.id);
    if (!blob) {
      throw new Error(`Missing audio blob for ${sound.name}`);
    }

    const decoded = await this.audioContext.decodeAudioData(await blob.arrayBuffer());
    this.bufferCache.set(sound.id, decoded);
    return decoded;
  }

  private getItems(): PlaybackItem[] {
    return Array.from(this.activeByPlaybackId.values()).map((entry) => entry.item);
  }

  private emit(): void {
    const items = this.getItems();
    this.listeners.forEach((listener) => listener(items));
  }

  private emitPreview(): void {
    const soundId = this.activePreview?.soundId ?? null;
    this.previewListeners.forEach((listener) => listener(soundId));
  }
}

export const audioPlaybackService: AudioPlaybackService = new WebAudioPlaybackService();

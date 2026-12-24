// Pure Web Audio API 8-bit chiptune sound effects and music sequencer.

type NoteName = string;

const NOTE_FREQS: Record<NoteName, number> = {
  R: 0,
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Db3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Gb3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Db4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Gb4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Db5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Gb5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98,
};

interface StageTrack {
  bpm: number;
  lead: NoteName[];
  bass: NoteName[];
}

const STAGE_TRACKS: StageTrack[] = [
  // Stage 1: Sunny Meadow Ruins — bright adventurous melody
  {
    bpm: 148,
    lead: [
      'E5', 'R', 'G5', 'A5', 'R', 'G5', 'E5', 'C5',
      'D5', 'R', 'F5', 'E5', 'R', 'D5', 'C5', 'R',
      'E5', 'R', 'G5', 'B5', 'A5', 'R', 'G5', 'E5',
      'F5', 'E5', 'D5', 'C5', 'D5', 'R', 'R', 'R',
      'G5', 'R', 'E5', 'C5', 'A4', 'R', 'C5', 'E5',
      'F5', 'R', 'D5', 'B4', 'G4', 'R', 'B4', 'D5',
      'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5',
      'D5', 'R', 'G4', 'R', 'C5', 'R', 'R', 'R',
    ],
    bass: [
      'C3', 'R', 'G3', 'R', 'C3', 'R', 'G3', 'R',
      'F3', 'R', 'C3', 'R', 'G3', 'R', 'D3', 'R',
      'A2', 'R', 'E3', 'R', 'A2', 'R', 'E3', 'R',
      'F3', 'R', 'C3', 'R', 'G3', 'R', 'G2', 'R',
      'C3', 'R', 'G3', 'R', 'A2', 'R', 'E3', 'R',
      'D3', 'R', 'A2', 'R', 'G2', 'R', 'D3', 'R',
      'C3', 'R', 'E3', 'R', 'F3', 'R', 'G3', 'R',
      'G2', 'R', 'D3', 'R', 'C3', 'R', 'G2', 'R',
    ],
  },
  // Stage 2: Amber Canyon — warm driving groove
  {
    bpm: 156,
    lead: [
      'A4', 'C5', 'E5', 'R', 'D5', 'C5', 'B4', 'R',
      'G4', 'B4', 'D5', 'R', 'C5', 'B4', 'A4', 'R',
      'A4', 'C5', 'E5', 'G5', 'F5', 'R', 'E5', 'D5',
      'E5', 'R', 'D5', 'C5', 'B4', 'R', 'R', 'R',
      'F5', 'R', 'E5', 'C5', 'D5', 'R', 'C5', 'A4',
      'G4', 'A4', 'B4', 'D5', 'C5', 'R', 'B4', 'G4',
      'A4', 'R', 'C5', 'E5', 'F5', 'E5', 'D5', 'B4',
      'A4', 'R', 'E4', 'R', 'A4', 'R', 'R', 'R',
    ],
    bass: [
      'A2', 'R', 'E3', 'R', 'A2', 'R', 'E3', 'R',
      'G2', 'R', 'D3', 'R', 'G2', 'R', 'D3', 'R',
      'F2', 'R', 'C3', 'R', 'F2', 'R', 'C3', 'R',
      'E2', 'R', 'B2', 'R', 'E2', 'R', 'B2', 'R',
      'D3', 'R', 'A2', 'R', 'D3', 'R', 'A2', 'R',
      'G2', 'R', 'D3', 'R', 'C3', 'R', 'G2', 'R',
      'F2', 'R', 'C3', 'R', 'E2', 'R', 'B2', 'R',
      'A2', 'R', 'E2', 'R', 'A2', 'R', 'E2', 'R',
    ],
  },
  // Stage 3: Starlight Spire — mystical nocturnal arpeggio
  {
    bpm: 138,
    lead: [
      'E5', 'B4', 'G4', 'B4', 'F5', 'C5', 'A4', 'C5',
      'E5', 'B4', 'G4', 'B4', 'D5', 'B4', 'G4', 'R',
      'C5', 'G4', 'E4', 'G4', 'D5', 'A4', 'F4', 'A4',
      'E5', 'C5', 'B4', 'A4', 'B4', 'R', 'R', 'R',
      'G5', 'R', 'F5', 'E5', 'D5', 'R', 'C5', 'B4',
      'A4', 'R', 'C5', 'E5', 'D5', 'R', 'B4', 'G4',
      'C5', 'D5', 'E5', 'G5', 'F5', 'E5', 'D5', 'C5',
      'B4', 'R', 'E5', 'R', 'E4', 'R', 'R', 'R',
    ],
    bass: [
      'E2', 'R', 'B2', 'R', 'F2', 'R', 'C3', 'R',
      'E2', 'R', 'B2', 'R', 'G2', 'R', 'D3', 'R',
      'C3', 'R', 'G2', 'R', 'D3', 'R', 'A2', 'R',
      'E2', 'R', 'A2', 'R', 'B2', 'R', 'B2', 'R',
      'E2', 'R', 'B2', 'R', 'G2', 'R', 'D3', 'R',
      'A2', 'R', 'E3', 'R', 'G2', 'R', 'D3', 'R',
      'C3', 'R', 'G3', 'R', 'F2', 'R', 'C3', 'R',
      'B2', 'R', 'B2', 'R', 'E2', 'R', 'R', 'R',
    ],
  },
  // Stage 4: Citadel Keep — heroic boss tension
  {
    bpm: 164,
    lead: [
      'D5', 'R', 'D5', 'F5', 'E5', 'R', 'D5', 'C5',
      'Bb4', 'R', 'D5', 'F5', 'E5', 'R', 'C5', 'A4',
      'D5', 'R', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5',
      'Bb4', 'A4', 'G4', 'A4', 'A4', 'R', 'R', 'R',
      'F5', 'R', 'E5', 'D5', 'G5', 'R', 'F5', 'E5',
      'A5', 'R', 'G5', 'F5', 'E5', 'R', 'C5', 'A4',
      'D5', 'F5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5',
      'D5', 'R', 'A4', 'R', 'D5', 'R', 'R', 'R',
    ],
    bass: [
      'D2', 'D2', 'A2', 'R', 'D2', 'D2', 'A2', 'R',
      'Bb2', 'R', 'F2', 'R', 'C3', 'R', 'G2', 'R',
      'D2', 'D2', 'A2', 'R', 'F2', 'R', 'C3', 'R',
      'G2', 'R', 'D3', 'R', 'A2', 'A2', 'E2', 'R',
      'D2', 'D2', 'A2', 'R', 'G2', 'R', 'D3', 'R',
      'F2', 'R', 'C3', 'R', 'A2', 'R', 'E2', 'R',
      'Bb2', 'R', 'F2', 'R', 'C3', 'R', 'A2', 'R',
      'D2', 'A2', 'D3', 'R', 'D2', 'R', 'R', 'R',
    ],
  },
  // Stage 5: Obsidian Caldera — volcanic march
  {
    bpm: 162,
    lead: [
      'E5', 'R', 'Eb5', 'E5', 'G5', 'R', 'F5', 'E5',
      'C5', 'R', 'B4', 'C5', 'E5', 'R', 'D5', 'C5',
      'B4', 'R', 'E5', 'G5', 'A5', 'R', 'G5', 'F5',
      'E5', 'Eb5', 'E5', 'B4', 'B4', 'R', 'R', 'R',
      'G5', 'R', 'F5', 'E5', 'F5', 'R', 'E5', 'D5',
      'E5', 'R', 'C5', 'A4', 'B4', 'R', 'E5', 'R',
      'C5', 'D5', 'E5', 'G5', 'F5', 'E5', 'Eb5', 'B4',
      'E5', 'R', 'B4', 'R', 'E5', 'R', 'R', 'R',
    ],
    bass: [
      'E2', 'E2', 'B2', 'R', 'E2', 'E2', 'B2', 'R',
      'C3', 'R', 'G2', 'R', 'A2', 'R', 'E2', 'R',
      'B2', 'R', 'F2', 'R', 'C3', 'R', 'G2', 'R',
      'E2', 'E2', 'B2', 'R', 'B2', 'R', 'B2', 'R',
      'C3', 'R', 'G2', 'R', 'D3', 'R', 'A2', 'R',
      'E2', 'R', 'A2', 'R', 'B2', 'R', 'E2', 'R',
      'A2', 'R', 'E3', 'R', 'B2', 'R', 'B2', 'R',
      'E2', 'B2', 'E3', 'R', 'E2', 'R', 'R', 'R',
    ],
  },
  // Track 5: Dedicated 8-bit Boss Battle Theme
  {
    bpm: 176,
    lead: [
      'A5', 'E5', 'C5', 'E5', 'A5', 'G5', 'F5', 'E5',
      'D5', 'F5', 'A5', 'F5', 'E5', 'D5', 'C5', 'B4',
      'A4', 'C5', 'E5', 'A5', 'G5', 'E5', 'F5', 'D5',
      'E5', 'Ab5', 'B5', 'E5', 'E5', 'R', 'R', 'R',
      'C6', 'B5', 'A5', 'G5', 'F5', 'E5', 'D5', 'C5',
      'D5', 'F5', 'A5', 'G5', 'F5', 'E5', 'D5', 'B4',
      'A4', 'C5', 'E5', 'A5', 'B5', 'A5', 'Ab5', 'E5',
      'A5', 'E5', 'C5', 'B4', 'A4', 'R', 'R', 'R',
    ],
    bass: [
      'A2', 'A2', 'E3', 'A2', 'A2', 'A2', 'E3', 'A2',
      'D3', 'D3', 'A2', 'D3', 'G2', 'G2', 'D3', 'G2',
      'F2', 'F2', 'C3', 'F2', 'D3', 'D3', 'A2', 'D3',
      'E2', 'E2', 'B2', 'E2', 'E2', 'B2', 'E3', 'R',
      'A2', 'A2', 'E3', 'A2', 'F2', 'F2', 'C3', 'F2',
      'D3', 'D3', 'A2', 'D3', 'G2', 'G2', 'B2', 'G2',
      'F2', 'F2', 'C3', 'F2', 'E2', 'E2', 'B2', 'E2',
      'A2', 'E3', 'A2', 'E2', 'A2', 'R', 'R', 'R',
    ],
  },
  // Track 6: Cozy Campfire Hearth Theme — gentle dusk arpeggio
  {
    bpm: 92,
    lead: [
      'E4', 'R', 'G4', 'R', 'B4', 'R', 'A4', 'G4',
      'E4', 'R', 'D4', 'R', 'E4', 'R', 'R', 'R',
      'C4', 'R', 'E4', 'R', 'G4', 'R', 'F4', 'E4',
      'D4', 'R', 'G4', 'R', 'F4', 'R', 'E4', 'R',
      'A4', 'R', 'G4', 'R', 'E4', 'R', 'D4', 'C4',
      'D4', 'R', 'E4', 'R', 'G4', 'R', 'R', 'R',
      'F4', 'R', 'E4', 'R', 'D4', 'R', 'C4', 'R',
      'D4', 'R', 'B3', 'R', 'C4', 'R', 'R', 'R',
    ],
    bass: [
      'C3', 'R', 'R', 'R', 'G2', 'R', 'R', 'R',
      'A2', 'R', 'R', 'R', 'E2', 'R', 'R', 'R',
      'F2', 'R', 'R', 'R', 'C3', 'R', 'R', 'R',
      'G2', 'R', 'R', 'R', 'D3', 'R', 'R', 'R',
      'A2', 'R', 'R', 'R', 'E2', 'R', 'R', 'R',
      'F2', 'R', 'R', 'R', 'C3', 'R', 'G2', 'R',
      'D3', 'R', 'R', 'R', 'A2', 'R', 'R', 'R',
      'G2', 'R', 'R', 'R', 'C3', 'R', 'R', 'R',
    ],
  },
  // Track 7: Frostpeak Keep — crystalline glacial citadel synth
  {
    bpm: 150,
    lead: [
      'A5', 'E5', 'C5', 'E5', 'G5', 'R', 'F5', 'E5',
      'D5', 'A4', 'F4', 'A4', 'E5', 'R', 'C5', 'R',
      'F5', 'C5', 'A4', 'C5', 'G5', 'D5', 'B4', 'D5',
      'E5', 'B4', 'Ab4', 'B4', 'E5', 'R', 'R', 'R',
      'C6', 'G5', 'E5', 'G5', 'B5', 'F5', 'D5', 'F5',
      'A5', 'E5', 'C5', 'E5', 'G5', 'R', 'E5', 'C5',
      'D5', 'F5', 'A5', 'C6', 'B5', 'A5', 'G5', 'E5',
      'A5', 'R', 'E5', 'R', 'A5', 'R', 'R', 'R',
    ],
    bass: [
      'A2', 'R', 'E3', 'R', 'G2', 'R', 'D3', 'R',
      'F2', 'R', 'C3', 'R', 'C3', 'R', 'G2', 'R',
      'D3', 'R', 'A2', 'R', 'G2', 'R', 'D3', 'R',
      'E2', 'R', 'B2', 'R', 'E2', 'B2', 'E3', 'R',
      'C3', 'R', 'G3', 'R', 'G2', 'R', 'D3', 'R',
      'A2', 'R', 'E3', 'R', 'C3', 'R', 'G2', 'R',
      'D3', 'R', 'A2', 'R', 'E2', 'R', 'B2', 'R',
      'A2', 'E3', 'A2', 'R', 'A2', 'R', 'R', 'R',
    ],
  },
];

import type { BossVariant } from './types';

export class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxMuted = false;
  private musicMuted = false;
  private sfxVolume = 0.85;
  private musicVolume = 0.75;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentTrack = 0;
  private musicPlaying = false;
  private savedTrackBeforeCampfire: { track: number; playing: boolean } | null = null;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxMuted ? 0 : this.sfxVolume;
      this.musicGain.gain.value = this.musicMuted ? 0 : this.musicVolume;
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(muted ? 0 : this.sfxVolume, this.ctx.currentTime);
    }
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(muted ? 0 : this.musicVolume, this.ctx.currentTime);
    }
    if (muted) {
      this.stopMusicLoop();
    } else if (this.musicPlaying) {
      this.startMusicLoop();
    }
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxMuted ? 0 : this.sfxVolume, this.ctx.currentTime);
    }
  }

  public setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.musicMuted ? 0 : this.musicVolume, this.ctx.currentTime);
    }
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public startMusic(trackIndex: number): void {
    this.currentTrack = trackIndex % STAGE_TRACKS.length;
    this.musicPlaying = true;
    this.musicStep = 0;
    if (!this.musicMuted) {
      this.startMusicLoop();
    }
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    this.stopMusicLoop();
  }

  public setTrack(trackIndex: number): void {
    const next = trackIndex % STAGE_TRACKS.length;
    if (next === this.currentTrack) return;
    this.currentTrack = next;
    this.musicStep = 0;
    if (this.musicPlaying && !this.musicMuted) {
      this.startMusicLoop();
    }
  }

  public startCampfireMusic(): void {
    this.unlock();
    if (!this.savedTrackBeforeCampfire) {
      this.savedTrackBeforeCampfire = { track: this.currentTrack, playing: this.musicPlaying };
    }
    this.startMusic(6);
  }

  public stopCampfireMusic(): void {
    const prev = this.savedTrackBeforeCampfire;
    this.savedTrackBeforeCampfire = null;
    if (prev && prev.playing) {
      this.startMusic(prev.track);
    } else if (prev) {
      this.currentTrack = prev.track;
      this.stopMusic();
    } else if (this.currentTrack === 6) {
      this.stopMusic();
    }
  }

  private startMusicLoop(): void {
    this.stopMusicLoop();
    const track = STAGE_TRACKS[this.currentTrack];
    const stepMs = (60 / track.bpm / 2) * 1000;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.musicMuted || !this.musicPlaying) {
        return;
      }
      const now = this.ctx.currentTime;
      const idx = this.musicStep % track.lead.length;
      const leadNote = track.lead[idx];
      const bassNote = track.bass[idx];
      const dur = stepMs / 1000 * 0.85;

      if (this.currentTrack === 6) {
        // Gentle warm lute/hearth voice + soft ember crackle
        if (leadNote !== 'R') {
          const freq = NOTE_FREQS[leadNote];
          if (freq) {
            this.playTone(freq, freq, dur * 1.45, 'triangle', 0.055, now, 'music');
          }
        }
        if (bassNote !== 'R') {
          const freq = NOTE_FREQS[bassNote];
          if (freq) {
            this.playTone(freq, freq, dur * 2.2, 'sine', 0.06, now, 'music');
          }
        }
        if (Math.random() < 0.24) {
          this.playNoise(0.018 + Math.random() * 0.014, 0.014, 2400 + Math.random() * 1400, now, 'music');
        }
      } else {
        if (leadNote !== 'R') {
          const freq = NOTE_FREQS[leadNote];
          if (freq) {
            this.playTone(freq, freq, dur, 'square', 0.032, now, 'music');
          }
        }
        if (bassNote !== 'R') {
          const freq = NOTE_FREQS[bassNote];
          if (freq) {
            this.playTone(freq, freq, dur * 0.95, 'triangle', 0.065, now, 'music');
          }
        }
        // Subtle 8-bit hi-hat tick on off-beats
        if (idx % 2 === 1) {
          this.playNoise(0.025, 0.015, 3800, now, 'music');
        } else if (idx % 4 === 0) {
          this.playTone(115, 48, 0.06, 'triangle', 0.055, now, 'music');
        }
      }
      this.musicStep += 1;
    }, stepMs);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 0.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    startTime?: number,
    channel: 'sfx' | 'music' = 'sfx',
  ): void {
    if (!this.ctx) return;
    const now = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    const dest = channel === 'music' ? this.musicGain ?? this.ctx.destination : this.sfxGain ?? this.ctx.destination;
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private playNoise(
    duration: number,
    volume: number,
    highpassHz = 1200,
    startTime?: number,
    channel: 'sfx' | 'music' = 'sfx',
  ): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = startTime ?? this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpassHz, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    source.connect(filter);
    filter.connect(gain);
    const dest = channel === 'music' ? this.musicGain ?? this.ctx.destination : this.sfxGain ?? this.ctx.destination;
    gain.connect(dest);
    source.start(now);
    source.stop(now + duration + 0.01);
  }

  public playJump(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(190, 520, 0.12, 'square', 0.075, now);
  }

  public playSpring(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(220, 740, 0.18, 'square', 0.08, now);
    this.playTone(330, 880, 0.2, 'triangle', 0.06, now + 0.03);
  }

  public playSlash(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.09, 0.085, 1600, now);
    this.playTone(620, 180, 0.09, 'sawtooth', 0.055, now);
  }

  public playCoin(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(987.77, 987.77, 0.06, 'square', 0.065, now);
    this.playTone(1318.51, 1318.51, 0.14, 'square', 0.065, now + 0.055);
  }

  public playGem(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(783.99, 783.99, 0.06, 'square', 0.065, now);
    this.playTone(1046.5, 1046.5, 0.06, 'square', 0.065, now + 0.05);
    this.playTone(1567.98, 1567.98, 0.18, 'square', 0.065, now + 0.1);
  }

  public playHeart(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(523.25, 523.25, 0.07, 'triangle', 0.1, now);
    this.playTone(659.25, 659.25, 0.07, 'triangle', 0.1, now + 0.06);
    this.playTone(783.99, 1046.5, 0.18, 'square', 0.06, now + 0.12);
  }

  public playStomp(combo = 1): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const mult = Math.min(1.6, 1 + (combo - 1) * 0.15);
    this.playTone(180 * mult, 60, 0.09, 'square', 0.09, now);
    this.playTone(260 * mult, 520 * mult, 0.09, 'square', 0.065, now + 0.05);
    this.playNoise(0.05, 0.05, 900, now);
  }

  public playEnemyDefeat(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.09, 0.08, 700, now);
    this.playTone(420, 110, 0.14, 'square', 0.07, now);
  }

  public playCrateBreak(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.11, 0.1, 600, now);
    this.playTone(210, 75, 0.11, 'square', 0.07, now);
  }

  public playHurt(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(280, 95, 0.18, 'sawtooth', 0.085, now);
    this.playNoise(0.12, 0.06, 500, now);
  }

  public playBossHit(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(160, 55, 0.16, 'sawtooth', 0.1, now);
    this.playTone(460, 220, 0.12, 'square', 0.06, now);
    this.playNoise(0.1, 0.09, 550, now);
  }

  public playBossSlam(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(120, 38, 0.24, 'triangle', 0.15, now);
    this.playNoise(0.2, 0.11, 220, now);
  }

  public playCheckpoint(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(523.25, 523.25, 0.08, 'square', 0.065, now);
    this.playTone(659.25, 659.25, 0.08, 'square', 0.065, now + 0.07);
    this.playTone(783.99, 783.99, 0.08, 'square', 0.065, now + 0.14);
    this.playTone(1046.5, 1046.5, 0.22, 'square', 0.07, now + 0.21);
  }

  public playStageClear(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes: Array<[NoteName, number, number]> = [
      ['C5', 0, 0.09],
      ['E5', 0.09, 0.09],
      ['G5', 0.18, 0.09],
      ['C6', 0.27, 0.22],
      ['G5', 0.5, 0.09],
      ['C6', 0.6, 0.32],
    ];
    for (const [n, offset, dur] of notes) {
      this.playTone(NOTE_FREQS[n], NOTE_FREQS[n], dur, 'square', 0.07, now + offset);
      this.playTone(NOTE_FREQS[n] / 2, NOTE_FREQS[n] / 2, dur, 'triangle', 0.06, now + offset);
    }
  }

  public playGameOver(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes: Array<[NoteName, number, number]> = [
      ['E5', 0, 0.16],
      ['D5', 0.17, 0.16],
      ['C5', 0.34, 0.16],
      ['A4', 0.52, 0.38],
    ];
    for (const [n, offset, dur] of notes) {
      this.playTone(NOTE_FREQS[n], NOTE_FREQS[n] * 0.94, dur, 'square', 0.07, now + offset);
    }
  }

  public playSelect(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(659.25, 880, 0.07, 'square', 0.055, now);
  }

  public playAchievement(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes: Array<[NoteName, number, number]> = [
      ['G5', 0, 0.075],
      ['B5', 0.07, 0.075],
      ['D6', 0.14, 0.085],
      ['G6', 0.22, 0.24],
    ];
    for (const [n, offset, dur] of notes) {
      this.playTone(NOTE_FREQS[n], NOTE_FREQS[n], dur, 'square', 0.068, now + offset);
      this.playTone(NOTE_FREQS[n] / 2, NOTE_FREQS[n] / 2, dur, 'triangle', 0.055, now + offset);
    }
  }

  public playPowerup(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes: Array<[NoteName, number, number]> = [
      ['E5', 0, 0.06],
      ['G5', 0.055, 0.06],
      ['C6', 0.11, 0.07],
      ['E6', 0.175, 0.18],
    ];
    for (const [n, offset, dur] of notes) {
      this.playTone(NOTE_FREQS[n], NOTE_FREQS[n], dur, 'square', 0.065, now + offset);
    }
  }

  public playFireball(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(540, 190, 0.11, 'sawtooth', 0.065, now);
    this.playNoise(0.08, 0.055, 1100, now);
  }

  public playShieldBreak(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.14, 0.095, 2200, now);
    this.playTone(980, 320, 0.16, 'triangle', 0.09, now);
    this.playTone(640, 180, 0.15, 'square', 0.055, now + 0.04);
  }

  public playSecret(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes: Array<[NoteName, number, number]> = [
      ['G5', 0, 0.09],
      ['Gb5', 0.085, 0.09],
      ['Eb5', 0.17, 0.09],
      ['A4', 0.255, 0.09],
      ['Ab4', 0.34, 0.09],
      ['E5', 0.425, 0.1],
      ['Ab5', 0.52, 0.11],
      ['C6', 0.625, 0.28],
    ];
    for (const [n, offset, dur] of notes) {
      this.playTone(NOTE_FREQS[n], NOTE_FREQS[n], dur, 'square', 0.06, now + offset);
    }
  }

  public playDash(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.08, 0.075, 2000, now);
    this.playTone(460, 210, 0.1, 'triangle', 0.075, now);
  }

  public playFloorUp(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes: Array<[NoteName, number, number]> = [
      ['C5', 0, 0.065],
      ['E5', 0.06, 0.065],
      ['G5', 0.12, 0.065],
      ['C6', 0.18, 0.16],
    ];
    for (const [n, offset, dur] of notes) {
      this.playTone(NOTE_FREQS[n], NOTE_FREQS[n], dur, 'square', 0.06, now + offset);
    }
  }

  public playPogo(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(390, 920, 0.11, 'triangle', 0.085, now);
    this.playTone(580, 1180, 0.09, 'square', 0.05, now + 0.02);
  }

  public playParry(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.045, 0.08, 3600, now);
    this.playTone(1174.66, 1567.98, 0.09, 'square', 0.065, now);
    this.playTone(1567.98, 2093.0, 0.14, 'triangle', 0.075, now + 0.045);
  }

  public playDashStrike(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.11, 0.1, 2400, now);
    this.playTone(840, 240, 0.12, 'sawtooth', 0.075, now);
    this.playTone(520, 980, 0.08, 'square', 0.045, now + 0.02);
  }

  public playCrumble(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.12, 0.075, 450, now);
    this.playTone(150, 62, 0.12, 'triangle', 0.08, now);
  }

  public playTurretFire(): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.playTone(460, 165, 0.1, 'square', 0.06, now);
    this.playNoise(0.07, 0.045, 1400, now);
  }

  public playBossTelegraph(variant: BossVariant): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (variant === 'spire') {
      this.playTone(440, 880, 0.16, 'triangle', 0.075, now);
      this.playTone(660, 1180, 0.14, 'square', 0.045, now + 0.05);
    } else if (variant === 'canyon') {
      this.playTone(170, 320, 0.18, 'sawtooth', 0.08, now);
    } else if (variant === 'meadow') {
      this.playTone(260, 520, 0.15, 'square', 0.065, now);
    } else if (variant === 'volcano') {
      this.playTone(140, 480, 0.18, 'sawtooth', 0.085, now);
      this.playTone(280, 660, 0.16, 'square', 0.055, now + 0.06);
    } else if (variant === 'frost') {
      this.playTone(587.33, 1174.66, 0.15, 'triangle', 0.08, now);
      this.playTone(880, 1567.98, 0.14, 'square', 0.05, now + 0.045);
    } else {
      this.playTone(190, 420, 0.12, 'square', 0.075, now);
      this.playTone(280, 560, 0.14, 'sawtooth', 0.055, now + 0.08);
    }
  }

  public playBossCast(variant: BossVariant): void {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (variant === 'spire') {
      this.playTone(880, 340, 0.14, 'square', 0.065, now);
    } else if (variant === 'meadow') {
      this.playTone(360, 150, 0.12, 'triangle', 0.08, now);
    } else if (variant === 'volcano') {
      this.playNoise(0.16, 0.1, 600, now);
      this.playTone(290, 95, 0.18, 'sawtooth', 0.085, now);
    } else if (variant === 'frost') {
      this.playNoise(0.09, 0.08, 3200, now);
      this.playTone(1318.51, 523.25, 0.15, 'triangle', 0.075, now);
    } else {
      this.playNoise(0.11, 0.085, 800, now);
      this.playTone(240, 110, 0.13, 'sawtooth', 0.07, now);
    }
  }
}

export const sound = new RetroAudioEngine();

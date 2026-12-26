/**
 * Motore audio dell'interfaccia.
 *
 * Tutti i suoni sono sintetizzati in tempo reale con la Web Audio API:
 * nessun file audio esterno, nessun dato finto. Il volume è controllato
 * dalle impostazioni di sistema e la musica ambient è una traccia generativa.
 */

export type UiSound =
  | 'move'
  | 'select'
  | 'back'
  | 'open'
  | 'close'
  | 'error'
  | 'toggle'
  | 'trophy'
  | 'startup'
  | 'shutdown'
  | 'notify'

class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicGain: GainNode | null = null
  private sfxGain: GainNode | null = null
  private reverb: ConvolverNode | null = null
  private ambientVoices: OscillatorNode[] = []
  private ambientLfo: OscillatorNode | null = null
  private musicRunning = false

  private volume = 0.7
  private sfxEnabled = true
  private musicEnabled = true

  /** Crea (una sola volta) il grafo audio. Va chiamato dopo un gesto utente. */
  resume(): void {
    if (!this.ctx) this.build()
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume()
  }

  private build(): void {
    const Ctor: typeof AudioContext =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctor()
    this.ctx = ctx

    this.master = ctx.createGain()
    this.master.gain.value = this.volume
    this.master.connect(ctx.destination)

    this.reverb = ctx.createConvolver()
    this.reverb.buffer = this.makeImpulse(2.2, 2.4)
    const reverbSend = ctx.createGain()
    reverbSend.gain.value = 0.35
    this.reverb.connect(reverbSend)
    reverbSend.connect(this.master)

    this.sfxGain = ctx.createGain()
    this.sfxGain.gain.value = 1
    this.sfxGain.connect(this.master)
    this.sfxGain.connect(this.reverb)

    this.musicGain = ctx.createGain()
    this.musicGain.gain.value = 0
    this.musicGain.connect(this.master)
    this.musicGain.connect(this.reverb)
  }

  private makeImpulse(seconds: number, decay: number): AudioBuffer {
    const ctx = this.ctx as AudioContext
    const rate = ctx.sampleRate
    const length = Math.floor(rate * seconds)
    const buffer = ctx.createBuffer(2, length, rate)
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch)
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay)
      }
    }
    return buffer
  }

  setVolume(v: number): void {
    this.volume = v
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05)
    }
  }

  setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled
  }

  setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled
    if (enabled) this.startAmbient()
    else this.stopAmbient()
  }

  /** Traccia ambient generativa (pad lento) per la home. */
  startAmbient(): void {
    if (!this.musicEnabled) return
    this.resume()
    const ctx = this.ctx
    if (!ctx || !this.musicGain || this.musicRunning) return

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 700
    filter.Q.value = 0.8
    filter.connect(this.musicGain)

    const chord = [110, 164.81, 220, 277.18, 329.63] // La minore con settima
    this.ambientVoices = chord.map((freq, i) => {
      const osc = ctx.createOscillator()
      osc.type = i % 2 === 0 ? 'sine' : 'triangle'
      osc.frequency.value = freq
      osc.detune.value = (i - 2) * 5
      const g = ctx.createGain()
      g.gain.value = 0.16 / (i + 1)
      osc.connect(g)
      g.connect(filter)
      osc.start()
      return osc
    })

    this.ambientLfo = ctx.createOscillator()
    this.ambientLfo.frequency.value = 0.05
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 260
    this.ambientLfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    this.ambientLfo.start()

    this.musicGain.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5)
    this.musicRunning = true
  }

  stopAmbient(): void {
    const ctx = this.ctx
    if (!ctx || !this.musicGain) return
    this.musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.6)
    const voices = this.ambientVoices
    const lfo = this.ambientLfo
    this.ambientVoices = []
    this.ambientLfo = null
    this.musicRunning = false
    window.setTimeout(() => {
      voices.forEach((v) => {
        try {
          v.stop()
        } catch {
          /* già fermo */
        }
      })
      try {
        lfo?.stop()
      } catch {
        /* già fermo */
      }
    }, 1200)
  }

  /** Riproduce un suono dell'interfaccia. */
  play(sound: UiSound): void {
    if (!this.sfxEnabled) return
    this.resume()
    if (!this.ctx || !this.sfxGain) return

    switch (sound) {
      case 'move':
        this.blip(1180, 0.045, 0.05, 'sine')
        break
      case 'select':
        this.blip(520, 0.09, 0.11, 'triangle', 880)
        break
      case 'back':
        this.blip(720, 0.09, 0.10, 'triangle', 420)
        break
      case 'open':
        this.whoosh(0.28, 320, 1600)
        break
      case 'close':
        this.whoosh(0.24, 1400, 300)
        break
      case 'toggle':
        this.blip(960, 0.05, 0.06, 'square')
        break
      case 'error':
        this.blip(180, 0.22, 0.14, 'sawtooth')
        break
      case 'notify':
        this.arpeggio([880, 1174.66], 0.07)
        break
      case 'trophy':
        this.arpeggio([783.99, 987.77, 1174.66, 1567.98], 0.09)
        break
      case 'startup':
        this.whoosh(0.9, 200, 2400)
        window.setTimeout(() => this.arpeggio([261.63, 392, 523.25, 659.25], 0.18), 240)
        break
      case 'shutdown':
        this.whoosh(0.8, 1800, 160)
        break
    }
  }

  private blip(freq: number, duration: number, gain: number, type: OscillatorType, glideTo?: number): void {
    const ctx = this.ctx as AudioContext
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, now + duration)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(gain, now + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(g)
    g.connect(this.sfxGain as GainNode)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  private arpeggio(freqs: number[], step: number): void {
    freqs.forEach((f, i) => {
      window.setTimeout(() => this.blip(f, 0.32, 0.1, 'sine'), i * step * 1000)
    })
  }

  private whoosh(duration: number, from: number, to: number): void {
    const ctx = this.ctx as AudioContext
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(from, now)
    osc.frequency.exponentialRampToValueAtTime(to, now + duration)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, now)
    g.gain.exponentialRampToValueAtTime(0.12, now + duration * 0.2)
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    osc.connect(g)
    g.connect(this.sfxGain as GainNode)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }
}

export const audio = new AudioEngine()

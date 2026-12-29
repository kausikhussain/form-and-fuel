/**
 * BAYLINE Audio Policy (Absolute Production Standard):
 * Zero fake synthesized engine rev recordings are played.
 * No real licensed vehicle engine audio files are installed yet (listed in OWNER_ACTIONS.md).
 * Keeps the experience genuinely silent rather than fabricating engine authenticity.
 */
class BaylineAudio {
  private enabled = false;

  public setEnabled(on: boolean): void {
    this.enabled = on;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playBladesOpen(): void {
    // Silent until real licensed architectural sound assets are added
  }

  public playPassBy(_intensity = 0.4): void {
    // Silent until real licensed automotive audio assets are added
  }

  public playStartLamp(_go = false): void {
    // Silent until real licensed motorsport start-lamp audio is added
  }

  public playTyreScrub(_strength = 0.5): void {
    // Silent until real licensed tyre audio assets are added
  }

  public playLetterKnock(_speed = 1.0): void {
    // Silent until real licensed impact foley assets are added
  }

  public setEngineRpm(_rpm: number, _active: boolean): void {
    // Explicitly no fake sawtooth engine tone — genuine vehicle recordings pending
  }

  public dispose(): void {
    this.enabled = false;
  }
}

export const baylineAudio = new BaylineAudio();

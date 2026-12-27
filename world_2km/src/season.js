export class SeasonState {
  constructor(initial = 'autumn') {
    this.season = initial;
    this.transition = 1;
    this.supported = ['spring', 'summer', 'autumn', 'winter'];
  }

  setSeason(next) {
    if (!this.supported.includes(next) || next === this.season) return false;
    this.season = next;
    this.transition = 0;
    return true;
  }

  update(delta) { this.transition = Math.min(1, this.transition + delta * .8); }

  get snowEnabled() { return this.season === 'winter'; }
  get leafDropEnabled() { return this.season === 'autumn'; }
}

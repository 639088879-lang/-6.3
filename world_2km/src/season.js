export class SeasonState {
  constructor(initial = 'summer') {
    this.supported = ['spring', 'summer', 'autumn', 'winter'];
    if (!this.supported.includes(initial)) throw new RangeError('Unknown season');
    this.season = initial;
    this.transition = 1;
    // Every material, including streamed instances, holds these same objects.
    this.seasonIndex = {value:this.supported.indexOf(initial)};
    this.snow = {value:Number(this.snowEnabled)};
    this.crownSnow = {value:this.snow.value*.92};
  }

  setSeason(next) {
    if (!this.supported.includes(next) || next === this.season) return false;
    this.season = next;
    this.seasonIndex.value = this.supported.indexOf(next);
    this.snow.value = Number(this.snowEnabled);
    this.crownSnow.value = this.snow.value*.92;
    this.transition = 0;
    return true;
  }

  update(delta) { this.transition = Math.min(1, this.transition + delta * .8); }

  get snowEnabled() { return this.season === 'winter'; }
  get leafDropEnabled() { return this.season === 'autumn'; }
}

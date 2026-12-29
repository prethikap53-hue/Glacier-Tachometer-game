const HIGH_SCORE_KEY = 'glacier_tachometer_highscore';

export const Storage = {
  getHighScore() {
    try {
      const val = localStorage.getItem(HIGH_SCORE_KEY);
      return val ? parseInt(val, 10) || 0 : 0;
    } catch {
      return 0;
    }
  },

  saveHighScore(score) {
    try {
      const best = this.getHighScore();
      if (score > best) {
        localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(score)));
        return Math.floor(score);
      }
      return best;
    } catch {
      return score;
    }
  },
};

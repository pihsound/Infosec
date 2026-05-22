/* =============================================================
   storage.js — localStorage 래퍼 (북마크/오답/통계)
   ============================================================= */

const Storage = {
  KEYS: {
    bookmarks: 'ise_bookmarks',
    incorrect: 'ise_incorrect',
    stats: 'ise_stats',
    quizFilter: 'ise_quiz_filter',
    oxFilter: 'ise_ox_filter',
  },

  questionKey(q) {
    return `${q.examSource}|${q.examLevel || ''}|${q.subject}|${q.year}|${q.questionNumber}`;
  },

  _get(k, def) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : def;
    } catch { return def; }
  },
  _set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },

  // 북마크
  getBookmarks() { return this._get(this.KEYS.bookmarks, []); },
  isBookmarked(q) { return this.getBookmarks().includes(this.questionKey(q)); },
  toggleBookmark(q) {
    const list = this.getBookmarks();
    const k = this.questionKey(q);
    const i = list.indexOf(k);
    if (i >= 0) list.splice(i, 1); else list.push(k);
    this._set(this.KEYS.bookmarks, list);
    return list.includes(k);
  },

  // 오답
  getIncorrect() { return this._get(this.KEYS.incorrect, []); },
  markIncorrect(q) {
    const list = this.getIncorrect();
    const k = this.questionKey(q);
    if (!list.includes(k)) {
      list.push(k);
      this._set(this.KEYS.incorrect, list);
    }
  },
  unmarkIncorrect(q) {
    const list = this.getIncorrect();
    const k = this.questionKey(q);
    const i = list.indexOf(k);
    if (i >= 0) {
      list.splice(i, 1);
      this._set(this.KEYS.incorrect, list);
    }
  },

  // 통계
  getStats() {
    return this._get(this.KEYS.stats, {
      totalSolved: 0,
      totalCorrect: 0,
      bySubject: {},  // { 정보보호론: {solved, correct} }
      streakDays: 0,
      lastSolvedDate: null,
    });
  },
  recordAttempt(q, isCorrect) {
    const s = this.getStats();
    s.totalSolved += 1;
    if (isCorrect) s.totalCorrect += 1;
    const subj = q.subject || '기타';
    if (!s.bySubject[subj]) s.bySubject[subj] = { solved: 0, correct: 0 };
    s.bySubject[subj].solved += 1;
    if (isCorrect) s.bySubject[subj].correct += 1;

    // 스트릭
    const today = new Date().toISOString().slice(0, 10);
    if (s.lastSolvedDate !== today) {
      if (s.lastSolvedDate) {
        const last = new Date(s.lastSolvedDate);
        const yest = new Date(); yest.setDate(yest.getDate() - 1);
        if (last.toISOString().slice(0,10) === yest.toISOString().slice(0,10)) {
          s.streakDays += 1;
        } else {
          s.streakDays = 1;
        }
      } else {
        s.streakDays = 1;
      }
      s.lastSolvedDate = today;
    }

    this._set(this.KEYS.stats, s);
  },
  resetStats() {
    localStorage.removeItem(this.KEYS.stats);
  },

  // 필터 저장
  saveFilter(key, f) { this._set(this.KEYS[key] || key, f); },
  loadFilter(key, def) { return this._get(this.KEYS[key] || key, def); },
};

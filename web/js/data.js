/* =============================================================
   data.js — 데이터 로딩 & 캐시
   ============================================================= */

const DataStore = {
  questions: null,
  keywords: null,

  async loadQuestions() {
    if (this.questions) return this.questions;
    const res = await fetch('data/parsed_questions.json');
    this.questions = await res.json();
    return this.questions;
  },

  async loadKeywords() {
    if (this.keywords) return this.keywords;
    const res = await fetch('data/keywords.json');
    this.keywords = await res.json();
    return this.keywords;
  },

  // 메타데이터
  getSources(questions) {
    return [...new Set(questions.map(q => q.examSource))].sort();
  },
  getLevels(questions) {
    return [...new Set(questions.map(q => q.examLevel).filter(Boolean))].sort();
  },
  getSubjects(questions) {
    return [...new Set(questions.map(q => q.subject))].sort();
  },
  getYears(questions) {
    return [...new Set(questions.map(q => q.year))].sort((a,b) => b-a);
  },

  // 필터링
  filter(questions, filter) {
    let r = questions;
    if (filter.sources && filter.sources.length > 0) {
      r = r.filter(q => filter.sources.includes(q.examSource));
    }
    if (filter.levels && filter.levels.length > 0) {
      r = r.filter(q => filter.levels.includes(q.examLevel));
    }
    if (filter.subjects && filter.subjects.length > 0) {
      r = r.filter(q => filter.subjects.includes(q.subject));
    }
    if (filter.yearFrom) r = r.filter(q => q.year >= filter.yearFrom);
    if (filter.yearTo) r = r.filter(q => q.year <= filter.yearTo);

    // 정답 있는 문제만
    if (!filter.includeNoAnswer) {
      r = r.filter(q => q.correctAnswer >= 1 && q.correctAnswer <= 5);
    }

    // 키워드 (태그) 필터
    if (filter.keyword) {
      r = r.filter(q => (q.tags || []).includes(filter.keyword));
    }

    // 북마크
    if (filter.onlyBookmarked) {
      const bm = Storage.getBookmarks();
      r = r.filter(q => bm.includes(Storage.questionKey(q)));
    }

    // 오답만
    if (filter.onlyIncorrect) {
      const wrong = Storage.getIncorrect();
      r = r.filter(q => wrong.includes(Storage.questionKey(q)));
    }

    return r;
  },

  // 정렬 / 개수 제한
  prepareSet(questions, filter) {
    let r = this.filter(questions, filter);

    if (filter.order === 'random') {
      r = [...r].sort(() => Math.random() - 0.5);
    } else if (filter.order === 'byYear') {
      r = [...r].sort((a,b) => {
        if (a.year !== b.year) return b.year - a.year;
        return a.questionNumber - b.questionNumber;
      });
    }

    if (filter.questionCount > 0 && r.length > filter.questionCount) {
      r = r.slice(0, filter.questionCount);
    }
    return r;
  },
};

/* =============================================================
   quiz.js — 4지선다 퀴즈
   ============================================================= */

const State = {
  allQuestions: null,
  filter: null,
  set: [],          // 진행 중인 문제 배열
  index: 0,
  correctCount: 0,
  wrongQuestions: [],
  selectedChoice: null,
  answered: false,
};

const $ = (id) => document.getElementById(id);

async function init() {
  State.allQuestions = await DataStore.loadQuestions();

  // 메타 정보로 칩 채우기
  renderChips('sources', DataStore.getSources(State.allQuestions));
  renderChips('subjects', DataStore.getSubjects(State.allQuestions));
  renderChips('levels', DataStore.getLevels(State.allQuestions));

  // 연도 셀렉트 채우기
  const years = DataStore.getYears(State.allQuestions);
  const yf = $('year-from'), yt = $('year-to');
  years.forEach(y => {
    yf.add(new Option(y + '년', y));
    yt.add(new Option(y + '년', y));
  });
  yf.value = Math.min(...years);
  yt.value = Math.max(...years);

  // 저장된 필터 복원
  const saved = Storage.loadFilter('quizFilter', null);
  if (saved) applyFilter(saved);

  attachListeners();
  updateMatchCount();
}

function renderChips(containerId, items) {
  const c = $(containerId);
  c.innerHTML = '';
  items.forEach(item => {
    const el = document.createElement('div');
    el.className = 'chip';
    el.textContent = item || '없음';
    el.dataset.value = item;
    el.addEventListener('click', () => {
      el.classList.toggle('active');
      updateMatchCount();
    });
    c.appendChild(el);
  });
}

function activeChips(containerId) {
  return [...$(containerId).querySelectorAll('.chip.active')].map(el => el.dataset.value);
}

function applyFilter(f) {
  [...$('sources').querySelectorAll('.chip')].forEach(el => {
    if ((f.sources || []).includes(el.dataset.value)) el.classList.add('active');
  });
  [...$('subjects').querySelectorAll('.chip')].forEach(el => {
    if ((f.subjects || []).includes(el.dataset.value)) el.classList.add('active');
  });
  [...$('levels').querySelectorAll('.chip')].forEach(el => {
    if ((f.levels || []).includes(el.dataset.value)) el.classList.add('active');
  });
  if (f.yearFrom) $('year-from').value = f.yearFrom;
  if (f.yearTo) $('year-to').value = f.yearTo;
  if (f.questionCount !== undefined) $('question-count').value = f.questionCount;
  if (f.order) $('order').value = f.order;
  if (f.onlyIncorrect) $('only-incorrect').checked = true;
  if (f.onlyBookmarked) $('only-bookmarked').checked = true;
}

function currentFilter() {
  return {
    sources: activeChips('sources'),
    subjects: activeChips('subjects'),
    levels: activeChips('levels'),
    yearFrom: parseInt($('year-from').value),
    yearTo: parseInt($('year-to').value),
    questionCount: parseInt($('question-count').value),
    order: $('order').value,
    onlyIncorrect: $('only-incorrect').checked,
    onlyBookmarked: $('only-bookmarked').checked,
  };
}

function updateMatchCount() {
  const f = currentFilter();
  const matching = DataStore.filter(State.allQuestions, f);
  $('match-count').textContent = matching.length;
  $('start-btn').disabled = matching.length === 0;
}

function attachListeners() {
  $('year-from').addEventListener('change', updateMatchCount);
  $('year-to').addEventListener('change', updateMatchCount);
  $('question-count').addEventListener('change', updateMatchCount);
  $('only-incorrect').addEventListener('change', updateMatchCount);
  $('only-bookmarked').addEventListener('change', updateMatchCount);

  $('start-btn').addEventListener('click', startQuiz);
  $('restart-btn').addEventListener('click', restartQuiz);
  $('back-setup-btn').addEventListener('click', backToSetup);
  $('next-btn').addEventListener('click', nextQuestion);
  $('bookmark-btn').addEventListener('click', toggleBookmark);
}

function startQuiz() {
  State.filter = currentFilter();
  Storage.saveFilter('quizFilter', State.filter);
  const set = DataStore.prepareSet(State.allQuestions, State.filter);
  if (set.length === 0) {
    alert('조건에 맞는 문제가 없습니다');
    return;
  }
  State.set = set;
  State.index = 0;
  State.correctCount = 0;
  State.wrongQuestions = [];

  $('setup-view').classList.add('hidden');
  $('result-view').classList.add('hidden');
  $('quiz-view').classList.remove('hidden');
  $('bookmark-btn').classList.remove('hidden');
  renderQuestion();
}

function restartQuiz() {
  const set = DataStore.prepareSet(State.allQuestions, State.filter);
  State.set = set;
  State.index = 0;
  State.correctCount = 0;
  State.wrongQuestions = [];
  $('result-view').classList.add('hidden');
  $('quiz-view').classList.remove('hidden');
  $('bookmark-btn').classList.remove('hidden');
  renderQuestion();
}

function backToSetup() {
  $('result-view').classList.add('hidden');
  $('quiz-view').classList.add('hidden');
  $('bookmark-btn').classList.add('hidden');
  $('setup-view').classList.remove('hidden');
  updateMatchCount();
}

function renderQuestion() {
  const q = State.set[State.index];
  State.selectedChoice = null;
  State.answered = false;

  // 진행 표시
  $('quiz-progress-text').textContent = `문제 ${State.index + 1} / ${State.set.length}`;
  $('quiz-score-text').textContent = `정답 ${State.correctCount}`;
  $('progress-fill').style.width = `${((State.index + 1) / State.set.length) * 100}%`;

  // 메타
  $('question-meta').textContent =
    `[${q.examSource} ${q.examLevel || ''} ${q.subject} ${q.year}년 Q${q.questionNumber}]`;
  $('question-text').textContent = q.questionText;

  // 북마크 상태
  $('bookmark-btn').textContent = Storage.isBookmarked(q) ? '★' : '☆';
  $('bookmark-btn').style.color = Storage.isBookmarked(q) ? 'var(--warning)' : '';

  // 보기
  const choicesEl = $('choices');
  choicesEl.innerHTML = '';
  q.choices.forEach((text, i) => {
    const num = i + 1;
    const btn = document.createElement('button');
    btn.className = 'choice';
    btn.innerHTML = `<span class="num">${num}.</span><span class="text">${escapeHtml(text)}</span>`;
    btn.addEventListener('click', () => selectChoice(num, btn));
    choicesEl.appendChild(btn);
  });

  // 해설/다음 버튼 숨김
  $('explanation-area').classList.add('hidden');
  $('explanation-area').innerHTML = '';
  $('next-btn').classList.add('hidden');
}

function selectChoice(num, btn) {
  if (State.answered) return;
  State.selectedChoice = num;
  State.answered = true;

  const q = State.set[State.index];
  const correct = q.correctAnswer;
  const isCorrect = num === correct;
  if (isCorrect) {
    State.correctCount += 1;
    $('quiz-score-text').textContent = `정답 ${State.correctCount}`;
    Storage.unmarkIncorrect(q);
  } else {
    State.wrongQuestions.push(q);
    Storage.markIncorrect(q);
  }
  Storage.recordAttempt(q, isCorrect);

  // 보기 색칠
  const choicesEl = $('choices');
  [...choicesEl.children].forEach((cEl, i) => {
    const n = i + 1;
    cEl.disabled = true;
    if (n === correct) cEl.classList.add('correct');
    else if (n === num) cEl.classList.add('incorrect');
  });

  // 해설 표시
  if (q.explanation) {
    const area = $('explanation-area');
    area.innerHTML = `
      <div class="explanation">
        <div class="explanation-title">💡 해설</div>
        ${escapeHtml(q.explanation)}
      </div>
    `;
    area.classList.remove('hidden');
  }

  // 다음 버튼
  if (State.index < State.set.length - 1) {
    $('next-btn').textContent = '다음 →';
  } else {
    $('next-btn').textContent = '결과 보기';
  }
  $('next-btn').classList.remove('hidden');
}

function nextQuestion() {
  if (State.index < State.set.length - 1) {
    State.index += 1;
    renderQuestion();
    window.scrollTo({top: 0, behavior:'smooth'});
  } else {
    showResult();
  }
}

function showResult() {
  $('quiz-view').classList.add('hidden');
  $('bookmark-btn').classList.add('hidden');
  $('result-view').classList.remove('hidden');

  $('result-correct').textContent = State.correctCount;
  $('result-total').textContent = State.set.length;
  $('result-percent').textContent = Math.round((State.correctCount / State.set.length) * 100);

  // 틀린 문제 리스트
  const wl = $('wrong-list');
  if (State.wrongQuestions.length === 0) {
    wl.innerHTML = '<div class="empty">🎯 만점입니다!</div>';
  } else {
    wl.innerHTML = State.wrongQuestions.map(q => `
      <div style="padding:12px;border-bottom:1px solid var(--border)">
        <div class="question-meta">[${q.examSource} ${q.year}년 Q${q.questionNumber}]</div>
        <div style="font-size:14px;margin-top:4px">${escapeHtml(q.questionText.slice(0, 80))}${q.questionText.length > 80 ? '…' : ''}</div>
        <div style="font-size:13px;color:var(--success);margin-top:4px">정답: ${q.correctAnswer}번 — ${escapeHtml(q.choices[q.correctAnswer-1] || '')}</div>
      </div>
    `).join('');
  }
}

function toggleBookmark() {
  const q = State.set[State.index];
  if (!q) return;
  const bookmarked = Storage.toggleBookmark(q);
  $('bookmark-btn').textContent = bookmarked ? '★' : '☆';
  $('bookmark-btn').style.color = bookmarked ? 'var(--warning)' : '';
}

function escapeHtml(str) {
  return (str || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

init();

/* =============================================================
   ox.js — O/X 퀴즈
   각 4지선다 문제를 "이 보기는 옳다 (O/X)" 형태의 카드로 변환
   ============================================================= */

const S = {
  all: null,
  cards: [],
  idx: 0,
  correct: 0,
  answered: false,
};

const $ = (id) => document.getElementById(id);

async function init() {
  S.all = await DataStore.loadQuestions();

  renderChips('sources', DataStore.getSources(S.all));
  renderChips('subjects', DataStore.getSubjects(S.all));

  const years = DataStore.getYears(S.all);
  const yf = $('year-from'), yt = $('year-to');
  years.forEach(y => {
    yf.add(new Option(y + '년', y));
    yt.add(new Option(y + '년', y));
  });
  yf.value = Math.min(...years);
  yt.value = Math.max(...years);

  $('start-btn').addEventListener('click', start);
  $('o-btn').addEventListener('click', () => answer(true));
  $('x-btn').addEventListener('click', () => answer(false));
  $('next-btn').addEventListener('click', next);
  $('restart-btn').addEventListener('click', start);
  $('back-btn').addEventListener('click', backToSetup);
}

function renderChips(id, items) {
  const c = $(id); c.innerHTML = '';
  items.forEach(item => {
    const el = document.createElement('div');
    el.className = 'chip';
    el.textContent = item || '없음';
    el.dataset.value = item;
    el.addEventListener('click', () => el.classList.toggle('active'));
    c.appendChild(el);
  });
}
function activeChips(id) {
  return [...$(id).querySelectorAll('.chip.active')].map(el => el.dataset.value);
}

// 문제 → O/X 카드들로 변환
function makeCards(filter, count) {
  const qs = DataStore.filter(S.all, filter);
  const cards = [];

  // 각 문제에서 1~2개 카드를 추출 (정답 1개 + 오답 1개 등)
  qs.forEach(q => {
    if (!q.correctAnswer) return;
    // 문제 유형에 따라 statement 의미가 달라짐
    const qt = q.questionText;
    const isNeg = ['옳지 않은','적절하지 않은','아닌','틀린','잘못된'].some(k => qt.includes(k));
    // isNeg: 정답=틀린 보기, 오답=맞는 보기
    // !isNeg: 정답=맞는 보기, 오답=틀린 보기

    q.choices.forEach((choiceText, i) => {
      const num = i + 1;
      const isCorrectChoice = (num === q.correctAnswer);
      // 이 보기가 "옳은 설명"인지 여부
      let isTrueStatement;
      if (isNeg) {
        isTrueStatement = !isCorrectChoice;  // 정답=틀린 보기 → false
      } else {
        isTrueStatement = isCorrectChoice;    // 정답=맞는 보기 → true
      }
      cards.push({
        question: q,
        choiceText,
        choiceNum: num,
        contextPrefix: q.questionText.length > 100 ? '' : q.questionText + '\n\n',
        isTrue: isTrueStatement,
      });
    });
  });

  // 셔플
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards.slice(0, count);
}

function start() {
  const filter = {
    sources: activeChips('sources'),
    subjects: activeChips('subjects'),
    yearFrom: parseInt($('year-from').value),
    yearTo: parseInt($('year-to').value),
  };
  const count = parseInt($('card-count').value);
  const cards = makeCards(filter, count);

  if (cards.length === 0) {
    alert('조건에 맞는 카드가 없습니다');
    return;
  }
  S.cards = cards;
  S.idx = 0;
  S.correct = 0;

  $('setup-view').classList.add('hidden');
  $('result-view').classList.add('hidden');
  $('ox-view').classList.remove('hidden');
  render();
}

function render() {
  const card = S.cards[S.idx];
  S.answered = false;

  $('prog-text').textContent = `카드 ${S.idx + 1} / ${S.cards.length}`;
  $('score-text').textContent = `정답 ${S.correct}`;
  $('progress-fill').style.width = `${((S.idx + 1) / S.cards.length) * 100}%`;

  const q = card.question;
  $('ox-meta').textContent = `[${q.examSource} ${q.year}년 Q${q.questionNumber} · 보기 ${card.choiceNum}]`;
  $('ox-statement').textContent = card.contextPrefix + card.choiceText;

  $('o-btn').disabled = false;
  $('x-btn').disabled = false;
  $('o-btn').classList.remove('chosen','correct','incorrect');
  $('x-btn').classList.remove('chosen','correct','incorrect');
  $('ox-explanation').classList.add('hidden');
  $('ox-explanation').innerHTML = '';
  $('next-btn').classList.add('hidden');
}

function answer(saidTrue) {
  if (S.answered) return;
  S.answered = true;
  const card = S.cards[S.idx];
  const correct = (saidTrue === card.isTrue);
  if (correct) S.correct += 1;

  Storage.recordAttempt(card.question, correct);

  // 버튼 표시
  $('o-btn').disabled = true;
  $('x-btn').disabled = true;
  const chosen = saidTrue ? 'o-btn' : 'x-btn';
  $(chosen).classList.add('chosen');
  if (card.isTrue) $('o-btn').classList.add('correct');
  else $('x-btn').classList.add('correct');
  if (!correct) $(chosen).classList.add('incorrect');

  // 해설
  const q = card.question;
  let msg = card.isTrue ? '✓ 이 보기는 옳은 설명입니다.' : '✗ 이 보기는 틀린 설명입니다.';
  const correctChoiceText = q.choices[q.correctAnswer - 1] || '';
  let ctx = `\n\n원문 문제 정답: ${q.correctAnswer}번\n→ ${correctChoiceText}`;
  if (q.explanation) ctx += `\n\n💡 해설:\n${q.explanation.slice(0, 500)}${q.explanation.length > 500 ? '…' : ''}`;
  const exp = $('ox-explanation');
  exp.innerHTML = `
    <div class="explanation">
      <div class="explanation-title">${msg}</div>
      ${escapeHtml(ctx)}
    </div>
  `;
  exp.classList.remove('hidden');

  $('next-btn').textContent = S.idx < S.cards.length - 1 ? '다음 →' : '결과 보기';
  $('next-btn').classList.remove('hidden');
  $('score-text').textContent = `정답 ${S.correct}`;
}

function next() {
  if (S.idx < S.cards.length - 1) {
    S.idx += 1;
    render();
    window.scrollTo({top:0, behavior:'smooth'});
  } else {
    showResult();
  }
}

function showResult() {
  $('ox-view').classList.add('hidden');
  $('result-view').classList.remove('hidden');
  $('res-correct').textContent = S.correct;
  $('res-total').textContent = S.cards.length;
  $('res-percent').textContent = Math.round((S.correct / S.cards.length) * 100);
}

function backToSetup() {
  $('result-view').classList.add('hidden');
  $('ox-view').classList.add('hidden');
  $('setup-view').classList.remove('hidden');
}

function escapeHtml(str) {
  return (str || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

init();

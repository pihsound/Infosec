/* =============================================================
   dictionary.js — 키워드 사전
   ============================================================= */

const D = {
  keywords: null,
  questions: null,
  activeCategories: new Set(),
  searchTerm: '',
  sortBy: 'frequency',
};

const $ = (id) => document.getElementById(id);

async function init() {
  D.keywords = await DataStore.loadKeywords();
  D.questions = await DataStore.loadQuestions();

  // 카테고리 칩
  const cats = [...new Set(D.keywords.map(k => k.category))];
  const c = $('categories');
  cats.forEach(cat => {
    const el = document.createElement('div');
    el.className = 'chip';
    el.textContent = cat;
    el.dataset.value = cat;
    el.addEventListener('click', () => {
      if (D.activeCategories.has(cat)) {
        D.activeCategories.delete(cat); el.classList.remove('active');
      } else {
        D.activeCategories.add(cat); el.classList.add('active');
      }
      renderList();
    });
    c.appendChild(el);
  });

  $('search').addEventListener('input', e => {
    D.searchTerm = e.target.value.toLowerCase().trim();
    renderList();
  });
  $('sort-by').addEventListener('change', e => {
    D.sortBy = e.target.value;
    renderList();
  });
  $('modal-close').addEventListener('click', closeModal);
  $('modal').addEventListener('click', (e) => {
    if (e.target === $('modal')) closeModal();
  });

  renderList();
}

function filteredKeywords() {
  let r = D.keywords;
  if (D.activeCategories.size > 0) {
    r = r.filter(k => D.activeCategories.has(k.category));
  }
  if (D.searchTerm) {
    r = r.filter(k =>
      k.term.toLowerCase().includes(D.searchTerm) ||
      k.shortDefinition.toLowerCase().includes(D.searchTerm) ||
      k.fullDefinition.toLowerCase().includes(D.searchTerm)
    );
  }
  if (D.sortBy === 'frequency') {
    r = [...r].sort((a,b) => b.examFrequency - a.examFrequency);
  } else if (D.sortBy === 'term') {
    r = [...r].sort((a,b) => a.term.localeCompare(b.term, 'ko'));
  } else if (D.sortBy === 'category') {
    r = [...r].sort((a,b) => a.category.localeCompare(b.category) || b.examFrequency - a.examFrequency);
  }
  return r;
}

function renderList() {
  const list = filteredKeywords();
  const c = $('keyword-list');
  if (list.length === 0) {
    c.innerHTML = '<div class="empty">검색 결과가 없습니다</div>';
    return;
  }
  c.innerHTML = list.map(k => `
    <div class="keyword-item" data-term="${escapeAttr(k.term)}">
      <div class="keyword-term">
        ${escapeHtml(k.term)}
        <span class="keyword-category">${escapeHtml(k.category)}</span>
        ${k.examFrequency > 0 ? `<span class="keyword-freq">🔥 ${k.examFrequency}</span>` : ''}
      </div>
      <div class="keyword-short">${escapeHtml(k.shortDefinition)}</div>
    </div>
  `).join('');

  c.querySelectorAll('.keyword-item').forEach(el => {
    el.addEventListener('click', () => openModal(el.dataset.term));
  });
}

function openModal(term) {
  const k = D.keywords.find(x => x.term === term);
  if (!k) return;
  $('modal-term').textContent = k.term;
  $('modal-meta').innerHTML = `
    <span class="keyword-category">${escapeHtml(k.category)}</span>
    ${k.examFrequency > 0 ? `<span class="keyword-freq">🔥 출제 ${k.examFrequency}회</span>` : ''}
  `;
  $('modal-short').textContent = k.shortDefinition;
  $('modal-full').textContent = k.fullDefinition;

  // 관련 용어
  const rel = $('modal-related');
  rel.innerHTML = (k.relatedTerms || []).map(rt => {
    const exists = D.keywords.some(x => x.term === rt);
    return `<span class="chip ${exists ? '' : 'gray'}" data-related="${escapeAttr(rt)}">${escapeHtml(rt)}</span>`;
  }).join('');
  rel.querySelectorAll('.chip').forEach(el => {
    const t = el.dataset.related;
    if (D.keywords.some(x => x.term === t)) {
      el.addEventListener('click', () => openModal(t));
      el.style.cursor = 'pointer';
    }
  });

  // 관련 기출문제 (태그 매칭)
  const related = D.questions.filter(q => (q.tags || []).includes(k.term));
  $('modal-questions-count').textContent = related.length;
  const qList = $('modal-questions');
  if (related.length === 0) {
    qList.innerHTML = '<div class="empty">관련 기출이 없습니다</div>';
  } else {
    qList.innerHTML = related.slice(0, 20).map(q => `
      <div style="padding:10px;border-bottom:1px solid var(--border)">
        <div class="question-meta">[${q.examSource} ${q.year}년 Q${q.questionNumber}]</div>
        <div style="font-size:13px;margin-top:4px">${escapeHtml(q.questionText.slice(0, 100))}${q.questionText.length > 100 ? '…' : ''}</div>
      </div>
    `).join('');
    if (related.length > 20) {
      qList.innerHTML += `<div class="empty" style="padding:12px">+${related.length - 20}개 더…</div>`;
    }
  }

  $('modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  $('modal').classList.add('hidden');
  document.body.style.overflow = '';
}

function escapeHtml(str) {
  return (str || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}
function escapeAttr(str) { return escapeHtml(str); }

init();

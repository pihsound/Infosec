# 공무원 정보보안 학습 (Web)

iOS 앱 `InfoSecExam`을 정적 HTML/JS로 포팅한 웹사이트입니다.
서버 없이 정적 파일만으로 모든 기능이 동작합니다.

## 📦 구성

```
docs/
├── index.html          홈 (메뉴)
├── quiz.html           4지선다 퀴즈
├── ox.html             O/X 퀴즈
├── dictionary.html     키워드 사전
├── stats.html          학습 통계
├── css/
│   └── style.css       공통 스타일 (다크모드 자동)
├── js/
│   ├── data.js         JSON 로딩 & 필터
│   ├── storage.js      localStorage 래퍼
│   ├── quiz.js         4지선다 로직
│   ├── ox.js           O/X 로직
│   └── dictionary.js   사전 로직
└── data/
    ├── parsed_questions.json   3,709문제
    └── keywords.json           103개 키워드
```

## 🚀 로컬 실행

`file://` 프로토콜에서는 `fetch()`로 JSON을 읽지 못하므로
반드시 로컬 서버를 띄워야 합니다.

```bash
cd docs
python3 -m http.server 8765
# 브라우저에서 http://localhost:8765 열기
```

다른 옵션:
```bash
# Node.js
npx serve .

# PHP
php -S localhost:8000
```

## 🌐 GitHub Pages 배포

폴더명이 `docs/`인 이유는 **GitHub Pages가 이 이름을 직접 지원**하기 때문입니다.

1. 리포지토리 **Settings → Pages**
2. **Source**: `Deploy from a branch`
3. **Branch**: `main`, **Folder**: `/docs` 선택
4. **Save** → 1~2분 후 `https://USERNAME.github.io/REPO-NAME/` 접속

다른 호스팅:
- **Netlify**: `docs/` 폴더 드래그앤드롭
- **Vercel**: `vercel deploy`
- **Cloudflare Pages**: GitHub 연동

## ✨ 기능

| 기능 | 설명 |
|---|---|
| 4지선다 퀴즈 | 출처/급수/과목/연도 필터링, 정답·해설 표시 |
| O/X 퀴즈 | 보기를 진/위 카드로 변환해 빠른 점검 |
| 키워드 사전 | 103개 핵심 용어, 출제빈도순/검색/카테고리 |
| 관련 기출 | 키워드 클릭 시 태그 매칭된 기출문제 표시 |
| 통계 | 과목별 정답률, 연속 학습일 |
| 북마크 | localStorage에 저장 |
| 오답 노트 | 틀린 문제 자동 누적 / "오답만 풀기" |
| 다크 모드 | 시스템 설정 자동 따라감 |

## 📝 데이터 갱신

원본 데이터가 갱신되면 다음 명령으로 동기화:

```bash
# 문제 데이터 (iOS 앱과 동일 파일 사용)
cp ../InfoSecExam/Resources/parsed_questions.json data/

# 키워드 (Swift 소스에서 자동 추출)
python3 ../scripts/extract_keywords.py
```

## 💾 사용자 데이터

브라우저 `localStorage`에 저장됩니다:

- `ise_bookmarks`: 북마크 목록
- `ise_incorrect`: 오답 노트
- `ise_stats`: 통계 (풀이 수, 정답 수, 과목별)
- `ise_quiz_filter`, `ise_ox_filter`: 마지막 필터 상태

브라우저 데이터 삭제 시 모두 초기화됩니다. **통계 페이지에서 개별 초기화도 가능합니다.**

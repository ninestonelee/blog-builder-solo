# 블로그 빌더 — 1인 사업가 버전

1인 사업가(프리랜서, 컨설턴트, 코치, 1인 쇼핑몰)를 위한 네이버 블로그 자동화 도구입니다.
"이 키워드로 블로그 글 만들어줘"라고 요청하면 키워드 리서치 → 초안 생성 → 이미지 2장 → 품질 검증까지 수행합니다.

---

## 처음 사용한다면 — `/setup` 부터

```
/setup
```

3분 인터뷰(5질문)로 `knowledge/brand-facts.md`가 자동 생성됩니다.
이후 `/blog-new "키워드"` 한 줄로 글 한 편이 나옵니다.

---

## 프로젝트 구조

```
solo-entrepreneur/
├── CLAUDE.md
├── knowledge/          # 내 비즈니스 정보 (SSoT)
├── scripts/            # 리서치·이미지·품질검사
├── templates/          # 이미지 HTML 템플릿
├── keyword-bank/       # 시드 키워드
├── output/             # 생성 결과물
└── .claude/
    ├── commands/       # /setup, /blog-new 등 6개
    └── agents/         # 인터뷰어, 리서처, 라이터, 리뷰어
```

---

## 사용법

```
/blog-new "개인 브랜딩"
/blog-new "프리랜서 마케팅"
/blog-new "고객 유치 방법"
```

---

## 실행 파이프라인

### STEP 1: 키워드 리서치
```bash
node scripts/research.js --keyword "<키워드>" --output "output/<날짜>_<키워드>"
```

### STEP 2: 콘텐츠 생성

**사전 로드 (생략 금지):**
1. `knowledge/brand-facts.md` — 내 수치 (SSoT, 이 파일 외 숫자 금지)
2. `knowledge/tone-samples/real-blog-posts.txt` — 문체 (있을 경우)
3. `knowledge/banned-words.json` — 금칙어

**글쓰기 구조: 경험 기반 스토리텔링**
- 도입부 3줄: 문제 → "나도 그랬다" → 얻을 것
- 본문: 문제 파기 → 내 경험 → 해결법 → 결과 → 행동 유도
- 1,000~2,000자, 키워드 3~8회
- `[IMAGE: 설명]` 마커 2~3개
- 외부 링크 0건, 금칙어 0건
- 톤: 옆집 형/언니 느낌 (~거든요, ~더라고요)

### STEP 3: 이미지 생성 (2장)
```bash
GEMINI_API_KEY=your_key node scripts/generate-images.js \
  --title "제목" --keyword "키워드" \
  --points "..." --quote "..." \
  --output "output/폴더/images"
```
- 썸네일 (16:9) + 인용 카드 (1:1)

### STEP 4: 품질 검증 (5항목)
자동 훅으로 실행:
- ✅ 글자수 ≥ 1,000
- ✅ 키워드 3~8회
- ✅ 이미지 마커 ≥ 2개
- ✅ 외부 링크 0건
- ✅ 금칙어 0건

### STEP 5: 발행 어시스턴트
```bash
node scripts/preview.js --folder "output/폴더"
```

---

## 환경 설정

`.env` 파일:
```
GEMINI_API_KEY=your_gemini_api_key
NAVER_CLIENT_ID=your_client_id        # 선택
NAVER_CLIENT_SECRET=your_client_secret  # 선택
BRAND_NAME=YOUR NAME
```

---

## 주의사항

- 생성된 글은 **반드시 사람이 검토 후 발행**
- 월 1~2편이면 충분 (양보다 꾸준함)
- 내 경험을 넣으면 AI 글 티가 안 남
- 발행 시간은 불규칙하게

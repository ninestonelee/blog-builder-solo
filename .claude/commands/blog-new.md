---
description: 키워드 하나로 블로그 글 패키지 생성 (리서치→작성→이미지 2장→검증)
argument-hint: <키워드>
---

사용자가 "$ARGUMENTS" 키워드로 블로그 글을 만들어달라고 요청했습니다.

> ⚠️ `knowledge/brand-facts.md`가 placeholder 상태면 `/setup` 먼저 안내하고 중단.

## 0. 사전 로드 (생략 금지)
1. `knowledge/brand-facts.md` — 내 실수치 (Single Source of Truth)
2. `knowledge/tone-samples/real-blog-posts.txt` — 문체 (있을 경우)
3. `knowledge/banned-words.json` — 금칙어

## 1. 키워드 리서치
```bash
set -a && . ./.env && set +a && node scripts/research.js --keyword "$ARGUMENTS" --output "output/$(date +%Y-%m-%d)_$(echo $ARGUMENTS | tr -d ' ')"
```

## 2. 콘텐츠 생성
- `blog-writer` 서브에이전트에 위임
- **경험 기반 스토리텔링** 구조: 문제 → 내 경험 → 해결법 → 행동 유도
- 본문 1,000~2,000자
- 이미지 마커 2~3개
- `post.md` + `post.html` 저장

## 3. 이미지 생성 (2장)
```bash
set -a && . ./.env && set +a && node scripts/generate-images.js \
  --title "..." --keyword "$ARGUMENTS" \
  --points "..." --quote "..." --steps "..." \
  --output "output/<폴더>/images"
```
- 썸네일 (16:9) + 인용 카드 (1:1) 만 생성
- 인포그래픽/프로세스 다이어그램은 생략

## 4. 품질 검증
훅이 자동 실행. 경고 나오면 수정 후 재검사.

## 5. 최종 패키지
- `metadata.json` + `guide.md` 생성
- `output/_index.json` 갱신

## 완료 후 보고
- 제목 / 글자수 / 톤
- 품질검사 + 유사도 결과
- 이미지 2장 생성 여부
- 발행 전 확인 사항
- 다음 단계: `/blog-preview <폴더>`

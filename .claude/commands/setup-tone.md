---
description: 블로그 URL에서 문체 자동 학습 (선택, 10분)
argument-hint: (인자 없음)
---

# /setup-tone — 톤 학습

여러분의 기존 블로그 글 또는 벤치마킹할 블로그에서 문체를 학습합니다.

## 사전 조건
- `/setup` 완료

## 실행 절차

1. `setup-interviewer` 서브에이전트 호출 (Phase 2 모드)
2. 질문: "기존에 쓴 블로그 글 URL 2~3개 알려주세요. 없으면 비슷한 분야 블로그 URL도 OK"
3. URL 검증 후 자동 수집:
   ```bash
   node scripts/setup-tone-fetch.js --urls "URL1,URL2,URL3" --output "knowledge/tone-samples/real-blog-posts.txt"
   ```
4. 시그니처 문장 3개 추출 → 사용자 확인
5. 확인되면 완료

## 1인 사업가 특화
- URL 2개만 있어도 OK (원본: 3~5개)
- 기존 글이 없으면 → "괜찮습니다! 기본 톤으로 시작하고, 글 쌓이면 나중에 다시 /setup-tone 해주세요"
- 수동 모드: "대표 글 1편을 직접 붙여넣기" 가능

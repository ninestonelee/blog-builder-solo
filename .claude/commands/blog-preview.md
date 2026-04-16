---
description: 발행 어시스턴트 — 브라우저에서 복사 가능한 프리뷰 HTML 생성
argument-hint: <output 폴더 경로>
---

# /blog-preview — 발행 어시스턴트

`$ARGUMENTS` 폴더의 글을 브라우저에서 볼 수 있는 HTML로 렌더링합니다.

```bash
node scripts/preview.js --folder "$ARGUMENTS"
```

브라우저에서:
- 제목·태그·메타설명 → 클립보드 복사
- 본문 섹션별 복사 (서식 포함 / 텍스트만)
- 이미지 다운로드
- 발행 체크리스트

네이버 스마트에디터에 복사하기 편하게 만들어져 있어요.

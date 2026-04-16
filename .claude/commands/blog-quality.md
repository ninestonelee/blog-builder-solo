---
description: 작성된 글의 품질 재검사 (5항목 간편 검사)
argument-hint: <output 폴더 경로>
---

# /blog-quality — 품질 재검사

`$ARGUMENTS` 폴더의 `post.md`를 품질 검사합니다.

## 실행

```bash
node scripts/quality-check.js --file "$ARGUMENTS/post.md" --keyword "<키워드>"
node scripts/duplicate-check.js --file "$ARGUMENTS/post.md"
```

## 1인 사업가 기준 (5항목)

| # | 항목 | 기준 |
|---|------|------|
| 1 | 글자수 | ≥ 1,000자 |
| 2 | 키워드 밀도 | 3~8회 |
| 3 | 이미지 마커 | ≥ 2개 |
| 4 | 외부 링크 | 0건 |
| 5 | 금칙어 | 0건 |

경고가 있으면 구체적 수정 방법을 안내합니다.

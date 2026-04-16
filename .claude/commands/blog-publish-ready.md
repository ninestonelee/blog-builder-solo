---
description: 발행 전 최종 체크리스트 (간소화 5항목)
argument-hint: <output 폴더 경로>
---

# /blog-publish-ready — 발행 전 체크

`$ARGUMENTS` 폴더의 글이 발행 준비가 됐는지 최종 확인합니다.

## 체크리스트 (5항목)

1. **수치 확인** — `knowledge/brand-facts.md`에 없는 숫자가 본문에 있나?
2. **이미지 존재** — images/ 폴더에 2장 이상, 각 10KB 이상?
3. **외부 링크 0건** — http/https 링크 없나?
4. **품질검사 통과** — quality-check + duplicate-check 재실행
5. **metadata.json 존재** — 제목, 태그, 메타설명 있나?

## 결과

- 전부 통과 → "발행 준비 완료! `/blog-preview`로 복사해서 네이버에 옮기세요"
- 미통과 → 구체적 수정 사항 안내

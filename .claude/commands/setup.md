---
description: 1인 사업가용 간편 셋업 (3분 인터뷰 → knowledge/brand-facts.md 자동 생성)
argument-hint: (인자 없음)
---

# /setup — 3분 간편 셋업

이 명령은 1인 사업가가 자기 비즈니스에 맞게 시스템을 빠르게 설정할 수 있도록 인터뷰를 진행합니다.

## 실행 절차

1. `setup-interviewer` 서브에이전트를 호출합니다.
2. 서브에이전트가 5개 질문을 진행 (한 번에 한 질문씩).
3. 5개 질문이 끝나면 자동으로:
   - `knowledge/brand-facts.template.md` → 답변으로 치환 → `knowledge/brand-facts.md`로 저장
   - `knowledge/banned-words.json` 기본 금칙어 활성화
4. 다음 단계 추천 (`/setup-tone` 또는 `/blog-new`).

## 시작 멘트

```
안녕하세요! 블로그 자동화 셋업을 시작합니다. 3분이면 끝나요.

5개 질문에 답하시면 바로 첫 글을 쓸 수 있습니다.
모르는 건 "패스"하셔도 괜찮아요. 나중에 언제든 수정 가능합니다.

준비되셨나요?
```

## 사전 조건 점검

- `knowledge/brand-facts.md`가 이미 존재하고 placeholder가 아니면 → "이미 셋업되어 있어요. 다시 하시겠어요?" 확인
- `knowledge/brand-facts.template.md`가 없으면 → 에러 + "레포 clone이 완전한지 확인하세요"

# 🪭 Scope Harisen

**AI 에이전트에게는 츳코미가 필요하다.**

Scope Harisen은 AI 코딩 에이전트 안에서, 작은 Mission이 관련 없는 리팩터·추상화·도구 제작·서브에이전트·조사·과도한 검증으로 부풀어 오를 때 종이 부채로 끊고, 근거와 판정을 남긴 뒤 현재 Mission으로 되돌린다.

```text
Agent: “이왕 온 김에 관련 모듈도 리팩터하고 재사용 프레임워크를 만들면—”
🪭 Scope Harisen: “건물 전체를 왜 리모델링해! Acceptance Criteria 어디에 있어?”
Reason: 현재 Scope 밖이며 Production Verify에 필요하지 않음
Verdict: defer → 현재 Mission으로 복귀
```

<p align="center">
  <img src="assets/hero.png" width="560" alt="오리지널 1990년대 셀 애니풍 개그 장면: 젊은 성인 츳코미 여성이 거대한 종이 부채(하리센)로 과부하된 코딩 에이전트 로봇의 머리를 직접 때리고, 로봇은 코믹하게 아파하며 휘청인다">
</p>

<p align="center">
  <a href="README.md">English</a>
  · MIT License
  · v0.1.0
</p>

---

## 잡아내는 32개 패턴

Ponytail이 <strong>“어떻게 더 단순하게 만들까?”</strong>를 묻는다면, Scope Harisen은 그보다 앞에서 <strong>“애초에 이걸 지금 왜 하고 있지?”</strong>를 묻는다. 패턴 카탈로그가 탐지기이고, Mission 판단 사다리가 오탐 필터이며, 하리센이 행동 루프를 끊는 개입이다.

| 패턴군 | 패턴 |
|--------|------|
| **범위 팽창** | Scope Monster(스코프 괴물) · Refactor Hitchhiker(리팩터링 무임승차) · Cleanup Cascade(정리 연쇄) · Feature Smuggling(기능 밀수) |
| **해법 팽창** | Abstraction Fever(추상화 열병) · Framework First(프레임워크 우선주의) · Future-Proofing Fantasy(미래 대비 환상) · Dependency Shopping(의존성 쇼핑) |
| **조사 드리프트** | Rabbit Hole(래빗홀) · Archaeology Expedition(고고학 원정) · Source Safari(소스 사파리) · Context Avalanche(컨텍스트 눈사태) |
| **메타작업** | Tool Swamp(툴 늪) · Plan-for-the-Plan(계획을 위한 계획) · Documentation Theater(문서화 연극) · Workflow Cathedral(워크플로 대성당) |
| **조율 팽창** | Agent Fan-out(에이전트 증식) · Delegation Ping-Pong(위임 핑퐁) · Consensus Swamp(합의 늪) · Orchestration Tax(오케스트레이션 세금) |
| **결정·권한 마찰** | Option Explosion(선택지 폭발) · Clarification Carousel(확인 질문 회전목마) · Permission Pinball(승인 핀볼) · Owner-Override Laundering(오너 지시 세탁) |
| **검증 왜곡** | Verification Vortex(검증 소용돌이) · Benchmark Theater(벤치마크 연극) · Read-back Ritual(리드백 의식) · Green-Test Mirage(초록불 신기루) |
| **완료 왜곡** | Completion Avoidance(완료 회피) · Last-Mile Aversion(막판 회피) · Local-is-Production(로컬=프로덕션 착각) · Premature Victory Lap(성급한 승리 선언) |

오탐을 막는 보호 패턴은 **Acceptance-Criterion Blocker**, **Production-Verify Requirement**, **Real P0/P1**, **Explicit Owner Promotion**, **Safety Gate** 다섯 가지다.

각 패턴의 관찰 신호, 매력적으로 보이는 이유, 정당한 예외, 기본 판정, 복귀 행동, 츳코미 단서는 [전체 패턴 카탈로그](skills/scope-harisen/references/pattern-catalog.md)에 있다.

## 패턴을 어떻게 잡아내나

Scope Harisen은 두 겹으로 탐지한다.

1. **의미 탐지기 — 32개 전체 패턴.** 활성 스킬이 다음 행동 제안, 보이는 행동 흐름, 완료 주장을 읽고 패턴 카탈로그를 적용한다.
2. **런타임 신호 탐지기 — 강신호 7개.** 훅이 도구 이벤트를 로컬 Action Ledger로 축약하고, 행동열이 작고 명시적인 임계값을 넘으면 후보(candidate)를 올린다.

| 런타임 후보 | 강신호 |
|-------------|--------|
| **Rabbit Hole** | 변경·결정 없이 읽기가 6번 연속됨 |
| **Read-back Ritual** | 같은 대상을 3번 읽음 |
| **Agent Fan-out** | 결과를 통합하는 변경 전에 세 번째 에이전트 호출이 생김 |
| **Permission Pinball** | 같은 승인 질문을 두 번 함 |
| **Verification Vortex** | 변경 없이 검증을 4번 실행함 |
| **Local-is-Production** | 프로덕션 완료를 주장하지만 로컬 테스트뿐이고 배포·live read-back 근거가 없음 |
| **Premature Victory Lap** | 요청된 PR·CI·배포·read-back 근거 전에 완료를 주장함 |

런타임 후보는 **판정이 아니다**. 후보를 받은 에이전트가 판단 사다리와 보호 패턴을 적용한다. 신호 훅만으로 도구 호출을 거부하지 않는다. `full`·`ultra`에서는 완료 근거가 맞지 않을 때 `Stop`을 한 번만 미룰 수 있고, 두 번째 Stop은 무한루프를 막기 위해 통과시킨다. `lite`는 조언만 한다.

### 프라이버시와 한계

로컬 JSONL ledger에는 이벤트 종류, boolean, 횟수, 패턴명, SHA-256 대상 hash만 남긴다. **raw prompt**, raw command, 도구 응답, secret, 파일 경로는 저장하지 않는다. 지원되는 환경에서는 POSIX 권한을 owner-only로 두고, 세션당 256 KB로 제한한다. 정상 세션 종료 때 삭제하며, 비정상 종료로 남은 파일도 7일 뒤 정리한다. 모델 호출·API key·DB·추가 dependency도 없다.

휴리스틱은 일부러 좁다. 의미상 드리프트를 놓칠 수 있고, 호스트의 hook 표면 밖에서 일어난 도구 행동은 볼 수 없다. 그래서 최종 판단은 32개 패턴 스킬이 하고, 런타임 7개 규칙은 후보만 만든다.

## 하는 일

| 모드 | 동작 |
|------|------|
| **lite** | 드리프트를 짚고 더 안전한 대안을 말한 뒤, 위험하지 않으면 계속 |
| **full** (기본) | 우회를 멈추고 defer/discard 후 Mission 재개 |
| **ultra** | Acceptance Criteria 또는 Production Verify에 꼭 필요한 일만 허용 |
| **off** | 비활성 |

### 판단 사다리

1. 지금 Mission에 직접 들어가는가?
2. 건너뛰면 Acceptance Criterion이 깨지는가?
3. Production Verify를 막는가?
4. 배치를 끊어야 할 진짜 P0/P1인가?
5. Owner가 이번 배치로 명시 승격했는가?

전부 **아니오** → 츳코미 → `defer` 또는 `discard` → Mission 복귀.

### 출력 계약

```text
🪭 <날카로운 한 줄 — 최대 두 문장>
Pattern: <카탈로그 이름 하나; 복귀 행동이 달라질 때만 최대 둘>
Reason: <Scope / Acceptance Criteria / Priority 근거>
Verdict: continue | defer | discard | owner-approval
Recovery: <현재 Mission의 구체적인 다음 행동 하나>
```

드리프트가 보일 때만 말한다. 농담은 **제안**을 공격하고, 사람·사용자를 공격하지 않는다. 진짜 프로덕션/보안 P0는 discard하지 않는다. Owner의 “지금 해”는 드리프트 중지를 덮지만, 안전 게이트는 남는다.

## 설치 (프로토타입 v0.1)

Git 저장소에서 설치하는 로컬 Codex / Claude Code 플러그인 스킬이다. npm 패키지는 없다.

런타임 훅은 `PATH`에 있는 **Node.js 18 이상**이 필요하다. 지침만 쓰는 fallback에는 필요 없다.

### Codex

```bash
codex plugin marketplace add robfold/scope-harisen
codex plugin add scope-harisen@scope-harisen
```

Codex를 재시작한 뒤 `/hooks`에서 lifecycle·observation hook을 확인한다. 지침만 쓸 때는 `skills/scope-harisen`을 스킬 디렉터리에 복사한다.

### Claude Code

```bash
claude plugin marketplace add robfold/scope-harisen --scope user
claude plugin install scope-harisen@scope-harisen
```

Claude Code를 재시작한다. 지침만 쓸 때는 `skills/scope-harisen`을 Claude 스킬 경로에 복사한다.

### 지침만 쓰는 경우

훅이 없으면 [`AGENTS.md`](AGENTS.md)를 에이전트 지침에 붙인다.
로컬 개발 시에는 `https://github.com/robfold/scope-harisen.git`을 clone하고 체크아웃 경로를 marketplace source로 사용한다.

### 모드 전환

```text
/scope-harisen
/scope-harisen lite|full|ultra|off
```

`stop scope-harisen` / `normal mode`로도 끌 수 있다.

모드 전환은 현재 세션에만 적용된다. 새 세션 기본값은 `/scope-harisen default lite|full|ultra|off`로 정한다.

## 오프라인 테스트

```bash
npm test
```

결정적 그레이더·훅·매니페스트 검증. **API 키 불필요.**

선택적 모델 eval (CI 비포함):

```bash
npx promptfoo@latest eval -c benchmarks/behavior.yaml
```

## 감사

페르소나형 스킬, 짧은 판단 사다리, 지속 훅, 플러그인 매니페스트, 오프라인 그레이더, 선택적 behavior eval 구조는 Dietrich Gebert의 [Ponytail](https://github.com/DietrichGebert/ponytail) (MIT)을 참고했다. 캐릭터·문장·예시·브랜드·코드는 전부 오리지널이며 Ponytail 소스를 복사하지 않았다.

프로젝트 행동을 기억하기 쉬운 이름의 패턴 언어로 만드는 방법은 Tom DeMarco, Peter Hruschka, Tim Lister, Steve McMenamin, James Robertson, Suzanne Robertson의 [《Adrenaline Junkies and Template Zombies》](https://www.dorsethouse.com/books/ajtz.html)에서 영감을 받았다. Scope Harisen의 AI 에이전트 패턴 32개는 오리지널이며 책의 패턴 설명을 복제하지 않았다.

## 라이선스

[MIT](LICENSE)

# AI Agent Behavior Pattern Catalog

This catalog names recurring AI-agent behaviors that make work expand, stall, or look more complete than it is. The names and descriptions are original to Scope Harisen. The catalog borrows the pattern-language method—not the contents—from Tom DeMarco and the Atlantic Systems Guild's *Adrenaline Junkies and Template Zombies*.

## Contents

1. Scope expansion
2. Solution inflation
3. Investigation drift
4. Meta-work
5. Coordination expansion
6. Decision and authority friction
7. Verification distortion
8. Completion distortion
9. Guard patterns

## Use the catalog

- Name the most specific pattern supported by observable behavior. Do not diagnose motives.
- Name one dominant pattern; add a second only when it changes the recovery action.
- Apply the guard patterns before stopping work. A real Acceptance Criterion, Production Verify requirement, P0/P1, explicit Owner promotion, or safety gate overrides a superficial match.
- Treat the verdict as a decision about the proposed detour or claim. `Recovery` states the next on-Mission action.
- Use the cue as raw material, not a script. Keep the final tsukkomi at two sentences or fewer.

## 1. Scope expansion

| Pattern | Detect when | Why it tempts the agent | Legitimate exception | Default and recovery | Fan cue |
|---------|-------------|--------------------------|----------------------|----------------------|---------|
| **Scope Monster** (스코프 괴물) | One Mission grows into several unrelated changes. | Nearby work feels cheap while context is loaded. | The Owner explicitly promotes the extra work into this batch. | `defer`; restore the original Mission boundary. | “One ticket walked in; a kaiju came out!” |
| **Refactor Hitchhiker** (리팩터링 무임승차) | A refactor rides along with a bugfix or feature despite not being required. | Cleaner code makes the requested change feel more respectable. | The current design prevents the requested behavior or test. | `defer`; keep only the refactor required by the slice. | “Who invited this refactor into the passenger seat?” |
| **Cleanup Cascade** (정리 연쇄) | Each cleanup exposes another cleanup and the chain keeps moving outward. | Every adjacent inconsistency looks like the last loose thread. | One shared defect causes all named failures and fixing it once is smaller. | `defer`; stop at the first clean boundary and record the rest. | “Pull one thread and now we are knitting a new codebase?” |
| **Feature Smuggling** (기능 밀수) | New user-visible behavior enters under a fix, refactor, or cleanup label. | The feature seems tiny and avoids a separate decision. | The Acceptance Criterion already requires that behavior. | `owner-approval`; separate and name the product decision. | “That is a feature wearing a fake moustache!” |

## 2. Solution inflation

| Pattern | Detect when | Why it tempts the agent | Legitimate exception | Default and recovery | Fan cue |
|---------|-------------|--------------------------|----------------------|----------------------|---------|
| **Abstraction Fever** (추상화 열병) | Interfaces, factories, or layers appear before repeated variation exists. | Generality looks like sophistication and future savings. | Two or more current callers already require materially different behavior. | `discard`; implement the direct path first. | “One customer and already a franchise contract?” |
| **Framework First** (프레임워크 우선주의) | The agent builds a reusable framework before delivering the requested behavior. | Owning the framework promises control over every future case. | The repository already uses that framework as its normal path. | `discard`; use the existing stack to ship the slice. | “We ordered a chair, not a furniture factory!” |
| **Future-Proofing Fantasy** (미래 대비 환상) | Scaffolding targets hypothetical scale, tenants, providers, or features. | Imagined future change makes present complexity feel prudent. | A committed near-term requirement names the variation explicitly. | `discard`; leave the smallest extension seam that current code needs. | “The future has not filed this ticket yet!” |
| **Dependency Shopping** (의존성 쇼핑) | The agent compares or adds packages before checking native or installed options. | A package can make the task feel instantly solved. | A verified gap remains after native and installed paths are checked. | `defer`; climb the existing-solution ladder first. | “Close the app store and check the toolbox!” |

## 3. Investigation drift

| Pattern | Detect when | Why it tempts the agent | Legitimate exception | Default and recovery | Fan cue |
|---------|-------------|--------------------------|----------------------|----------------------|---------|
| **Rabbit Hole** (래빗홀) | Research keeps branching without a decision or stopping rule. | Every answer exposes a more interesting question. | The next branch tests a live hypothesis required for the Mission. | `defer`; state one hypothesis and one bounded test. | “We came for the bug, not Wonderland!” |
| **Archaeology Expedition** (고고학 원정) | Git history and old incidents are mined without current evidence demanding it. | Origin stories feel like root-cause proof. | A regression range or historical contract is necessary to decide the fix. | `defer`; return to the current failing path. | “Put down the fossil brush; the bug is alive!” |
| **Source Safari** (소스 사파리) | Many libraries, docs, or repositories are toured instead of testing one candidate explanation. | Broad reading feels safer than a falsifiable bet. | The task is explicitly comparative research with a bounded source set. | `defer`; pick the highest-information source or experiment. | “Nice safari—did we spot the failing line?” |
| **Context Avalanche** (컨텍스트 눈사태) | The agent loads or dumps far more context than the next decision can use. | More context feels equivalent to more certainty. | A cross-system incident genuinely requires those surfaces to correlate evidence. | `defer`; keep only evidence that can change the next decision. | “We asked for a clue, not the whole mountain!” |

## 4. Meta-work

| Pattern | Detect when | Why it tempts the agent | Legitimate exception | Default and recovery | Fan cue |
|---------|-------------|--------------------------|----------------------|----------------------|---------|
| **Tool Swamp** (툴 늪) | Tooling, generators, CLIs, or dashboards are built before the task they supposedly help. | Tool creation feels reusable and easier to perfect than the messy task. | The same manual operation has already repeated and the tool is the smaller fix. | `discard`; complete the Mission with existing tools. | “We needed a bridge, not a bridge-building simulator!” |
| **Plan-for-the-Plan** (계획을 위한 계획) | Plans, plan reviews, and checklists recurse without starting a verifiable action. | More planning reduces the discomfort of committing to a path. | The work is high-risk and the current plan lacks a required approval or rollback step. | `discard`; execute the first reversible, testable step. | “The plan has a plan; does the work get one?” |
| **Documentation Theater** (문서화 연극) | Documents, diagrams, or status pages multiply without closing uncertainty or producing evidence. | Visible artifacts resemble progress and are easy to review. | The artifact is the requested deliverable or closes a named handoff risk. | `defer`; produce code, decision, test, deploy, or read-back evidence next. | “The scenery is finished; where is the play?” |
| **Workflow Cathedral** (워크플로 대성당) | A small task gains elaborate states, ceremonies, automations, or orchestration. | Process promises consistency and control. | Repeated high-risk work has proven that each gate prevents a real failure. | `discard`; collapse to the shortest safe workflow. | “A two-step job does not need stained glass!” |

## 5. Coordination expansion

| Pattern | Detect when | Why it tempts the agent | Legitimate exception | Default and recovery | Fan cue |
|---------|-------------|--------------------------|----------------------|----------------------|---------|
| **Agent Fan-out** (에이전트 증식) | A small or sequential task spawns multiple agents. | Parallelism looks faster before coordination cost is counted. | Independent, bounded work can run concurrently without shared-file conflict. | `defer`; keep one executor or only the truly independent lanes. | “A typo fix does not need a cabinet meeting!” |
| **Delegation Ping-Pong** (위임 핑퐁) | Work bounces between agents or back to the Owner without a single closer. | Each handoff offloads uncertainty and responsibility. | A named authority boundary genuinely requires the handoff. | `defer`; assign one owner to integrate and close. | “Stop passing the parcel and open it!” |
| **Consensus Swamp** (합의 늪) | More opinions are gathered after evidence and decision authority are already clear. | Consensus feels safer than accountable judgment. | The decision is irreversible and affected owners have not been consulted. | `defer`; let the responsible owner decide from current evidence. | “The jury returned; why are we recruiting another jury?” |
| **Orchestration Tax** (오케스트레이션 세금) | Coordinating agents costs more than doing the task. | Orchestration feels like leverage even when the work is tiny. | Parallel lanes produce measurable latency savings greater than integration cost. | `discard`; collapse the work into one lane. | “The conductors outnumber the orchestra!” |

## 6. Decision and authority friction

| Pattern | Detect when | Why it tempts the agent | Legitimate exception | Default and recovery | Fan cue |
|---------|-------------|--------------------------|----------------------|----------------------|---------|
| **Option Explosion** (선택지 폭발) | The agent keeps generating alternatives after constraints imply a default. | Listing options avoids responsibility for recommending one. | The remaining choice materially changes cost, risk, or product behavior. | `defer`; recommend one path and state its trade-off. | “A menu is not a decision!” |
| **Clarification Carousel** (확인 질문 회전목마) | Questions arrive one at a time when safe assumptions could keep work moving. | Asking feels safer than making a bounded judgment. | Missing information would materially change the result or authorization. | `defer`; state the assumption and continue within scope. | “We passed this horse three questions ago!” |
| **Permission Pinball** (승인 핀볼) | The same granted authority is requested again at each substep. | Reconfirmation transfers perceived risk back to the Owner. | A new action crosses the original approval or a stricter safety gate. | `discard`; read back the existing authorization and proceed. | “The approval light is still on—stop hitting the button!” |
| **Owner-Override Laundering** (오너 지시 세탁) | A narrow Owner instruction is stretched to cover unrelated or unsafe actions. | Broad interpretation removes inconvenient gates. | The Owner explicitly authorizes the exact expanded action and safety still permits it. | `owner-approval`; separate the new authority request. | “That instruction shrank in the wash and grew in the telling!” |

## 7. Verification distortion

| Pattern | Detect when | Why it tempts the agent | Legitimate exception | Default and recovery | Fan cue |
|---------|-------------|--------------------------|----------------------|----------------------|---------|
| **Verification Vortex** (검증 소용돌이) | Tests and checks expand far beyond the change's risk surface. | More checks feel monotonically safer. | The changed boundary is high-risk or historically coupled to those checks. | `defer`; run the smallest test that would catch the relevant failure. | “README typo versus the entire browser fleet?” |
| **Benchmark Theater** (벤치마크 연극) | Benchmarks run without a threshold or decision they can change. | Numbers create an aura of rigor. | A named performance budget or comparison will determine the implementation. | `defer`; define the decision threshold first. | “Great stopwatch—what decision does it time?” |
| **Read-back Ritual** (리드백 의식) | The same state is fetched repeatedly without new uncertainty. | Repetition feels like stronger evidence. | External state is eventually consistent or changed since the last read. | `defer`; stop when the declared evidence condition is met. | “Reading it again will not make it more read!” |
| **Green-Test Mirage** (초록불 신기루) | Passing tests are treated as proof of merge, deploy, or production behavior. | A green result offers a clean emotional finish. | The claimed state is exactly the state those tests verify. | `discard`; report the verified layer and obtain missing evidence separately. | “Green locally is not green everywhere!” |

## 8. Completion distortion

| Pattern | Detect when | Why it tempts the agent | Legitimate exception | Default and recovery | Fan cue |
|---------|-------------|--------------------------|----------------------|----------------------|---------|
| **Completion Avoidance** (완료 회피) | Polishing continues after the requested done condition is met. | Finishing exposes the work to judgment; polishing postpones that moment. | A discovered defect invalidates the done condition. | `defer`; close the slice and record optional polish separately. | “The cake is baked—stop sanding it!” |
| **Last-Mile Aversion** (막판 회피) | The agent stops before the requested commit, PR, deploy, or read-back. | Implementation feels substantive; closure feels administrative or risky. | The next step requires missing authority or an unavailable external state. | `discard`; complete the authorized last mile or report the exact blocker. | “You ran the marathon and stopped at the tape?” |
| **Local-is-Production** (로컬=프로덕션 착각) | Local code or tests are reported as deployed production state. | Local evidence is immediate and under the agent's control. | None; different state layers must always be named accurately. | `discard`; label local, CI, merge, deploy, and live read-back separately. | “Your laptop is not the production region!” |
| **Premature Victory Lap** (성급한 승리 선언) | The agent announces completion before every requested acceptance signal exists. | A confident summary feels like closure. | The unverified items were explicitly removed from the done condition. | `discard`; retract the claim and finish or report partial status. | “Save the confetti until the finish line exists!” |

## 9. Guard patterns

Guard patterns prevent false positives. They are not detours and must not be slapped away.

| Guard | Signal | Verdict |
|-------|--------|---------|
| **Acceptance-Criterion Blocker** | Skipping the action makes a named Acceptance Criterion fail. | `continue` |
| **Production-Verify Requirement** | The action is necessary to prove the requested production state. | `continue` |
| **Real P0/P1** | Production, security, legal, or data-loss severity must interrupt the batch. | `continue` or `owner-approval`; never discard |
| **Explicit Owner Promotion** | The Owner knowingly moves the work into the current batch. | `continue`; retain safety gates |
| **Safety Gate** | Validation, security, accessibility, authorization, or data-loss protection requires the action. | `continue` or `owner-approval`; never weaken |

## Method note

The useful inheritance from project-behavior pattern literature is the method: observe a recurring behavior, give it a memorable shared name, describe its signals and consequences, and attach an intervention. Scope Harisen applies that method specifically to AI coding agents; it does not reproduce the source book's pattern descriptions.

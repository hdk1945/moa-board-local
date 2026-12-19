# 모아보드 배포 체크리스트

목표: 보드 주인이 링크를 나눠 주면, 다른 사람이 자기 폰이나 PC에서 그 링크를 열어 같은 보드에 카드를 붙이고 서로의 카드를 본다.

수업 방식으로 배포한다.

| 할 일 | 쓰는 것 |
|---|---|
| 코드 보관 | GitHub (`hdk1945/moa-board-local`) |
| 사이트 배포 | Cloudflare Workers (정적 파일 배포, 계정 `Hooya1987@naver.com's Account`) |
| 데이터 저장 | Supabase |

표시: `[x]` 끝남 · `[ ]` 남음 · **[사용자]** 사용자가 직접 해야 하는 일

## 먼저 알아 둘 것: 지금 상태로는 "같이 쓰기"가 안 된다

지금 모아보드는 계정, 보드, 카드를 모두 **그 사람의 브라우저(localStorage)** 에 저장한다(`app.js`의 `readList`·`writeList`).

| 배포만 했을 때 | 결과 |
|---|---|
| 내가 보드를 만들고 링크를 보낸다 | 받은 사람 브라우저에는 그 보드가 없어서 「보드를 찾을 수 없습니다」가 뜬다 |
| 받은 사람이 카드를 붙인다 | 받은 사람 브라우저에만 저장되고, 나에게는 보이지 않는다 |
| 실시간 반영(`storage` 이벤트) | 같은 브라우저의 다른 탭끼리만 된다 |

그래서 두 단계로 나눈다.

- **1단계: 화면 배포.** 링크로 앱이 열리게 한다. 데이터는 아직 각자 따로다.
- **2단계: 데이터 공유.** 모두가 같은 Supabase를 쓰게 바꾼다. 이 단계가 끝나야 "링크로 같이 쓰기"가 된다.

---

## 0단계: 준비 (내 Mac)

- [x] Homebrew 7.0.21
- [x] git 2.54.0, 사용자 이름·이메일 설정
- [x] gh 2.88.1, GitHub `hdk1945` 로그인, SSH 연결 확인
- [x] Node.js v26.0.0 / npm 11.12.1
- [x] wrangler 4.94.0, Cloudflare 로그인 (Workers 쓰기 권한 있음)
- [x] 레포 push 시험(`git push --dry-run`) 통과
- [x] 프로그램은 업데이트하지 않고 지금 버전으로 쓴다 (사용자 결정)

---

## 1단계: 화면 배포 (앱 코드 수정 없음)

### 1-1. 올리기 전 확인

- [x] 로컬 서버에서 네 페이지(`index`·`login`·`dashboard`·`board`)가 모두 열린다 (`dashboard`는 로그인 전이라 `login`으로 넘어감: 원래 동작)
- [x] 브라우저 콘솔에 오류가 없다 (0건)
- [x] 파일 안의 링크가 상대 경로다 (`/`로 시작하는 링크 없음)
- [x] 비밀번호, 키, 개인 정보가 파일에 들어 있지 않다 (키·토큰·이메일 패턴 검색 결과 없음)

### 1-2. 배포 설정 파일 만들기

- [x] `wrangler.jsonc`: Worker 이름 `moa-board`, 정적 파일 폴더는 레포 루트(`.`)
- [x] `.assetsignore`: 사이트에 올리지 않을 파일 (`.git`, `.wrangler`, `.DS_Store`, `*.md`, `wrangler.jsonc`). wrangler는 `.git`을 기본으로 빼 주지 않는다
- [x] `wrangler deploy --dry-run` 오류 없음. dry-run의 "Read 59 files"는 무시 목록을 적용하기 전 숫자라서, 실제로 올라간 파일은 1-4에서 확인했다

### 1-3. GitHub에 올리기

- [x] 설정 파일과 체크리스트를 커밋했다 (`2b2af7a`)
- [x] `main`을 GitHub에 push했다 (`hdk1945/moa-board-local`)

### 1-4. Cloudflare에 배포

- [x] `wrangler deploy` 실행: 6개 파일만 올라감 (`index`·`login`·`dashboard`·`board` html, `app.js`, `style.css`)
- [x] 배포 주소: **https://moa-board.hooya1987.workers.dev** (버전 `0b3808e9-2936-4b22-91f6-1fe0f189e575`)

### 1-5. 배포 후 확인 (Aside 브라우저)

- [x] 배포 주소에서 첫 화면이 열리고, 글꼴(Noto Sans KR)이 적용된다. 콘솔 오류 0건
- [x] 없는 보드(`board.html?id=none`)는 「보드를 찾을 수 없습니다」가 나온다
- [x] Cloudflare는 `login.html` 같은 주소를 `.html` 없는 `/login`으로 넘겨 준다. 앱 안 링크와 복사한 링크 모두 정상으로 열린다
- [x] `.git/HEAD`, `.git/config`, `README.md`, `DEPLOY_CHECKLIST.md`, `wrangler.jsonc`, `.assetsignore`는 주소로 열면 404
- [x] 가입 → 보드 만들기 → 사진 카드 붙이기 → 카드 지우기: **로컬(127.0.0.1)** 에서 확인했다. 배포본과 같은 파일이다. 시험 데이터는 지웠다
- [ ] **[사용자]** 배포 주소에서 직접 가입 → 보드 만들기 → 카드 붙이기를 해 본다. Claude는 배포 사이트에 비밀번호를 넣어 가입하지 않는다. 회원가입 화면을 Aside에 열어 두었다
- [ ] **[사용자]** 휴대폰에서 https://moa-board.hooya1987.workers.dev 를 열어 화면이 깨지지 않는지 본다
- [x] 화면 맨 위 안내 「카드와 보드는 이 브라우저에만 저장됩니다」가 보인다. 1단계에서는 이 안내가 사실이다 (2-3에서 이 안내를 뺐다)

### 1-6. (선택) push하면 자동 배포

수업 방식은 Claude가 `wrangler deploy`로 배포한다. push할 때마다 자동 배포하려면 Cloudflare 대시보드에서 GitHub 레포를 연결한다.

- [ ] **[사용자]** Cloudflare 대시보드 → Workers & Pages → `moa-board` → Settings → Build → GitHub 레포 연결 (GitHub 앱 설치 허락은 사용자가 한다)

---

## 2단계: 데이터 공유 (Supabase, 앱 코드 수정 필요)

### 2-1. Supabase 준비

- [x] **[사용자]** supabase.com 가입·로그인 (Aside에서 GitHub `hdk1945` 계정으로)
- [x] 조직 만들기: `hdk1945's Org`, 무료(Free $0/월) 플랜
- [x] 새 프로젝트 만들기: 이름 `moa-board`, 지역 Northeast Asia (Seoul) `ap-northeast-2`, 상태 Healthy
  - 프로젝트 주소: `https://dakrbjmdfoseywpyfryu.supabase.co` (프로젝트 id `dakrbjmdfoseywpyfryu`)
  - 대시보드: https://supabase.com/dashboard/project/dakrbjmdfoseywpyfryu
  - 데이터 접근: Data API 켬, 새 테이블 API 접근 자동 허용 켬, **새 테이블 RLS 자동 적용 켬**
  - DB 비밀번호: 화면의 「Generate a password」로 자동 생성. Claude는 값을 읽거나 저장하지 않았다. 이 앱은 DB 비밀번호를 쓰지 않으며, 필요하면 대시보드 Settings → Database에서 다시 정할 수 있다
- [x] **[사용자]** Supabase 플러그인 설치: claude.ai 계정에 공식 `supabase` 플러그인이 켜짐 (사용자 결정: 플러그인으로 진행)
- [x] 플러그인 불러오기: 새 세션에서 `plugin:supabase:supabase` 서버가 잡혔다
- [x] **[사용자]** Supabase MCP 연결 허락: `/mcp` → `plugin:supabase:supabase` → 인증 → 「Authorize」 (끝남)
- [x] 테이블 만들기: `boards`(id, owner, title, description, created_at), `cards`(id, board_id, author_name, content, color, image_url, created_at)
  - 글자 수 제한: 보드 제목 1~100자, 설명 500자 이하, 작성자 이름 1~20자, 카드 내용 1~1000자 (`board.html` 입력칸과 같음)
  - `color`는 `butter`·`peach`·`mint`·`sky`·`lilac`·`paper`만 받는다 (`app.js`의 `CARD_COLORS`)
  - `image_url`은 이 프로젝트 `card-images` 버킷 주소만 받는다
  - `owner`는 비워 두면 로그인한 본인 id가 들어간다. 보드를 지우면 카드도 같이 지워진다
- [x] 로그인 켜기: 이메일·비밀번호 공급자는 처음부터 켜져 있었다 (Aside로 대시보드에서 확인)
- [x] Site URL `https://moa-board.hooya1987.workers.dev`, Redirect URL `https://moa-board.hooya1987.workers.dev/**` 저장 (Aside로 대시보드에서 저장 후 새로고침해 확인. MCP에는 로그인 설정 도구가 없다)
- [x] **[사용자]** 「Confirm email」은 **끈다** (사용자 결정, Aside로 대시보드에서 끄고 새로고침해 확인). 가입하면 바로 로그인된다
  - 처음에는 켜 두었으나, `aaa@naver.com` 가입이 `email_address_invalid`로 실패했다 (Supabase 로그 확인, 계정은 안 만들어짐)
  - Supabase 기본 메일 서버는 **조직 멤버 주소로만** 메일을 보낸다 (그 밖의 주소는 `email_address_not_authorized`). 그래서 켜 두면 다른 사람은 가입할 수 없다
  - 대신 가짜 주소로도 가입할 수 있다. 메일 확인이 필요해지면 메일 서비스(SMTP)를 연결하고 다시 켠다
  - `aaa@` 같은 시험용으로 보이는 주소는 Supabase가 여전히 거절할 수 있다. 앱은 「쓸 수 없는 이메일 주소입니다」로 안내한다
- [x] 사진용 Storage 버킷 `card-images` 만들기 (공개 읽기)
- [x] `cards` 테이블에 Realtime 켜기 (`supabase_realtime`에 추가)
- [x] 적용한 SQL을 레포에 남겼다: `supabase/migrations/20261219052630_moa_board_init.sql`, `supabase/migrations/20261219052648_revoke_rls_auto_enable_execute.sql` (Supabase 쪽 마이그레이션 기록과 버전이 같다)

### 2-2. 권한 규칙 (RLS, 가장 중요)

브라우저에 들어가는 공개 키(anon key)는 누구나 볼 수 있다. 그래서 "누가 무엇을 할 수 있나"를 서버 규칙(RLS)으로 막아야 한다. 이게 빠지면 아무나 모든 보드를 읽고 지울 수 있다.

- [x] `boards`, `cards` 두 테이블 모두 RLS를 켰다
- [x] 보드 만들기: 로그인한 사람만, `owner`는 본인으로만
- [x] 보드 읽기: 누구나
- [x] 카드 읽기·붙이기: 가입 없이 누구나
- [x] 카드 지우기: 그 보드 주인만
- [x] 보드·카드 고치기(update)와 보드 지우기: 정책이 없어 아무도 못 한다 (앱에 없는 기능)
- [x] 테이블 권한도 필요한 것만 남겼다 (`anon`: 읽기·카드 붙이기, `authenticated`: 여기에 보드 만들기·카드 지우기 추가)
- [x] 비밀 키(service_role key)는 코드와 레포 어디에도 넣지 않았다 (2-1·2-2에서는 키를 쓰지 않음, 레포 검색 결과 없음). 2-3에서 브라우저에는 공개 키(anon/publishable)만 넣는다
- [x] 사진 버킷: 2MB 제한, 이미지 형식만(`jpeg`·`png`·`webp`·`gif`). 올리기만 누구나 가능하고, 목록 보기·덮어쓰기·지우기는 아무도 못 한다
- [x] RLS 실제 동작 시험 (역할을 바꿔 가며 SQL로 시험, 끝에 전부 되돌려 DB에 남은 것 없음): 16개 모두 기대대로
  - 막힘: 손님 보드 만들기, 남을 주인으로 보드 만들기, 보드 고치기, 잘못된 색, 다른 주소 사진, 없는 보드에 카드, 손님 카드 지우기·고치기, 다른 버킷에 사진 올리기
  - 됨: 로그인 사용자 보드 만들기, 손님 보드 읽기, 손님 카드 붙이기, 손님 사진 올리기
  - 주인 아닌 사람 카드 지우기 0건, 주인 카드 지우기 1건, 손님 사진 목록 보기 0건
- [x] 보안 점검(advisors): 처음 2건 경고(Supabase가 만든 `rls_auto_enable` 함수를 브라우저 API로 부를 수 있음) → 실행 권한을 빼서 0건. RLS 자동 적용은 계속 동작함을 확인
- [x] 성능 점검(advisors): "아직 안 쓴 인덱스" 안내 2건뿐 (새로 만든 목록용 인덱스라 정상)
- 알아 둘 한계
  - "보드 읽기: 누구나"라서, 공개 키로 API를 직접 부르면 **모든 보드 목록**(제목·설명)을 볼 수 있다. 링크를 아는 사람만 보게 하려면 보드 읽기를 id로 한 개씩만 주는 함수로 바꿔야 한다
  - 카드와 사진 올리기를 가입 없이 열어 두었으므로, 마음먹은 사람은 아무 보드에 카드·사진을 계속 올릴 수 있다 (사진은 2MB·이미지만). 수업용이면 그대로 두고, 문제가 생기면 보드 주인이 카드를 지운다
  - 카드를 지워도 Storage의 사진 파일은 남는다

### 2-3. 앱 코드 바꾸기

`app.js`의 함수 이름은 그대로 두고, 안쪽만 localStorage 대신 Supabase를 부르게 바꾼다.

| 지금 (`app.js` / 페이지) | 바뀔 내용 |
|---|---|
| `signUp` · `signIn` · `signOut` · `currentUser`: 비밀번호 해시를 localStorage에 저장 | Supabase 로그인 사용. 비밀번호를 앱이 직접 다루지 않음 |
| `createBoard` · `getBoard` · `listMyBoards` | `boards` 테이블에 저장·조회 |
| `addCard` · `listCards` · `deleteCard` | `cards` 테이블에 저장·조회. 삭제 권한은 RLS로 막음 |
| 사진: `canvas.toDataURL`로 글자로 바꿔 카드에 통째로 저장(`board.html`) | Storage에 올리고 카드에는 주소만 저장 |
| 실시간: `window.addEventListener("storage", …)` (`board.html`) | Supabase Realtime 구독 → 다른 사람 화면에도 바로 반영 |
| 함수가 바로 값을 돌려줌 | 서버를 부르므로 `async`/`await`. 각 페이지에서 부르는 곳에 `await` 추가 |
| 맨 위 안내 「이 브라우저에만 저장됩니다」(`showSetupNotice`) | 사실이 아니게 되므로 빼거나 문구를 바꿈 |

- [x] 위 표대로 코드 수정 (함수 이름은 그대로, 안쪽만 Supabase로)
  - `supabase-js@2.49.4`를 unpkg에서 버전 고정 + 무결성 해시(SRI)로 불러온다 (네 페이지 모두)
  - `app.js`에 프로젝트 주소와 **publishable key(공개 키)** 만 넣었다. 비밀 키는 없다
  - 가입하면 바로 로그인되어 대시보드로 간다. 메일 확인을 다시 켜면 「가입 확인 메일을 보냈습니다」 안내가 나오도록 코드는 남겨 두었다
  - 사진은 긴 변 800px JPEG로 줄여 `card-images/<보드 id>/<새 id>.jpg`에 올리고 카드에는 주소만 저장한다
  - 보드 화면 위 표시가 「이 브라우저에만 저장됨」 → 「실시간 반영 중」으로 바뀌었다. 맨 위 저장 위치 안내는 뺐다
- [x] 로컬(127.0.0.1)에서 동작 확인 (Aside, SQL로 만든 시험 보드 사용 → 확인 뒤 보드·카드·시험 계정·사진 파일 모두 지움)
  - 보드 열기, 손님이 카드 붙이기, 사진 카드(800px로 줄어 올라가고 보임) 됨
  - 탭 B에서 붙인 카드가 탭 A에 새로고침 없이 나타남. 서버에서 지운 카드가 두 탭에서 바로 사라짐
  - 손님은 지우기 버튼이 없고, 억지로 불러도 「보드 주인만 지울 수 있습니다」로 막힘
  - 없는 보드(`id=none`, 없는 uuid)는 「보드를 찾을 수 없습니다」
  - 로그인 안 하고 `dashboard.html`을 열면 `login.html`로 넘어감
  - 휴대폰 폭(375px)에서 가로 넘침 0, 콘솔 오류 0건
  - **확인 못 한 것**: 가입·로그인·보드 만들기·주인이 카드 지우기. Claude는 실제 비밀번호로 Supabase에 로그인하지 않으므로 2-4에서 사용자가 확인한다
- [x] 커밋(`0a1c861`)·push 후 `wrangler deploy` → 버전 `6baa3df9-f170-4a36-ac0d-f9ff0ba8ef9e`
  - 첫 배포에 `supabase/` SQL 파일도 올라가서 `.assetsignore`에 `supabase`를 넣고 다시 배포했다. 지금 SQL 주소는 404
- [x] 배포본 확인 (Aside): 첫 화면에 저장 위치 안내 없음, Supabase 불러옴, 없는 보드 안내, 로그인 안 하면 대시보드 → 로그인 화면, 콘솔 오류 0건

### 2-4. 2단계 배포 후 확인 (두 사람으로)

- [x] **[사용자]** A가 PC에서 가입 → 보드 만들기 (배포본 `df0366e6`). Supabase에 계정 1개, 보드 1개(주인 = 가입한 계정)가 저장된 것을 SQL로 확인했다
- [ ] A가 링크 복사
- [ ] **[사용자]** B 역할: 휴대폰에서 링크를 열면 같은 보드가 보인다
- [ ] **[사용자]** B가 가입 없이 카드를 붙이면, A 화면에 새로고침 없이 나타난다
- [ ] 사진 카드가 양쪽에서 보인다
- [ ] B는 카드를 지울 수 없고, A(보드 주인)는 지울 수 있다
- [ ] 로그인하지 않은 사람은 대시보드(`dashboard.html`)에 들어가지 못한다
- [ ] 없는 보드 id로 열면 「보드를 찾을 수 없습니다」가 나온다
- [ ] 시크릿 창에서도 같은 보드가 보인다 (브라우저 저장이 아니라는 확인)

---

## 공통: 배포 뒤 운영

- [ ] 레포 README의 "내 컴퓨터에서 열기"·"알아 둘 한계"를 실제 상태에 맞게 고친다
- [ ] Cloudflare Workers·Supabase 무료 플랜 한도를 확인한다 (요청 수, DB 용량, 사진 저장 용량)
- [ ] 고칠 때마다 커밋 → push → `wrangler deploy` (자동 배포를 연결했다면 push만)

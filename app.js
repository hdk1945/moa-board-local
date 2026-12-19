// 모든 페이지가 같이 쓰는 함수 모음

// 카드 색: CSS 클래스 이름 → 화면에 보이는 이름
const CARD_COLORS = {
  butter: "노랑", peach: "살구", mint: "민트",
  sky: "하늘", lilac: "라벤더", paper: "흰색",
};

// 태그를 만든다. 글자는 textContent로 넣어서 HTML로 해석되지 않게 한다.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function toast(message) {
  let box = document.querySelector(".toast");
  if (!box) box = document.body.appendChild(el("div", "toast"));
  box.textContent = message;
  box.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove("show"), 2600);
}

// ---------- 저장: Supabase ----------

// 공개 키(publishable key)다. 브라우저에 들어가도 되는 값이고, 누가 무엇을 할 수 있는지는
// Supabase의 권한 규칙(RLS, supabase/migrations/)이 막는다. 비밀 키는 여기에 넣지 않는다.
const SUPABASE_URL = "https://dakrbjmdfoseywpyfryu.supabase.co";
const SUPABASE_KEY = "sb_publishable_XshxQb6N2ZPjOOSNgoDhqw_G5CB03yy";
const PHOTO_BUCKET = "card-images";
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// Supabase 오류를 화면에 보여 줄 한국어 메시지로 바꿔서 던진다
function fail(error, fallback) {
  const text = error?.message || "";
  const known = [
    [/invalid login credentials/i, "이메일 또는 비밀번호가 맞지 않습니다."],
    [/email not confirmed/i, "가입 확인 메일의 링크를 먼저 눌러 주세요."],
    [/already registered/i, "이미 가입된 이메일입니다. 로그인 탭에서 들어오세요."],
    [/email address .* is invalid/i, "쓸 수 없는 이메일 주소입니다. 실제로 쓰는 이메일을 넣어 주세요."],
    [/password should be at least/i, "비밀번호를 6자 이상으로 정해 주세요."],
    [/rate limit/i, "요청이 너무 많습니다. 잠시 뒤에 다시 해 주세요."],
    [/failed to fetch|network/i, "인터넷 연결을 확인해 주세요."],
  ];
  const found = known.find(([pattern]) => pattern.test(text));
  throw new Error(found ? found[1] : fallback + (text ? ": " + text : ""));
}

// ---------- 계정 ----------

// 이 함수들은 실패하면 화면에 그대로 보여 줄 한국어 메시지로 Error를 던진다

// 가입. 가입 확인 메일을 보냈으면 { needsConfirm: true }를 돌려준다
async function signUp(email, password) {
  email = email.trim().toLowerCase();
  if (password.length < 6) throw new Error("비밀번호를 6자 이상으로 정해 주세요.");
  const { data, error } = await db.auth.signUp({
    email, password,
    options: { emailRedirectTo: new URL("dashboard.html", location.href).href },
  });
  if (error) fail(error, "가입하지 못했습니다");
  // 이미 가입된 이메일이면 Supabase는 오류 대신 identities가 빈 사용자를 돌려준다
  if (data.user && data.user.identities?.length === 0) throw new Error("이미 가입된 이메일입니다. 로그인 탭에서 들어오세요.");
  if (!data.session) return { needsConfirm: true };
  return { id: data.user.id, email: data.user.email };
}

async function signIn(email, password) {
  email = email.trim().toLowerCase();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) fail(error, "로그인하지 못했습니다");
  return { id: data.user.id, email: data.user.email };
}

async function signOut() {
  await db.auth.signOut();
}

async function currentUser() {
  const { data } = await db.auth.getSession();
  const user = data.session?.user;
  return user ? { id: user.id, email: user.email } : null;
}

// ---------- 보드 ----------

// 내 보드, 최신순. 보드마다 card_count(카드 수)를 붙인다
async function listMyBoards(userId) {
  const { data, error } = await db.from("boards")
    .select("*, cards(count)")
    .eq("owner", userId)
    .order("created_at", { ascending: false });
  if (error) fail(error, "보드를 불러오지 못했습니다");
  return data.map(({ cards, ...b }) => ({ ...b, card_count: cards[0]?.count ?? 0 }));
}

async function createBoard({ title, description }) {
  const user = await currentUser();
  if (!user) throw new Error("로그인이 필요합니다");
  const { data, error } = await db.from("boards")
    .insert({ title, description: description || null })
    .select()
    .single();
  if (error) fail(error, "만들지 못했습니다");
  return data;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// 없거나 모양이 틀린 id면 null
async function getBoard(id) {
  if (!UUID.test(id)) return null;
  const { data, error } = await db.from("boards").select("*").eq("id", id).maybeSingle();
  if (error) fail(error, "보드를 불러오지 못했습니다");
  return data;
}

// ---------- 카드 ----------

// ponytail: 최근 300장만 돌려준다. 더 필요하면 "더 보기" 페이지 나누기를 붙인다
async function listCards(boardId) {
  const { data, error } = await db.from("cards")
    .select("*")
    .eq("board_id", boardId)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) fail(error, "카드를 불러오지 못했습니다");
  return data;
}

// image: 사진 파일(Blob) 또는 null. 사진은 Storage에 올리고 카드에는 주소만 저장한다
async function addCard({ board_id, author_name, content, color, image }) {
  let image_url = null;
  if (image) {
    const path = board_id + "/" + newId() + ".jpg";
    const { error } = await db.storage.from(PHOTO_BUCKET).upload(path, image, { contentType: "image/jpeg" });
    if (error) fail(error, "사진을 올리지 못했습니다");
    image_url = db.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  }
  const { data, error } = await db.from("cards")
    .insert({ board_id, author_name, content, color, image_url })
    .select()
    .single();
  if (error) fail(error, "붙이지 못했습니다");
  return data;
}

// 보드 주인만 지울 수 있다 (서버 규칙이 막는다. 주인이 아니면 0장이 지워진다)
async function deleteCard(id) {
  const { data, error } = await db.from("cards").delete().eq("id", id).select("id");
  // 로그인하지 않은 사람은 권한 오류(42501), 주인이 아닌 사람은 0장으로 막힌다
  if (error?.code === "42501") throw new Error("보드 주인만 지울 수 있습니다");
  if (error) fail(error, "지우지 못했습니다");
  if (data.length === 0) throw new Error("보드 주인만 지울 수 있습니다");
}

// 이 보드에 카드가 붙거나 지워지면 바로 알려 준다 (다른 사람 화면 포함)
function watchCards(boardId, { onAdd, onRemove, onStatus }) {
  return db.channel("cards:" + boardId)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "cards", filter: "board_id=eq." + boardId },
      payload => onAdd(payload.new))
    // 지울 때는 보드로 거를 수 없어서 id만 온다. 화면에 없는 id는 onRemove 쪽에서 무시한다
    .on("postgres_changes", { event: "DELETE", schema: "public", table: "cards" },
      payload => onRemove(payload.old.id))
    .subscribe(status => onStatus?.(status));
}

function boardLink(id) {
  return new URL("board.html?id=" + id, location.href).href;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("링크를 복사했습니다");
  } catch {
    prompt("아래 링크를 복사하세요", text);
  }
}

function timeAgo(iso) {
  const sec = Math.round((new Date(iso) - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("ko", { numeric: "auto" });
  for (const [unit, size] of [["day", 86400], ["hour", 3600], ["minute", 60]]) {
    if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit);
  }
  return "방금";
}

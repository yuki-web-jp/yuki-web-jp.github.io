// YUKI WEB — 歩いて見る版: ①ロビー → ②廊下 → 右の壁のギャラリー → 奥の扉 → ③展望ホール（料金・YUKI WEB について・相談）
// ・写真は大きく引き伸ばさない。部屋から部屋へは「小さなズーム + ぼかし + 光」で移る
// ・1回のスクロール（スワイプ）で、次の場所へ進んで止まる。ギャラリーだけは、壁に沿って歩く
// ・ギャラリーは、廊下の写真を撮ったカメラと同じ位置から、右の壁のほうへ体を向けて近づく。壁・床・天井は、廊下の写真の
//   右の壁・床・天井を、まっすぐな形に直したもの（img/hero/wall-bay / wall-floor / wall-ceil）。柱から柱までの1区切りをくり返し並べる
// ・文字は、止まってから出す。移動中は出さない
const M = 4.098, RC = .547;   // 壁の1区切りの幅と、その中で作品を掛けるくぼみの中心（左から）。長さの単位は「目の高さ = 1」
// 廊下の写真を撮ったカメラ（写真から測った数字）: T0 = 最初の区切りまでの距離 / RW = 右の壁までの距離 / TANH = 写真の横の広さ / HV = 写真の中の地平線 / TH = 廊下に対する向きのずれ / DEND = 突き当たりまでの距離
const T0 = 7.033, RW = 2.7, TANH = .6364, HV = .5437, TH = 9.3 * Math.PI / 180, DEND = 18.4;
const PG = 3.9;                       // ギャラリーで、壁を見る距離（大きいほど、遠くから望遠で見た落ち着いた見え方になる）
const ZC = 1.06, ZX = 1.24, ZE = 1.4; // 廊下の写真の拡大率: 入口に着いたとき / 奥へ向き直ったとき / 奥の扉の前で止まったとき
const ORB = [.8225, .607, .0595];     // ロビーの球体: 中心の位置（写真の左上を 0、右下を 1）と、半径（写真の横幅に対して）
// 写真ごとの数字。door = 出入口の位置 / fxS = スマホで画面の中央に置く横の位置 / crop = スマホ用の写真が、元の写真のどこか [左, 幅]
const PH = {
  lobby: { ar: 7680 / 4324, door: [.672, .652], fxS: .6, crop: [.36016, .47995], sp: 'lobby-ps.webp', cropW: [.36, .64], spW: 'lobby-pw.webp', set: [['lobby-p.webp', 1920], ['lobby-p2.webp', 2880], ['lobby-4k.webp', 3840], ['lobby-8k.webp', 7680]], blur: 'lobby-b.webp' },
  hall:  { ar: 16 / 10,     door: [.5, .64], fxS: .5, crop: [.26, .48], sp: 'hall-ps.webp', set: [['hall-p.webp', 1920], ['hall-p2.webp', 2880], ['hall-4k.webp', 3840], ['hall-8k.webp', 7680]], blur: 'hall-b.webp' },
  cor:   { ar: 16 / 9,      door: [.629, .544], fxS: .68, crop: [.43997, .47995], sp: 'corridor-ps.webp', set: [['corridor-4k.webp', 3840], ['corridor-8k.webp', 7680]], blur: 'corridor-b.webp' },
};
// 廊下の窓の外で、またたくネオン [左%, 上%, 色, 周期(秒)]
// ③展望ホール: 窓の外の街の灯り [左%, 上%, 色, 周期(秒)] と、床の光の線（写真の中の線の上を、窓のほうへ光が流れる。数字は写真 1280×800 の上の位置）
const CITY = [[16.9, 51, '#ffd9a0', 4.6], [23.7, 46.5, '#ffffff', 3.4], [37.3, 48.4, '#8fe0ff', 5.1], [44.2, 61, '#ffffff', 4.2], [50.4, 66.5, '#ffd9a0', 3.8], [57.2, 57, '#7fd8ff', 4.9], [63.3, 43.6, '#8fe0ff', 3.2], [74.2, 33.2, '#ffffff', 5.6], [82.5, 42.8, '#8fe0ff', 4.4]];
const HLINE = ['581,800 588,723 527,690 515,667 553,590', '699,800 692,723 753,690 765,667 727,590', '0,723 263,723 497,670', '1280,723 1017,723 783,670'];
const NEON = [[3.1, 40.5, '#ff5fb0', 3.1], [5.1, 61.5, '#5ff0e0', 4.3], [7.9, 26.2, '#7fd8ff', 5.2], [12.4, 42, '#ffffff', 3.7], [16.6, 51, '#ff6fc0', 4.7], [18.2, 36.8, '#8fe0ff', 2.9], [34.5, 50, '#ffd9a0', 4.1], [53.6, 52.2, '#ff6fc0', 3.4]];

export function initTour({ el, works, onOpen, onRoom, reduce = false, contact = {} }) {
  const root = document.documentElement, H = 'img/hero/', n = works.length;
  const mk = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = k => k * k * (3 - 2 * k), ss = k => k * k * k * (k * (k * 6 - 15) + 10), eIn = k => k * k * k, eOut = k => 1 - (1 - k) ** 3, eIO = k => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2, sq = k => (ss(k) + sm(k)) / 2;   // sq = 体の向きを変えるときの動き方（動きだしが遅れないように、少し早く立ち上がる）
  const now = () => performance.now();
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const NARROW = matchMedia('(max-width:600px),(max-aspect-ratio:4/5)');   // スマホ・縦長の画面（index.html の見た目の条件と同じ）

  /* ---------- 画面の部品 ---------- */
  const scene = (cls, fx) => { const s = mk(`<div class="t-sc ${cls}"><div class="t-tn"><div class="t-box"><img class="t-ph" alt="" decoding="async"><img class="t-bl" alt="" decoding="async"><div class="t-fx">${fx}</div></div></div></div>`); s._tn = s.firstElementChild; s._b = s._tn.firstElementChild; [s._ph, s._bl, s._fx] = s._b.children; return s; };
  // ①ロビー: 床の光のライン（入口へ流れる。ひかえめに）、球体（押すと「ABOUT YUKI WEB」の窓が開く）
  const lobby = scene('t-lobby', `<svg class="fx-ln" viewBox="0 0 110 340" preserveAspectRatio="none" aria-hidden="true"><polygon points="12.5,340 17.5,340 102.4,8 101.6,8"/></svg><div class="fx-run l"><i></i></div><div class="fx-sph"><i></i></div><button class="t-orb" type="button" aria-label="球体にふれて、YUKI WEB についての窓を開く"><i></i><b></b><span>ABOUT</span></button>`);
  const orb = lobby._fx.querySelector('.t-orb');
  // ②廊下: 床のライン（写真にもともとある線）を光が流れる、窓の外のネオン、窓を伝う雨
  const cor = scene('t-cor', `<div class="fx-rain"><i></i></div>${NEON.map(([x, y, c, d], i) => `<b class="fx-n" style="left:${x}%;top:${y}%;--c:${c};--d:${d}s;--dl:${(-i * .83).toFixed(2)}s"></b>`).join('')}<div class="fx-run c"><i></i></div>`);
  // ③展望ホール: 床の光の線（窓のほうへ流れる）、窓の外の街の灯り
  const hall = scene('t-hall', `<svg class="fx-hs" viewBox="0 0 1280 800" preserveAspectRatio="none" aria-hidden="true">${HLINE.map(p => `<polyline points="${p}" pathLength="1"/>`).join('')}</svg>${CITY.map(([x, y, c, d], i) => `<b class="fx-n" style="left:${x}%;top:${y}%;--c:${c};--d:${d}s;--dl:${(-i * .71).toFixed(2)}s"></b>`).join('')}`);
  // ②の壁: 作品が額のように並ぶ（壁・床・天井を、奥行きのある空間として置く）
  const wall = mk(`<div class="t-sc t-wall"><div class="t-rm"></div></div>`);
  const rm = wall.firstElementChild;
  const bk = mk(`<div class="t-bk"></div>`), vg = mk(`<div class="t-vg"></div>`), flash = mk(`<div class="t-fl"><i></i><b></b></div>`), dk = mk(`<div class="t-dk"></div>`);
  const [fi, fb] = flash.children;
  const pLobby = el.querySelector('#tpLobby');
  const pCor = mk(`<div class="t-p t-pc"><span class="k">02 GALLERY</span><span class="h jp">制作作品</span><span class="s">右の壁に、${n}つの作品が並んでいます。</span></div>`);
  const pExit = mk(`<div class="t-p t-pc"><span class="k">NEXT — 03 VIEW</span><span class="h jp">展望ホール</span><span class="s">この先に、料金とご相談の窓口があります。</span></div>`);
  // ③展望ホールの中で止まる6か所（ご相談・ご依頼のための場所）。板の形と大きさは、場所ごとに変える（同じ形の板を並べない）
  const mail = (contact.mail || '').replace(/^mailto:/, '');
  const IGI = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r=".7" fill="currentColor" stroke="none"/></svg>`;
  const VS = [['intro', 'INTRO', 'はじめに'], ['service', 'SERVICE', 'できること'], ['price', 'PRICE', '料金'], ['process', 'PROCESS', '制作の流れ'], ['why', 'WHY', '一人で担当'], ['contact', 'CONTACT', 'ご相談']];
  const pHall = [
    // 1. INTRODUCTION: 板を置かず、夜景の上に大きな文字だけ
    mk(`<div class="t-p t-v t-v0"><span class="k">03 VIEW — INTRODUCTION</span><span class="h en">A NEW PERSPECTIVE<br>FOR YOUR BUSINESS</span><span class="ln"></span><span class="s jp">お店やブランドの魅力を、<br class="nw">Webサイトという形に。</span><span class="s2">デザインから制作、公開まで。<br>一つひとつの個性に向き合い、<br class="nw">オリジナルのWebサイトを制作します。</span></div>`),
    // 2. SERVICE: 横に長いガラスの帯。4つを細い線で区切る（カードにしない）
    mk(`<div class="t-p t-v t-v1"><span class="k">SERVICE</span><span class="h en">WHAT WE DO</span><ol class="vs">
      <li><b>01</b><strong>Webサイトのデザイン</strong><span>お店の雰囲気に合わせて、色・写真・文字の見せ方を考えます。</span></li>
      <li><b>02</b><strong>Webサイトの制作</strong><span>考えたデザインを、コードで一つひとつ形にします。</span></li>
      <li><b>03</b><strong>スマートフォン対応</strong><span>スマホでも読みやすく、操作しやすいページにします。</span></li>
      <li><b>04</b><strong>公開サポート</strong><span>無料のURLでの公開まで、お手伝いします。</span></li></ol></div>`),
    // 3. PRICE: いちばん目立つ板。料金と「ご納得いただけた場合にお支払い」をはっきり
    mk(`<div class="t-p t-v t-v2"><span class="k">PRICE</span><span class="h en">SIMPLE &amp; TRANSPARENT</span><span class="pl">ONE-PAGE WEBSITE</span><span class="yen"><i>¥</i>20,000<small>（税込）</small></span><span class="pn">1ページのWebサイト制作</span><span class="pay"><em>PAYMENT</em>完成したサイトをご確認いただいた後、<br>ご納得いただけた場合にお支払い</span><ul class="pi"><li>月額管理費なし</li><li>ドメイン取得・更新費用は別途</li></ul><button type="button" class="t-tx" data-room="service">くわしい条件・よくあるご質問<span class="ar">→</span></button></div>`),
    // 4. PROCESS: 光の線の上に、6つの点（スマホでは縦に並ぶ）
    mk(`<div class="t-p t-v t-v3"><span class="k">PROCESS</span><span class="h en">FROM IDEA TO WEBSITE</span><ol class="vp">${[['CONTACT', 'Instagram DMなどからご相談'], ['HEARING', 'お店やご希望についてヒアリング'], ['DESIGN &amp; BUILD', 'デザイン・制作'], ['REVIEW', '完成したサイトをご確認'], ['PAYMENT', 'ご納得いただけた場合にお支払い'], ['DELIVERY', '公開・納品']].map(([e, j], i) => `<li${i === 4 ? ' class="em"' : ''}><i></i><b>${String(i + 1).padStart(2, '0')}</b><strong>${e}</strong><span>${j}</span></li>`).join('')}</ol></div>`),
    // 5. WHY YUKI WEB: 左に言葉、右に4つの特徴（細い線で区切る）
    mk(`<div class="t-p t-v t-v4"><div class="l"><span class="k">WHY YUKI WEB</span><span class="h en">ONE PERSON,<br>ONE CONSISTENT VISION</span><span class="s">ご相談を伺う人と、実際にサイトを制作する人は同じです。最初のお話から完成まで、一人の制作者が一貫して担当します。</span></div><ul class="vw"><li>相談から制作まで、同じ人が担当</li><li>お店ごとに、デザインを考える</li><li>テンプレートをそのまま使い回さない</li><li>完成したサイトを確認してから、お支払い</li></ul></div>`),
    // 6. CONTACT: 板を置かず、大きな言葉と、Instagram の相談ボタン（いまの Instagram のリンクをそのまま使う）
    mk(`<div class="t-p t-v t-v5"><span class="k">CONTACT</span><span class="h en">LET’S TALK ABOUT<br>YOUR BUSINESS.</span><span class="s">まずは、お店やブランドについて<br class="nw">聞かせてください。<br>まだ具体的に決まっていなくても大丈夫です。<br class="nw">お気軽にご相談ください。</span><span class="b">${contact.ig ? `<a class="t-cb t-ig" href="${contact.ig}" target="_blank" rel="noopener">${IGI}Instagram で相談する<span class="ar">↗</span></a>` : ''}</span>${mail ? `<a class="t-ml" href="mailto:${mail}"><span>メールでのご相談</span>${mail}</a>` : ''}</div>`),
  ];
  const NH = pHall.length;
  // ホールの中の案内（いまどこか・押すとそこへ）。PC は文字、スマホは点
  const vnav = mk(`<nav class="t-vn" aria-label="展望ホールの中の案内">${VS.map(([, e, j], i) => `<button type="button" data-j="${i}" aria-label="${e}（${j}）"><i></i><span>${e}</span></button>`).join('')}</nav>`);
  const pCap = mk(`<div class="t-p t-cap"><span class="k"></span><span class="h jp"><span></span><small></small></span><span class="s"><span class="tag"></span><button type="button" class="t-open">作品を開く<span class="ar">→</span></button></span></div>`);
  const hud = mk(`<div class="t-hud" role="navigation" aria-label="いまいる場所（押すと、その部屋へ移動します）"><button type="button" data-go="0"><b>01</b>Lobby</button><i></i><button type="button" data-go="1"><b>02</b>Gallery</button><i></i><button type="button" data-go="2"><b>03</b>View</button></div>`);
  const go = mk(`<button class="t-go" type="button"><span></span><i></i></button>`), goTx = go.firstElementChild;
  const back = mk(`<button class="t-back" type="button" aria-label="ロビーへ戻る"><i></i><span>ロビー<span class="t-bk2">へ戻る</span></span></button>`);   // スマホでは「‹ ロビー」と短く（ホールの案内に場所をゆずる）
  const peek = mk(`<button class="t-peek" type="button"><span></span><i></i></button>`), peekTx = peek.firstElementChild;
  // ロビーの窓（2つ）: 球体 → ABOUT YUKI WEB ／ 名前（YUKI WEB の四角い印） → 松本 悠生のこと。どちらも、閉じるとロビーに戻る
  const dlg = {
    about: mk(`<div class="t-ct" role="dialog" aria-modal="true" aria-labelledby="tdAb"><div class="t-p t-ctp t-ab"><button class="t-x" type="button" aria-label="閉じて、ロビーに戻る"></button><span class="k">ABOUT YUKI WEB</span><span class="h jp" id="tdAb">小さなWebデザインスタジオ。</span><span class="ln"></span><span class="s">ご相談からデザイン、制作まで、<br>ゆうきが真心込めて担当させていただきます。</span><span class="s">お店やブランドが持つ個性を、<br>それぞれのお店に合ったデザインで表現します。</span><span class="b"><button type="button" class="t-cb" data-v="intro">サービスと料金を見る<span class="ar">→</span></button><button type="button" class="t-tx" data-x>ロビーに戻る</button></span></div></div>`),
    owner: mk(`<div class="t-ct" role="dialog" aria-modal="true" aria-labelledby="tdOw"><div class="t-p t-ctp t-ow"><button class="t-x" type="button" aria-label="閉じて、ロビーに戻る"></button><img class="me" src="img/me-s.jpg" width="240" height="240" alt="松本 悠生" decoding="async"><span class="k">YUKI WEB — OWNER</span><span class="h jp" id="tdOw">松本 悠生</span><span class="q"><span>お店に来る前から<br class="nw">お店の良さをお客様へ。</span><span>コードで一つ一つ丁寧に作ることで<br>唯一無二のサイトへ。</span></span><span class="b"><button type="button" class="t-cb" data-d="about">ABOUT YUKI WEB<span class="ar">→</span></button><button type="button" class="t-tx" data-x>ロビーに戻る</button></span></div></div>`),
  };
  el.prepend(lobby, bk, cor, wall, hall, vg, flash, dk);   // bk = 廊下・壁の後ろに敷く暗い面（体の向きを変えるあいだ、ロビーの写真が透けて見えないように）
  el.append(pCor, pExit, pCap, ...pHall, vnav, hud, back, peek, go, dlg.about, dlg.owner);
  const nameBtn = pLobby && pLobby.querySelector('.t-name');
  cor._fx.firstElementChild.style.setProperty('--rain', (() => {   // 雨のしずく（小さな模様を1枚作って、くり返し流す）
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); let r = 11; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    x.strokeStyle = '#d7e8ff'; x.lineCap = 'round';
    for (let i = 0; i < 22; i++) { const px = rnd() * 128, py = rnd() * 256, l = 10 + rnd() * 26; x.lineWidth = .6 + rnd() * .7; x.globalAlpha = .25 + rnd() * .55; for (const oy of [0, -256, 256]) { x.beginPath(); x.moveTo(px, py + oy); x.lineTo(px - l * .12, py + oy + l); x.stroke(); } }
    return `url(${c.toDataURL()})`; })());

  /* ---------- 大きさと配置 ---------- */
  let vw = 0, vh = 0, narrow = null, U = 1, JY = 0, FW = 2.36, FH = 1.475, FG = .385, S = [], TOT = 0, PSI = .31, sOut = 0, panMax = 0, wide = false;
  const frames = [], segs = [];
  const loaded = img => new Promise(r => { const ok = () => (img.decode ? img.decode().then(r, r) : r()); if (img.complete && img.naturalWidth) ok(); else { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', r, { once: true }); } });
  function setSrc(sc, key) { const p = PH[key], im = sc._ph, b = sc._b;
    if (narrow) { const w = key === 'lobby' && wide, c = w ? p.cropW : p.crop; im.removeAttribute('srcset'); im.removeAttribute('sizes'); b.style.setProperty('--cl', c[0] * 100 + '%'); b.style.setProperty('--cw', c[1] * 100 + '%'); im.src = H + (w ? p.spW : p.sp); }
    else { b.style.setProperty('--cl', '0%'); b.style.setProperty('--cw', '100%'); im.sizes = Math.ceil(sc._W * 1.07) + 'px'; im.srcset = p.set.map(([f, w]) => `${H}${f} ${w}w`).join(', '); }
    return loaded(im); }
  function build() {   // 壁を並べる。s = 壁に沿って歩いた距離（入口側が 0、奥へ行くほど大きい = 画面では左へ）
    const NB = narrow ? Math.ceil(n / 2) : n; TOT = (NB + 1) * M; S = []; frames.length = 0;
    works.forEach((w, i) => { const b = narrow ? i >> 1 : i, c = (b + (b % 2 ? RC : 1 - RC)) * M, alone = narrow && i === n - 1 && n % 2; S.push(narrow && !alone ? c + (i % 2 ? .62 : -.62) : c); });
    sOut = S[n - 1] + 1.6;                                   // 最後の作品を過ぎて、奥の扉のほうへ向き直る場所
    const B0 = -3, B1 = Math.ceil((sOut + DEND) / M);     // 並べる区切りの範囲（入口の手前から、奥の扉まで）
    // 壁・床・天井は、区切りごとに分けて置く（長い1枚にすると、カメラの真横を通るときに、手前側が描かれなくなる）。1つおきに左右を裏返して、つなぎ目をそろえる
    let h = '';
    for (let b = B0; b <= B1; b++) h += `<div class="t-seg${((b % 2) + 2) % 2 ? ' f' : ''}${b * M > DEND - T0 - .3 ? ' x' : ''}" style="left:calc(var(--u)*${(TOT - (b + 1) * M).toFixed(4)})"><div class="t-cl"></div><div class="t-flr"><i style="animation-delay:${((b % 2) + 2) % 2 ? -2.3 : 0}s"></i></div><div class="t-bay"><i></i><i></i></div></div>`;
    h += works.map((w, i) => { const x = S[i] + FW / 2 > DEND - T0 - .4 ? ' x' : '', l = `left:calc(var(--u)*${(TOT - S[i]).toFixed(4)})`, g = w.glow || '190,210,235';   // 額と、その作品の色の光（壁・床）
      return `<div class="t-gl${x}" style="${l};--c:${g}"></div><div class="t-gf${x}" style="${l};--c2:${w.glow2 || g}"></div><button class="t-fr${x}" type="button" data-i="${i}" style="${l}" aria-label="${w.jp}（${w.kind}）を開く"><img alt="" decoding="async"></button>`; }).join('');
    rm.innerHTML = h; segs.length = 0;
    rm.querySelectorAll('.t-seg').forEach((e, j) => { e._s0 = (B0 + j) * M; e._on = true; segs.push(e); });
    rm.querySelectorAll('.t-fr').forEach(f => frames.push(f));
  }
  const loadNear = ref => frames.forEach((f, i) => { const im = f.firstElementChild; if (!im._on && Math.abs(S[i] - (ref === undefined ? s : ref)) < M * 2.4) { im._on = 1; const p = `img/w/${works[i].id}-${narrow ? 'sp' : 'pc'}`; im.sizes = Math.ceil(FW * U) + 'px'; im.srcset = `${p}.jpg ${narrow ? 640 : 1600}w, ${p}2.webp ${narrow ? 900 : 2400}w`; im.src = p + '.jpg'; } });   // 画面が細かい端末では、細かく撮った画像（-pc2 / -sp2）を使う
  const rdy = {};
  const needHall = () => rdy.hall || (rdy.hall = rdy.cor.then(() => { hall._bl.src = H + PH.hall.blur; return setSrc(hall, 'hall'); }));   // ホールの写真は、近づいてから読みこむ
  let HP = [];   // ホールの中の3か所: [写真の拡大率, 横のずれ, 縦のずれ]（ずれは写真の幅・高さに対して）
  function layout() {
    vw = el.clientWidth || innerWidth; vh = el.clientHeight || innerHeight; const nw = NARROW.matches, ch = nw !== narrow; narrow = nw;   // まだ画面に出ていないとき（2D から切り替える前）は、窓の大きさで測る
    for (const [sc, key] of [[lobby, 'lobby'], [cor, 'cor'], [hall, 'hall']]) { const p = PH[key], b = sc._b, W = Math.max(vw, vh * p.ar), Hh = W / p.ar, l = clamp(vw / 2 - (narrow ? p.fxS : .5) * W, vw - W, 0), t = (vh - Hh) / 2;
      b.style.left = l + 'px'; b.style.top = t + 'px'; b.style.width = W + 'px'; b.style.height = Hh + 'px'; b.style.setProperty('--ox', p.door[0] * 100 + '%'); b.style.setProperty('--oy', p.door[1] * 100 + '%');
      sc._door = [l + p.door[0] * W, t + p.door[1] * Hh]; sc._W = W; sc._l = l; sc._t = t; sc._H = Hh; }
    cor._pp = [cor._l + .5 * cor._W, cor._t + HV * cor._H]; cor._f = cor._W / 2 / TANH;   // 廊下の写真の「レンズの中心」と、焦点の距離（画面の上での長さ）
    lobby._orb = [lobby._l + ORB[0] * lobby._W, lobby._t + ORB[1] * lobby._H, ORB[2] * lobby._W];
    const right = lobby._l + lobby._W * (narrow ? (wide ? PH.lobby.cropW[0] + PH.lobby.cropW[1] : PH.lobby.crop[0] + PH.lobby.crop[1]) : 1);   // 球体が画面の外にあるときは、横に見まわせるようにする
    panMax = lobby._orb[0] + lobby._orb[2] > vw - 8 ? Math.max(0, Math.min(lobby._orb[0] - vw * .5, right - vw)) : 0;
    if (panMax < lobby._orb[0] + lobby._orb[2] * .6 - vw) panMax = 0;   // 見まわしても球体が入りきらないあいだ（広い写真を読みこむ前）は、出さない
    // 作品は大きく見せる: PC は画面の幅の6割ほど、スマホは幅の7割ほど（上は現在地の表示、下は説明の板に重ならない大きさ）
    [FW, FH, FG, PSI] = narrow ? [.975, 1.74, .3, .35] : [2.36, 1.475, .33, .3];
    JY = Math.round(vh * (narrow ? .84 : .88)); U = narrow ? Math.min(vh * .84 / 2.52, (JY - 128) / (FG + FH)) : Math.min(vw / 3.8, vh * .425);
    // 6か所: 少しずつ窓へ寄り、左右へ小さく揺れる（ホールの広さを感じるように。大きくは動かさない）
    HP = narrow ? [[1.04, 0, 0], [1.065, .03, 0], [1.09, 0, -.004], [1.115, -.03, 0], [1.14, .02, -.006], [1.17, 0, -.008]] : [[1.04, 0, 0], [1.065, .014, .002], [1.09, 0, -.002], [1.115, -.016, .002], [1.14, .012, -.004], [1.17, 0, -.01]];
    for (const [k, v] of [['--u', U + 'px'], ['--jy', JY + 'px'], ['--fw', FW], ['--fh', FH], ['--fg', FG], ['--gx', narrow ? .9 : 1.7]]) wall.style.setProperty(k, v);
    if (ch) { build(); rdy.lobby = setSrc(lobby, 'lobby'); rdy.cor = rdy.lobby.then(() => { lobby._bl.src = H + PH.lobby.blur; cor._bl.src = H + PH.cor.blur; return setSrc(cor, 'cor'); });
      rdy.wall = rdy.cor.then(() => { loadNear(-T0 + 9); return Promise.all(['wall-bay.webp', 'wall-floor.webp', 'wall-ceil.webp'].map(f => { const im = new Image(); im.src = H + f; return loaded(im); }).concat(loaded(frames[0].firstElementChild))); });
      if (rdy.hall) rdy.hall = setSrc(hall, 'hall');
      if (narrow && !wide) rdy.lobby.then(() => { const im = new Image(); im.src = H + PH.lobby.spW; return loaded(im); }).then(() => { wide = true; if (narrow) { setSrc(lobby, 'lobby'); layout(); ui(!busy); } }); }
    else if (!narrow) for (const sc of [lobby, cor, hall]) sc._ph.sizes = Math.ceil(sc._W * 1.07) + 'px';
    for (const f of frames) if (f.firstElementChild._on) f.firstElementChild.sizes = Math.ceil(FW * U) + 'px';
    const capT = JY - FG * U + (narrow ? 12 : 20), low = !narrow && capT + 130 > vh - Math.max(vh * .034, 16) - 58;   // 作品の説明: 額の下に入りきらないときは、左下に置く
    pCap.classList.toggle('low', low); pCap.style.top = low ? '' : capT + 'px'; pCap.style.left = narrow || low ? '' : vw / 2 - FW * U / 2 + 'px';
    peek.style.top = clamp(lobby._orb[1], 120, vh - 220) + 'px';
  }

  /* ---------- 描く ---------- */
  // lo/co/wo = ロビー・廊下・壁の濃さ / lz, cz = 写真の拡大率 / lb, cb = ぼかしの濃さ / lx = ロビーを横に見まわした量 / cx = 横のずれ
  // gr, gp, gz = 壁を見るカメラ（0 = 廊下の写真を撮った位置と向き、1 = 壁の前）の、向き・場所・レンズ / sr = 廊下の写真を撮った位置（壁に沿った距離）
  // bo = 壁・床・天井の濃さ / fo = 額の濃さ / far = 廊下の写真では突き当たりより奥になる部分の濃さ / bg = 壁の後ろの暗い面 / fi, fs, fb = 出入口の光 / dk = 暗転
  const V = { ho: 0, hz: 1, hb: 0, hx: 0, hy: 0, lo: 0, lz: 1, lb: 0, lx: 0, co: 0, cz: ZC, cb: 0, cx: 0, wo: 0, gr: 0, gp: 0, gz: 0, sr: -T0, bo: 0, fo: 0, far: 0, bg: 0, fi: 0, fs: .1, fb: 0, dk: 0 };
  let s = 0, sT = 0, sv = 0, mx = 0, my = 0, mxT = 0, myT = 0, raf = 0, last = 0, paused = false, turned = false;
  const tws = [], waiters = [];
  const show = (sc, o) => { sc.style.opacity = o; const v = o > .001; if (v !== sc._on) { sc._on = v; sc.classList.toggle('on', v); } sc.style.visibility = narrow && !v ? 'hidden' : ''; };
  const blur = (sc, o, a) => { if (a > .5 && o < .012) o = .012; sc._bl.style.opacity = o;   // その部屋にいるあいだは、目に見えない濃さで先に描いておく（動きだした瞬間に、絵の用意で引っかからないように）
    sc._bl.style.visibility = o > .001 ? 'visible' : 'hidden'; };   // ぼかしの絵は、移動中だけ出す
  function draw() {
    show(lobby, V.lo); if (V.lo > .001) { pLobby.style.setProperty('--mx', mx.toFixed(3)); pLobby.style.setProperty('--my', my.toFixed(3)); }   // 言葉は、写真と逆へ少しだけ動く（手前にある感じ）
    lobby._b.style.transform = `translate3d(${V.lx - mx * 7}px,${-my * 4}px,0) scale(${V.lz})`; blur(lobby, V.lb, V.lo);
    // 廊下の写真。壁のほうへ体を向けるあいだは、撮った場所に立ったまま見まわした形に傾ける（写真の中の奥行きが、そのまま残る）
    const cz = V.cz, tx = V.cx - mx * 7, ty = -my * 4, dr = cor._door, P0 = cor._f * cz, ox0 = dr[0] + cz * (cor._pp[0] - dr[0]) + tx, oy0 = dr[1] + cz * (cor._pp[1] - dr[1]) + ty;
    const psi = PSI + (reduce ? 0 : .17 * clamp(sv / 6.2, -1, 1));   // 歩いているあいだは、進むほうへ少しだけ体を向ける
    const ph0 = Math.PI / 2 + TH, ph = ph0 + (psi - ph0) * V.gr, dl = ph0 - ph;
    show(cor, V.co); cor._b.style.transform = `translate3d(${tx}px,${ty}px,0) scale(${cz})`; blur(cor, V.cb, V.co);
    if (dl > .0005 && V.co > .001) { turned = true; cor.style.perspective = P0 + 'px'; cor.style.perspectiveOrigin = cor._tn.style.transformOrigin = `${ox0}px ${oy0}px`; cor._tn.style.transform = `translateZ(${P0}px) rotateY(${dl}rad) translateZ(${-P0}px)`; }
    else if (turned) { turned = false; cor.style.perspective = ''; cor._tn.style.transform = ''; }
    // 壁（奥行きのある空間）。カメラ = 廊下の写真を撮った位置と向き（gr, gp, gz = 0）から、壁の前（= 1）まで
    show(wall, V.wo);
    if (V.wo > .001) { const P1 = PG * U, P = P0 + (P1 - P0) * V.gz, ox = ox0 + (vw / 2 - mx * 6 - ox0) * V.gz, oy = oy0 + (JY - U - my * 3 - oy0) * V.gz;
      const x0 = (TOT - V.sr) * U, z0 = RW * U, x = x0 + ((TOT - s) * U + P1 * Math.sin(psi) - x0) * V.gp, z = z0 + (P1 * Math.cos(psi) - z0) * V.gp;
      wall.style.perspective = P + 'px'; wall.style.perspectiveOrigin = `${ox}px ${oy}px`;
      rm.style.transform = `translate3d(${ox}px,${oy}px,${P}px) rotateY(${-ph}rad) translate3d(${-x}px,${U - JY}px,${-z}px)`;
      const sc = TOT - x / U, lo = sc - M * (narrow ? 1.4 : 1.9), hi = narrow ? sc + M * 2.2 + M * 1.6 * (1 - V.gp) : sc + DEND + M * 2 + (M * 2.5 - DEND - M * 2) * V.gp;   // スマホは、見える所のすぐまわりだけ   // カメラから見える範囲の区切りだけを出す（見えない所の絵を、持たないように）
      for (const e of segs) { const on = e._s0 + M > lo && e._s0 < hi; if (on !== e._on) { e._on = on; e.style.display = on ? '' : 'none'; } }
      wall.style.setProperty('--bo', V.bo); wall.style.setProperty('--fo', V.fo); wall.style.setProperty('--far', V.far); }
    show(hall, V.ho); blur(hall, V.hb, V.ho); if (V.ho > .001) hall._b.style.transform = `translate3d(${V.hx * hall._W - mx * 7}px,${V.hy * hall._H - my * 4}px,0) scale(${V.hz})`;
    bk.style.visibility = V.lo < .001 && (V.co > .001 || V.wo > .001) ? 'visible' : 'hidden';   // ロビーのあいだ（最初の1枚を出しているあいだ）は敷かない
    fi.style.opacity = V.fi; fi.style.transform = `scale(${V.fs})`; fb.style.opacity = V.fb; dk.style.opacity = V.dk;
  }
  const kick = () => { if (!raf && !paused) raf = requestAnimationFrame(frame); };
  function frame() { raf = 0; const t = now(), dt = Math.min(64, Math.max(1, t - last)); last = t; let live = false;
    for (let i = tws.length - 1; i >= 0; i--) { const w = tws[i], k = clamp((t - w.t0) / w.dur); w.fn(k); if (k >= 1) { tws.splice(i, 1); w.res(); } else live = true; }
    if (Math.abs(sT - s) > .0015 || Math.abs(sv) > .004) {   // 壁に沿って歩く（ゆっくり動きだして、ゆっくり止まる）
      if (reduce) { s = sT; sv = 0; } else { const vT = clamp((sT - s) / .17, -6.2, 6.2); sv += (vT - sv) * (1 - Math.exp(-dt / 95)); s += sv * dt / 1000; }
      live = true; loadNear(); }
    else if (s !== sT || waiters.length) { s = sT; sv = 0; settle(); }
    mx += (mxT - mx) * (1 - Math.exp(-dt / 180)); my += (myT - my) * (1 - Math.exp(-dt / 180)); if (Math.abs(mxT - mx) + Math.abs(myT - my) > .003) live = true;
    draw(); if (live || tws.length) kick(); }
  const tw = (dur, fn) => new Promise(res => { tws.push({ t0: now(), dur: Math.max(1, dur), fn, res }); kick(); });

  /* ---------- 止まる場所と、移動 ---------- */
  const ST = [{ k: 'lobby' }, { k: 'cor' }, ...works.map((w, i) => ({ k: 'work', i })), { k: 'exit' }, ...pHall.map((p, j) => ({ k: 'hall', j }))], EX = 2 + n;   // EX = 奥の扉の前
  let cur = 0, busy = false, drag = false, dOn = null;   // dOn = ロビーで開いている窓（'about' / 'owner'）
  const glow = () => { flash.style.setProperty('--fx', cor._door[0] + 'px'); flash.style.setProperty('--fy', cor._door[1] + 'px'); };
  function place(st) {   // その場所に「着いた状態」にする
    V.lo = V.co = V.wo = V.ho = V.hb = V.lb = V.cb = V.cx = V.lx = V.fi = V.fb = V.gr = V.gp = V.gz = V.bo = V.fo = V.far = V.bg = 0;
    if (st.k === 'lobby') { V.lo = 1; V.lz = 1.015; }
    else if (st.k === 'cor') { V.co = 1; V.cz = ZC; V.sr = -T0; V.wo = V.fo = 1; loadNear(-T0 + 9); }           // 廊下: 右の壁に、手前の作品が掛かって見える
    else if (st.k === 'hall') { V.ho = 1; [V.hz, V.hx, V.hy] = HP[st.j]; }                                        // 展望ホール
    else if (st.k === 'exit') { V.co = 1; V.cz = ZE; V.sr = sOut; V.fi = .2; V.fs = .5; glow(); }                // 奥の扉の前
    else { V.wo = V.bo = V.fo = V.far = V.bg = V.gr = V.gp = V.gz = 1; s = sT = S[st.i]; sv = 0; loadNear(); } }  // 作品の前
  const need = st => st.k === 'hall' ? needHall() : st.k === 'lobby' ? rdy.lobby : st.k === 'work' ? rdy.wall : rdy.cor;
  const pan = on => { const a = V.lx, b = on ? -panMax : 0; return tw(reduce ? 1 : 760, k => { V.lx = a + (b - a) * eIO(k); }); };   // ロビーを横に見まわす（球体が画面の外にあるスマホ）
  // 出入口をくぐる（dir 1: ロビー → 廊下 / -1: 廊下 → ロビー）
  async function door(dir) {
    const A = dir > 0 ? lobby : cor, B = dir > 0 ? cor : lobby; await need(ST[dir > 0 ? 1 : 0]);
    if (dir > 0 && V.lx) await pan(false);
    flash.style.setProperty('--fx', A._door[0] + 'px'); flash.style.setProperty('--fy', A._door[1] + 'px');
    const z0 = dir > 0 ? V.lz : V.cz;
    await tw(dir > 0 ? 1050 : 760, k => { const e = eIn(k), e2 = k * k, b = .95 * sm(clamp(k * 1.3));   // 1) 出入口へ近づく。まわりが流れ、光が強くなる
      if (dir > 0) { V.lz = z0 + .085 * e2; V.lb = b; } else { V.cz = z0 - .05 * e2; V.cb = b; V.fo = 1 - sm(clamp(k * 2.2)); }
      V.fi = .9 * sm(clamp(k / .8)); V.fs = .12 + 2.7 * e * e; V.fb = .82 * eIn(clamp((k - .55) / .45)); });
    if (dir > 0) { V.lo = 0; V.lb = 0; V.co = 1; V.cz = 1; V.cb = .85; V.sr = -T0; V.wo = 1; V.fo = V.bo = V.far = V.bg = V.gr = V.gp = V.gz = 0; loadNear(-T0 + 9); }   // 2) くぐる瞬間（いちばん明るい）に、写真を入れ替える
    else { V.co = 0; V.cb = 0; V.wo = 0; V.lo = 1; V.lz = 1.07; V.lb = .85; }
    hudSet(dir > 0 ? 1 : 0); await tw(90, () => {});
    await tw(1250, k => { const e = eOut(k), b = .85 * (1 - sm(clamp(k * 1.7)));   // 3) 次の部屋。目が慣れるように明るさが戻り、少し前へ出て止まる
      if (dir > 0) { V.cz = 1 + (ZC - 1) * e; V.cb = b; V.fo = sm(clamp((k - .3) / .5)); } else { V.lz = 1.07 - .055 * e; V.lb = b; }
      V.fb = .82 * (1 - clamp(k * 1.35)) ** 2; V.fi = .9 * (1 - sm(clamp(k * 2.2))); V.fs = 2.82 + k; });
    V.fi = V.fb = 0;
  }
  // 奥の扉をくぐって、展望ホールへ（dir 1）／ ホールから、廊下の扉の前へ戻る（-1）。ロビー → 廊下と同じく「光が強くなり、一瞬白み、目が慣れる」
  async function gate(dir) {
    await needHall(); glow();
    if (dir > 0) {
      await tw(1000, k => { const e = eIn(k); V.cz = ZE + .1 * k * k; V.cb = .95 * sm(clamp(k * 1.3)); V.fi = .2 + .7 * sm(clamp(k / .8)); V.fs = .5 + 2.4 * e * e; V.fb = .86 * eIn(clamp((k - .5) / .5)); });
      V.co = V.cb = V.fi = 0; V.ho = 1; V.hz = 1; V.hx = V.hy = 0; V.hb = .85; hudSet(2); await tw(90, () => {});
      await tw(1350, k => { V.hz = 1 + (HP[0][0] - 1) * eOut(k); V.hb = .85 * (1 - sm(clamp(k * 1.7))); V.fb = .86 * (1 - clamp(k * 1.25)) ** 2; });
    } else {
      const z0 = V.hz, x0 = V.hx, y0 = V.hy;
      await tw(800, k => { const e = eIn(k); V.hz = z0 - .035 * k * k; V.hx = x0 * (1 - sm(k)); V.hy = y0 * (1 - sm(k)); V.hb = .95 * sm(clamp(k * 1.3)); V.fb = .86 * eIn(clamp((k - .3) / .7)); });
      V.ho = V.hb = 0; V.co = 1; V.sr = sOut; V.cz = ZE + .08; V.cb = .85; V.fs = .5; hudSet(1); await tw(90, () => {});
      await tw(1200, k => { V.cz = ZE + .08 * (1 - eOut(k)); V.cb = .85 * (1 - sm(clamp(k * 1.7))); V.fb = .86 * (1 - clamp(k * 1.3)) ** 2; V.fi = .2 * sm(k); });
    }
    V.fb = 0;
  }
  // ホールの中を、次の場所へ（小さく寄る・少し横へ）
  const hallTo = j => { const a = [V.hz, V.hx, V.hy], b = HP[j]; return tw(1100, k => { const e = eIO(k); V.hz = a[0] + (b[0] - a[0]) * e; V.hx = a[1] + (b[1] - a[1]) * e; V.hy = a[2] + (b[2] - a[2]) * e; }); };
  // 廊下から、右の壁のほうへ体を向けて、作品の前へ寄っていく（dir 1）／ 廊下に向き直る（-1）
  // はじめは、廊下の写真の右の壁に、同じ形の壁をぴったり重ねて出す。そこから、カメラが向きを変えながら近づく
  async function face(i, dir) {
    if (dir > 0) { await rdy.wall; s = sT = S[i]; sv = 0; loadNear(); loadNear(-T0 + 9); }
    V.sr = -T0; V.cz = ZC; V.wo = V.fo = 1;
    await tw(1800, k0 => { const k = dir > 0 ? k0 : 1 - k0;
      V.gr = V.gz = sq(k); V.gp = sq(clamp((k - .05) / .95));
      V.bo = sm(clamp(k / .18)); V.far = sm(clamp((k - .08) / .28)); V.bg = sm(clamp((k - .26) / .36));
      V.co = 1 - sm(clamp((k - .24) / .36)); V.cb = .75 * sm(clamp((k - .1) / .4)); });
    place(ST[dir > 0 ? 2 + i : 1]);
  }
  // 最後の作品の前から、奥の明るい扉のほうへ向き直り、扉へ歩いていく（dir 1）／ 壁へ戻る（-1）
  async function leave(dir, i) {
    V.sr = sOut; glow();
    if (dir < 0) { s = sT = S[i]; sv = 0; loadNear(); await tw(560, k => { V.cz = ZE + (ZX - ZE) * eIO(k); V.fi = .2 * (1 - k); }); V.fi = 0; V.fo = V.far = 1; }
    V.cz = ZX; V.wo = 1;
    await tw(1800, k0 => { const k = dir > 0 ? k0 : 1 - k0;   // k: 0 = 作品の前、1 = 奥の扉のほうを向いた
      V.gr = V.gz = 1 - sq(k); V.gp = 1 - sq(clamp(k / .95));
      V.co = sm(clamp((k - .4) / .36)); V.cb = .75 * (1 - sm(clamp((k - .5) / .4))); V.bg = 1 - sm(clamp((k - .38) / .36)); V.bo = 1 - sm(clamp((k - .8) / .2)); });
    if (dir < 0) return place(ST[2 + i]);
    V.wo = 0; V.cb = 0; V.gr = V.gp = V.gz = 0;
    await tw(1400, k => { V.cz = ZX + (ZE - ZX) * eOut(k); V.fi = .2 * sm(k); V.fs = .3 + .2 * eOut(k); });   // 明るい扉へ歩いて、手前で止まる
    place(ST[EX]);
  }
  const walk = i => new Promise(r => { sT = S[i]; waiters.push(r); kick(); });
  const hudOf = st => st.k === 'lobby' ? 0 : st.k === 'hall' ? 2 : 1;
  async function cut(b) { await need(b); await tw(reduce ? 140 : 260, k => { V.dk = k; }); place(b); hudSet(hudOf(b)); await tw(reduce ? 220 : 420, k => { V.dk = 1 - k; }); V.dk = 0; }   // 離れた場所へ: 短く暗くして切り替える
  const move = (a, b) => a.k === 'lobby' ? door(1) : b.k === 'lobby' ? door(-1) : a.k === 'hall' && b.k === 'hall' ? hallTo(b.j) : b.k === 'hall' ? gate(1) : a.k === 'hall' ? gate(-1) : a.k === 'cor' ? face(b.i, 1) : b.k === 'cor' ? face(a.i, -1) : b.k === 'exit' ? leave(1) : a.k === 'exit' ? leave(-1, b.i) : walk(b.i);
  async function goTo(i, force) {
    if (busy || i === cur || i < 0 || i >= ST.length) return; const a = ST[cur], b = ST[i]; busy = true; ui(false);
    const near = Math.abs(i - cur) === 1 || (a.k === 'work' && b.k === 'work') || (a.k === 'cor' && b.k === 'work') || (a.k === 'work' && b.k === 'cor' && a.i < 2) || (a.k === 'hall' && b.k === 'hall');   // ホールの中は、離れた場所へも歩いて行く
    try { if (reduce || force || !near) await cut(b); else await move(a, b); }
    finally { cur = i; busy = false; quiet = now() - lastW < 160; draw(); ui(true); }
  }
  function settle() { waiters.splice(0).forEach(r => r()); if (!busy && !drag && ST[cur].k === 'work') ui(true); }

  /* ---------- 文字・現在地・案内（止まってから出す） ---------- */
  const hudSet = j => hud.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === j); if (i === j) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  function ui(on) { const st = ST[cur], k = st.k;
    pLobby.classList.toggle('on', on && k === 'lobby'); pCor.classList.toggle('on', on && k === 'cor'); pExit.classList.toggle('on', on && k === 'exit'); pHall.forEach((p, j) => p.classList.toggle('on', on && k === 'hall' && st.j === j));
    if (nameBtn) nameBtn.tabIndex = on && k === 'lobby' ? 0 : -1;
    vnav.classList.toggle('on', k === 'hall' && on); vnav.querySelectorAll('button').forEach((b, j) => { const c = k === 'hall' && st.j === j; b.classList.toggle('on', c); if (c) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); b.tabIndex = on && k === 'hall' ? 0 : -1; });
    if (on && (k === 'cor' || k === 'work') && !narrow) wall.classList.add('warm');   // スマホではしない（全部の壁を先に描くと、メモリが足りなくなってページが読み直される）
      // 廊下に着いて止まってから、壁・床・天井の絵を、目に見えない濃さで先に描いておく（壁のほうへ向きはじめた瞬間に引っかからないように）
    if (narrow) { try { if (k === 'cor' || k === 'work') sessionStorage.setItem('yw-gal', '1'); else sessionStorage.removeItem('yw-gal'); } catch (e) {} }   // スマホがギャラリーで落ちて読み直したら、次は 2D で開く（index.html の最初の script）
    root.classList.toggle('t-lite', k === 'hall'); if (k === 'exit' || (k === 'work' && st.i >= n - 2)) needHall();   // ホールは床が白いので、右下のボタンを濃くする
    if (on && k === 'work') { const w = works[st.i], c = pCap.children; c[0].textContent = `${String(st.i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')} — ${w.kind}`; c[1].firstElementChild.textContent = w.jp; c[1].lastElementChild.textContent = w.mood || ''; pCap.style.setProperty('--c', w.glow || '200,215,235'); c[2].firstElementChild.textContent = w.real ? '実際のお店の公式サイト' : '架空のお店・コンセプト作品'; }
    pCap.classList.toggle('on', on && k === 'work');
    go.classList.toggle('on', on); back.classList.toggle('on', on && k !== 'lobby');
    const pk = on && k === 'lobby' && panMax > 0; peek.classList.toggle('on', pk); peek.dataset.d = V.lx ? 'l' : 'r'; peekTx.textContent = V.lx ? '戻る' : '球体を見る';
    orb.tabIndex = on && k === 'lobby' && (!panMax || V.lx) ? 0 : -1; orb.classList.toggle('show', !fine && on && k === 'lobby' && (!panMax || !!V.lx));   // 指で使う画面では、球体が見えているあいだ「ABOUT」を出しておく
    if (on) { const lastW_ = k === 'work' && st.i === n - 1; goTx.textContent = k === 'lobby' || k === 'exit' ? '次の部屋へ' : k === 'cor' ? '作品を見る' : k === 'hall' ? (st.j < NH - 1 ? `次へ — ${VS[st.j + 1][2]}` : '最初のロビーへ') : lastW_ ? '奥の扉へ' : '次の作品へ'; hudSet(hudOf(st)); }
  }

  /* ---------- ロビーの窓: 球体（近づくと光り、押すと ABOUT）と、名前（押すと 松本 悠生のこと） ---------- */
  function panel(name) { name = name || null; if (name === dOn) return; const was = dOn; dOn = name;
    for (const [k, d] of Object.entries(dlg)) d.classList.toggle('on', k === name);
    if (name === 'about' && was !== 'owner') { orb.classList.remove('lit'); void orb.offsetWidth; orb.classList.add('lit'); }
    if (name) setTimeout(() => { const d = dlg[dOn], a = d && d.querySelector('.b .t-cb'); if (a) a.focus({ preventScroll: true }); }, 420);
    else if (document.activeElement && Object.values(dlg).some(d => d.contains(document.activeElement))) (was === 'owner' && nameBtn ? nameBtn : orb).focus({ preventScroll: true }); }
  const contactOpen = on => panel(on ? 'about' : null);   // 前の名前（ほかから呼ばれても動くように残す）
  orb.addEventListener('click', () => { if (idle() && ST[cur].k === 'lobby') panel('about'); });
  if (nameBtn) nameBtn.addEventListener('click', () => { if (idle() && ST[cur].k === 'lobby') panel('owner'); });
  for (const d of Object.values(dlg)) d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('.t-x,[data-x]')) return panel(null);
    const b = e.target.closest('[data-d],[data-v]'); if (!b) return;
    if (b.dataset.d) return panel(b.dataset.d);
    panel(null); view(b.dataset.v); });
  // 展望ホールの中の場所へ（メニューや ABOUT の窓からも使う）
  const VJ = Object.fromEntries(VS.map(([id], j) => [id, j]));
  function view(id) { const j = VJ[id] !== undefined ? VJ[id] : 0; return goTo(EX + 1 + j); }
  vnav.addEventListener('click', e => { const b = e.target.closest('button[data-j]'); if (b && idle()) view(VS[+b.dataset.j][0]); });
  peek.addEventListener('click', async () => { if (!idle() || ST[cur].k !== 'lobby' || !panMax) return; busy = true; ui(false); await pan(!V.lx); busy = false; ui(true); });

  /* ---------- 操作: スクロール・スワイプ・キー・ボタン ---------- */
  const idle = () => !busy && !paused && !dOn && root.classList.contains('tour') && !root.classList.contains('in-room') && !root.classList.contains('menu-on');
  let lastW = -1e9, quiet = false, wAcc = 0, wT = 0, gAcc = 0, gB = 0, gOn = false, gBase = 0, gT = 0;
  function snap() {   // ギャラリー: 手を止めたら、いちばん近い作品の前で止まる。少しでも動かしていたら、その方向の次の作品へ
    gOn = false; if (busy || ST[cur].k !== 'work') { gAcc = 0; return; }
    let j = 0, bd = 1e9; S.forEach((p, i) => { const d = Math.abs(p - sT); if (d < bd) { bd = d; j = i; } });
    if (Math.abs(gAcc) > 50 && j === gBase) j += Math.sign(gAcc); gAcc = 0; quiet = true;
    if (j < 0) { sT = S[0]; kick(); return goTo(1); } if (j >= n) { sT = S[n - 1]; kick(); return goTo(EX); }
    cur = 2 + j; sT = S[j]; waiters.push(() => {}); kick();
  }
  // 上へ長くスクロール（スマホは、下へ長くスワイプ）したら、作品を1つずつたどらずに、ロビーまで戻る
  const home = () => { clearTimeout(gT); gOn = drag = false; gAcc = gB = 0; sT = s; quiet = true; goTo(0); };
  function free(du, vert) { if (!gOn) { gOn = true; gAcc = gB = 0; gBase = ST[cur].i; ui(false); } gAcc += du * U; gB = vert && du < 0 ? gB + du * U : 0; if (gB < -Math.max(1000, vh * 1.15)) return home(); sT = clamp(sT + du, S[0] - .4, S[n - 1] + .4); kick(); clearTimeout(gT); gT = setTimeout(snap, 170); }
  el.addEventListener('wheel', e => { e.preventDefault(); const t = now(), gap = t - lastW > 160; lastW = t; if (!idle()) return;
    if (quiet) { if (gap) quiet = false; else return; }
    const dy = e.deltaMode ? e.deltaY * 40 : e.deltaY, dx = e.deltaMode ? e.deltaX * 40 : e.deltaX;
    if (ST[cur].k === 'work') { const v = Math.abs(dy) >= Math.abs(dx); return free((v ? dy : -dx) / U, v); }
    wAcc += dy; clearTimeout(wT); wT = setTimeout(() => { wAcc = 0; }, 220);
    if (Math.abs(wAcc) > 34) { const d = Math.sign(wAcc); wAcc = 0; quiet = true; goTo(cur + d); } }, { passive: false });
  let tp = null, swallow = false;
  el.addEventListener('pointerdown', e => { if (!idle() || (e.pointerType === 'mouse' && e.button !== 0)) return; tp = { x: e.clientX, y: e.clientY, s0: sT, ax: 0, m: e.pointerType === 'mouse', pa: 0, pt: now(), v: 0 }; });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { if (fine && !reduce) { mxT = clamp((e.clientX / vw - .5) * 2, -1, 1); myT = clamp((e.clientY / vh - .5) * 2, -1, 1); kick(); }
      if (cur === 0) { const o = lobby._orb, d = Math.hypot(e.clientX - o[0] - V.lx, e.clientY - o[1]) / o[2]; orb.style.setProperty('--near', clamp(1 - (d - 1) / 1.5).toFixed(2)); } }   // 球体に近づくと、少し光る
    if (!tp) return; const dx = e.clientX - tp.x, dy = e.clientY - tp.y;
    if (!tp.ax) { if (Math.hypot(dx, dy) < 9) return; tp.ax = Math.abs(dx) > Math.abs(dy) ? 1 : 2; if (ST[cur].k === 'work' && idle()) { drag = true; gBase = ST[cur].i; clearTimeout(gT); gOn = false; ui(false); } }
    if (drag) { const adv = tp.ax === 1 ? dx : -dy, t = now(); tp.v = (adv - tp.pa) / Math.max(1, t - tp.pt); tp.pa = adv; tp.pt = t; gAcc = adv; sT = clamp(tp.s0 + adv / U, S[0] - .5, S[n - 1] + .5); kick(); } }, { passive: true });
  const up = e => { if (!tp) return; const p = tp, dx = e.clientX - p.x, dy = e.clientY - p.y; tp = null;
    if (p.ax) { swallow = true; setTimeout(() => { swallow = false; }, 80); }
    if (drag) { drag = false; if (p.ax === 2 && p.pa < -vh * .5) return home(); gAcc += clamp(p.v, -3, 3) * 160; snap(); return; }
    if (!idle()) return;
    if (!p.m && p.ax === 1 && Math.abs(dx) > 44 && ST[cur].k === 'lobby' && panMax && (dx < 0) !== !!V.lx) return peek.click();   // ロビー: 横にスワイプで、球体のほうを見る
    if (!p.m && p.ax === 2 && Math.abs(dy) > 44) goTo(cur + (dy < 0 ? 1 : -1)); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  el.addEventListener('click', e => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('keydown', e => { if (dOn && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return panel(null); }
    if (!idle() || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, g = ST[cur].k === 'work';
    if ((k === ' ' || k === 'Enter') && e.target.closest && e.target.closest('button,a')) return;
    if (k === 'Home') { e.preventDefault(); return goTo(0); }
    const d = k === 'ArrowDown' || k === 'PageDown' || k === ' ' ? 1 : k === 'ArrowUp' || k === 'PageUp' ? -1 : k === 'ArrowLeft' ? (g ? 1 : -1) : k === 'ArrowRight' ? (g ? -1 : 1) : 0;
    if (d) { e.preventDefault(); goTo(cur + d); } });
  go.addEventListener('click', () => { if (idle()) goTo(cur + 1 < ST.length ? cur + 1 : 0); });
  pHall.forEach(p => p.addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b && idle() && onRoom) onRoom(b.dataset.room); }));   // 料金の板の「くわしい条件・よくあるご質問」→ いまの料金と流れのページを開く
  back.addEventListener('click', () => { if (idle()) goTo(0); });
  hud.addEventListener('click', e => { const b = e.target.closest('button[data-go]'); if (!b || !idle()) return; const j = +b.dataset.go; goTo(j === 0 ? 0 : j === 2 ? EX + 1 : 1, j === 1 && cur > 2); });
  const open = i => { const r = frames[i].getBoundingClientRect(); onOpen(works[i].id, r.left + r.width / 2, r.top + r.height / 2); };
  rm.addEventListener('click', e => { const f = e.target.closest('.t-fr'); if (!f || !idle()) return; const i = +f.dataset.i; if (ST[cur].k === 'work' && ST[cur].i === i && Math.abs(s - S[i]) < .06) open(i); else goTo(2 + i); });
  pCap.querySelector('.t-open').addEventListener('click', () => { if (idle() && ST[cur].k === 'work') open(ST[cur].i); });

  /* ---------- はじめる ---------- */
  layout(); draw(); ui(true);
  rdy.lobby.then(() => { if (cur === 0 && !busy) { V.lo = 1; draw(); if (!reduce) tw(2600, k => { if (cur === 0 && !busy) V.lz = 1 + .015 * eOut(k); }); else V.lz = 1.015; } });
  let rT = 0; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { layout(); if (!busy) { place(ST[cur]); ui(true); } draw(); }, 120); });
  const api = {
    pause(b) { paused = !!b; el.classList.toggle('paused', paused); if (paused) return panel(null); if (el.clientWidth && (el.clientWidth !== vw || el.clientHeight !== vh)) { layout(); if (!busy) place(ST[cur]); } draw(); kick(); },
    go(name) { panel(null); goTo(name === 'lobby' ? 0 : 1, cur > 2); }, next: () => goTo(cur + 1), prev: () => goTo(cur - 1),
    // ABOUT の窓（メニューからも開ける。ロビー以外にいるときは、ロビーへ戻ってから開く）
    async about(which = 'about') { if (busy) return; panel(null); if (cur !== 0) await goTo(0, cur > 1); if (cur === 0 && !paused) panel(which); },
    view: id => { panel(null); return view(id); },
    contact: () => { panel(null); return view('contact'); }, look: () => peek.click(),
    jump() {}, warp() {}, setP() {},
    state: () => ({ cur, k: ST[cur].k, i: ST[cur].i, j: ST[cur].j, busy, s: +s.toFixed(3), stops: ST.length, pan: Math.round(V.lx), panMax: Math.round(panMax), panel: dOn }),
  };
  window.__tour = api;
  return api;
}

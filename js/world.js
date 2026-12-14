// YUKI WEB — 3D の建物（①ロビー → ②暗い廊下: Works → ③円形のホール: About / Service / Contact）。写真は3枚。
// ・どの場所も「写真そのもの」。写真に奥行きを付けて立体にしてあり、スクロールすると本当にその中を進む（その場で描いた CG の壁や景色は使わない）
// ・場所から場所へは、写真に写っている本物の出入口へ、歩いて近づいてから入る。ロビーでは、階段の右奥のガラスの入口へ。廊下では、突き当たりの光る扉へ。出入口が画面いっぱいになるころには、その向こうに次の場所が見えている
// ・カメラの向きは、いつも同じ。通路の写真が少し斜めから撮られているので、進む道が自然に斜めになる
// ・中身（作品・文章）は index.html の WORKS / STEPS / INTRO などから作る
import * as THREE from 'three';

const PI = Math.PI;
const GOLD = '#B8975F', GOLDL = '#DCC195', INK = '#2A231E', SUB = '#7A6B5D', IVORY = '#F8F3EB';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const EYE = 2.3;                            // 通路と部屋の中での、目の高さ
const KA = 2.58;                            // ロビーの大きさ（廊下の入口が、階段の右奥のガラスの入口にぴったり重なる大きさにしてある）
// ホールの写真を「撮ったカメラ」: x,z,eye = 場所と目の高さ / tanH = 写真の横の広さ / A = 写真の横÷縦 / vh = 写真の中の地平線（上から何割か） / back = 奥の壁までの距離 / uc = 通路の入口を置く、横の位置（写真の左から何割か）
const SHOT = { x: 0, z: -23.5, eye: 1.6 * KA, tanH: .8, A: 3344 / 1882, vh: .615, back: 35.54 * KA, uc: .6915 };
// 通路の写真: th = 写真が通路に対して何度ななめか / L, R = 左右の壁 / hc = 天井 / D = 突き当たりの壁までの距離 / door = 突き当たりの扉 [左, 右, 高さ] / m = 通路の入口を、撮った位置のどれだけ先に置くか
// （L, R, hc, D, door, m は「カメラから床までの高さ」を1とした数字。写真から測った）
const COR = { tanH: .6364, A: 1344 / 756, vh: .5437, th: 9.3 * PI / 180, L: -3.85, R: 2.7, hc: 2.15, D: 18.4, m: 2.6, door: [-1.31, .64, 2.18] };
// 丸いホールの写真: A = 横÷縦 / vh = 地平線 / hc = 天井の高さ / C = 丸い壁の中心までの距離 / R = 壁の半径
const RM = { tanH: .8, A: 1.6, vh: .545, hc: 1.27, C: 2.82, R: 2.47 };
const DOLLY = .42;                          // 丸いホールの中を、奥の窓までの距離の何割まで進むか（大きくすると迫力が出るが、写真が粗く見えてくる）
const TH = 60;                              // 円形のホールの中を進む距離

/* ===== 場所の並び（すべて上の数字から決まる。index.html の SEG・ZONES の z は、ここの Z1・Z2・ZEND と合わせてある） ===== */
const CT = Math.cos(COR.th), SN = Math.sin(COR.th), TT = Math.tan(COR.th), HC = EYE;
const GMZ = SHOT.z - SHOT.back + 1.85, SC = (COR.L + COR.R) / 2 * HC, HW = (COR.R - COR.L) / 2 * HC, MH = (COR.hc + 1) * HC;   // 通路の入口（ホールの奥の壁の、少し手前）
const RCX = SHOT.x + (SHOT.uc - .5) * 2 * SHOT.tanH * (SHOT.z - (GMZ + SC * SN)), GMX = RCX - SC * CT;
const PA = { x: GMX - COR.m * HC * SN, z: GMZ + COR.m * HC * CT };                                                    // 通路A の写真を撮った位置
const TD = COR.D * HC - .06, SD = (COR.door[0] + COR.door[1]) / 2 * HC, DW = (COR.door[1] - COR.door[0]) / 2 * HC, DH = COR.door[2] * HC;
const DA = { x: PA.x + TD * SN + SD * CT, z: PA.z - TD * CT + SD * SN };                                              // 廊下の突き当たりの扉 ＝ ホールの写真を撮った位置
const ZG = GMZ, Z1 = PA.z, Z2 = DA.z, ZEND = Z2 - TH;   // 廊下の入口の面 / 廊下の写真を撮った位置 / 廊下の突き当たりの扉 ＝ ホールの写真を撮った位置 / いちばん奥で止まる場所
/* カメラの道（上から見た、横の位置）。ロビーでは、銀の球の左を通って、右奥のガラスの入口へ斜めに進む。廊下も、右ななめ前へ（写真が、少し斜めから撮られているため） */
const SLH = .12;
const cpt = (t, o) => [PA.z - t * CT + o * SN, PA.x + t * SN + o * CT, TT];   // 廊下の中の点（t = 写真を撮った位置から奥へ / o = 右へ）
const WT = [6.6, 20, TD - 14];   // 廊下の中で、右の壁へ寄りはじめる所 / 寄りきる所 / 突き当たりの扉へ戻りはじめる所
let NODES, ZP1;                  // NODES = [奥行き z, 横 x, 横への傾き] / ZP1 = ここから先は、突き当たりの扉へ向かう区間
const setPath = wo => { NODES = [[SHOT.z, SHOT.x, .3], [SHOT.z - 55, SHOT.x + 16.5, .3], cpt(0, 0), cpt(WT[0], 0), cpt(WT[1], wo), cpt(WT[2], wo), [DA.z, DA.x, SLH]]; ZP1 = NODES[5][0]; };   // wo = 右の壁（作品が掛けてある）へ、どれだけ寄って歩くか
setPath(0);
const pathX = z => { if (z >= NODES[0][0]) return NODES[0][1]; if (z <= Z2) { const q = clamp((Z2 - z) / TH); return DA.x + SLH * TH * q * (1 - q) ** 2; }
  let i = 0; while (z < NODES[i + 1][0]) i++; const [z0, x0, m0] = NODES[i], [z1, x1, m1] = NODES[i + 1], L = z0 - z1, t = (z0 - z) / L, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * L * m0 + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * L * m1; };

export async function initWorld({ canvas, data, path, onPick, fontCss }) {
  const stage = canvas.parentElement, mark = n => { try { performance.mark('yw-' + n); } catch (e) {} };   // 速さを測るための目印
  mark('start');
  const mobile = innerWidth < 860, narrow = stage.clientWidth / stage.clientHeight < 1;
  setPath(narrow ? 4 : 3.2);   // 縦長の画面は見える幅がせまいので、壁のすぐそばを歩く
  const fixedQ = /[?&]q=hi/.test(location.search);   // 確認用: 画質を自動で下げない
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;        // 写真の色を、変えずにそのまま出す
  let PR = Math.min(devicePixelRatio || 1, 2);
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xd5d9dc);
  const camera = new THREE.PerspectiveCamera(52, 1, .3, 1000);   // 見える範囲は、下の size() / proj() で自分で決める（写真とぴったり同じに見えるように）
  const DS = THREE.DoubleSide, cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ===== 見える範囲 =====
     PJ[場所] = その場所の写真を、画面いっぱいに置いたときとぴったり同じ見え方。場所から場所へ移るあいだに、なめらかに切り替える。
     縦長の画面（スマホ）では写真の一部しか入らないので、通路は「突き当たりの扉」のあたりを中心に見せる */
  let W = 1, H = 1, PJ = [], pkey = '';
  const fit = (a, A, reg, kh, vh) => { const Ar = (reg[1] - reg[0]) * A, c = (reg[0] + reg[1]) / 2, kv = kh / A; let ua = reg[0], ub = reg[1], va = 0, vb = 1;   // 写真を、画面をおおう大きさで置いたときに見える範囲
    if (a <= Ar) { const w = (reg[1] - reg[0]) * a / Ar; ua = c - w / 2; ub = c + w / 2; } else { va = .5 - Ar / a / 2; vb = .5 + Ar / a / 2; }
    return [(ua - .5) * kh, (ub - .5) * kh, (vh - va) * kv, (vh - vb) * kv]; };
  const size = () => { W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight; renderer.setPixelRatio(PR); renderer.setSize(W, H, false); const a = W / H;
    PJ = [fit(a, SHOT.A, matchMedia('(max-width:600px)').matches ? [.36, .84] : [0, 1], 2 * SHOT.tanH, SHOT.vh),   // スマホでは、入口の写真は右寄りを切り出して出している
      fit(a, COR.A, narrow ? [.39, 1] : [0, 1], 2 * COR.tanH, COR.vh), fit(a, RM.A, [0, 1], 2 * RM.tanH, RM.vh)]; pkey = ''; };
  const setProj = (i, j, k) => { const key = i + '/' + j + '/' + k.toFixed(4); if (key === pkey) return; pkey = key; const n = .3, a = PJ[i], b = PJ[j], m = q => (a[q] + (b[q] - a[q]) * k) * n;
    camera.projectionMatrix.makePerspective(m(0), m(1), m(2), m(3), n, 1000); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); };
  size(); addEventListener('resize', size);
  const render = () => renderer.render(scene, camera);
  const fz = k => Math.max((PJ[2][1] - PJ[2][0]) / (PJ[k][1] - PJ[k][0]), (PJ[2][2] - PJ[2][3]) / (PJ[k][2] - PJ[k][3]));                    // その場所の写真が、丸いホールの写真よりどれだけ望遠か（望遠の場所では、板が大きく見えるので、そのぶん遠くで見せる）
  const DV = narrow ? 6.6 : 4.6;                                                    // 板や作品が、いちばん見やすくなる近さ
  const atX = (z, k) => { const dv = DV * fz(k); return pathX(z + dv) + dv * (PJ[k][0] + PJ[k][1]) / 2; };              // 板を置く横の位置: 見やすい近さまで来たときに、画面のまん中に来るように（道が斜めなので、板は斜めに流れてくる）

  /* ===== 組み立ての道具 ===== */
  const S = [], hot = [], faders = [], paintQ = [];
  let tgt = null, zPaints = null, zNeed = null;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const mtx = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));
  const place = (mesh, M) => { M.decompose(mesh.position, mesh.quaternion, mesh.scale); tgt.add(mesh); return mesh; };

  /* ===== 文字（キャンバスに描いて板に貼る）。単位は cm ===== */
  const F = { en: (w, s) => `${w} ${s}px Inter, sans-serif`, ser: s => `400 ${s}px "Instrument Serif", serif`, it: s => `italic 400 ${s}px "Instrument Serif", serif`, min: s => `600 ${s}px "Shippori Mincho B1", serif`, jp: (w, s) => `${w} ${s}px "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic Medium", "Yu Gothic", Meiryo, sans-serif` };   // 本文は端末に入っている書体（読み込みを軽くするため）
  const dry = cv(8, 8).getContext('2d');
  function txt(x, s, px, y, font, color, o = {}) {
    if (x === dry) zNeed.set(font, (zNeed.get(font) || '') + s);
    x.font = font; x.fillStyle = color; x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic';
    if ('letterSpacing' in x) x.letterSpacing = (o.ls || 0) + 'px';
    if (!o.maxW) { x.fillText(s, px, y); return y; }
    let line = '', yy = y;
    // 折り返し: 英数字のかたまりは途中で切らない。行の頭に「、」「。」などを置かない
    for (const ch of s.match(/[A-Za-z0-9@.,:&%+\-]+|[\s\S]/gu) || []) { if (ch === '\n') { x.fillText(line, px, yy); line = ''; yy += o.lh; continue; } if (line && !'、。，．）」』！？'.includes(ch) && x.measureText(line + ch).width > o.maxW) { x.fillText(line, px, yy); line = ch; yy += o.lh; } else line += ch; }
    if (line) x.fillText(line, px, yy); return yy;
  }
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };
  const panel = (x, W, H, r = 8, fill = 'rgba(13,16,21,.84)', stroke = 'rgba(255,255,255,.3)') => { rr(x, 1, 1, W - 2, H - 2, r); x.fillStyle = fill; x.fill(); x.lineWidth = 1.2; x.strokeStyle = stroke; x.stroke(); };
  const glassD = (x, W, H) => panel(x, W, H, 10, 'rgba(14,18,24,.95)', 'rgba(255,255,255,.36)');      // 暗いガラス
  const glassL = (x, W, H) => panel(x, W, H, 10, 'rgba(250,246,239,.97)', 'rgba(184,151,95,.6)');     // 明るいガラス
  const glassM = (x, W, H) => panel(x, W, H, 10, 'rgba(38,31,27,.975)', 'rgba(220,193,149,.65)');     // 料金の板
  const rule = (x, x0, x1, y, c) => { x.strokeStyle = c; x.lineWidth = 1; x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); };
  function label(w, h, draw, M, o = {}) {
    const ppm = Math.min((o.ppm || 200) * (mobile ? 1 : 1.3), (mobile ? 2048 : 3072) / Math.max(w, h)), c = cv(Math.round(w * ppm), Math.round(h * ppm));
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    mesh.renderOrder = 3; if (o.room) { mesh.userData = { room: o.room, sub: o.sub, sp: o.sp }; hot.push(mesh); }
    draw(dry, w * 100, h * 100);   // 使う書体と文字を調べる
    zPaints.push(() => { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(ppm / 100, 0, 0, ppm / 100, 0, 0); draw(x, w * 100, h * 100); tex.needsUpdate = true; });
    return place(mesh, M);
  }
  // 場所の名前の札（「ROOM 01 Works 制作作品」）
  const sign = (no, en, jp, M) => label(4.6, .62, (x, W, H) => { panel(x, W, H, 6);
    txt(x, 'ROOM ' + no, 22, 38, F.en(500, 12), GOLDL, { ls: 5 }); txt(x, en, 140, 42, F.en(300, 28), '#fff'); txt(x, jp, W - 22, 38, F.jp(400, 14), 'rgba(255,255,255,.85)', { align: 'right', ls: 2 }); }, M);
  // 通り道に浮かぶガラスの板。近づくと透明になって、そのまま通り抜けられる
  const PW2 = narrow ? 2.7 : 5.6, PH2 = narrow ? 4.4 : 3.6, PY = narrow ? 2.65 : 2.7, SS = narrow ? .56 : .8;
  const pane = (sp, z, draw, room, sub, hd) => { const x = atX(z, sp), m = label(PW2, PH2, draw, mtx(x, PY, z), { room, sub, sp, ppm: narrow ? 240 : 340 }), f = { z, sp, k: fz(sp), mats: [m.material], solids: [] }; faders.push(f);
    if (hd) f.mats.push(sign(...hd, mtx(x, PY + PH2 / 2 + .42, z, 0, 0, 0, SS, SS, 1)).material); };   // hd = 板の上に出す、場所の名前の札

  /* ===================== 写真を立体にする =====================
     写真の1点1点を、撮ったカメラからの向きのまま、立体の面（床・壁・天井）に貼ってある。撮った位置からは写真とまったく同じに見え、
     進むと、床・壁・天井がそれぞれの距離に合わせてずれて見える（ただの拡大ではない）。
     mode は、次の場所への入口のための切り替え: 1 = 入口の向こう側は描かない（次の場所が見えるように） / 2 = 入口の中に見える分だけ描く（次の場所の側）。
     dim = 全体を少し暗くする / litK・lit・litC = 入口から差しこむ光（強さ・入口の場所と向き・色）/ edge = 入口のふちを残す幅（m）
     dark = 写真に写っていない手前の部分を、暗く落とす強さ（廊下の入口まわりが、影になる） */
  const loader = new THREE.TextureLoader();
  const HQ = { value: 1 };   // 写真をくっきり拡大する処理（遅い端末では、自動で切る）
  const photoMat = (prj, sh) => { const mt = new THREE.ShaderMaterial({ toneMapped: false, side: DS, defines: prj ? { PRJ: 1, SHARP: '.75' } : { SHARP: '.75' },
    uniforms: { map: { value: null }, uvT: { value: new THREE.Vector2(0, 1) }, mixK: { value: 0 }, tint: { value: new THREE.Color(0xe2e1dc) }, dtint: { value: new THREE.Color(0x0b0d10) }, apex: { value: V3(0, 0, 0) }, pk: { value: V3(1.6, 1, .5) },
      alpha: { value: 1 }, flip: { value: 0 }, dark: { value: 0 }, fold: { value: 1 }, dim: { value: 0 }, litK: { value: 0 }, lit: { value: new THREE.Vector4(0, 0, 0, -1) }, litC: { value: new THREE.Color(0xc9cbc8) }, edge: { value: 0 }, vS: { value: new THREE.Vector2(1, 1) }, ts: { value: new THREE.Vector2(1024, 1024) }, hq: HQ, mode: { value: 0 }, gP: { value: V3(0, 0, 0) }, gN: { value: new THREE.Vector2(0, 1) }, gS: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'attribute vec2 uvp; varying vec2 vUv; varying vec3 vW; void main(){ vUv = uvp; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D map; uniform vec2 uvT, gN, gS, vS; uniform float mixK, mode, alpha, flip, dark, fold, dim, litK, edge; uniform vec3 tint, dtint, apex, pk, gP, litC; uniform vec4 lit; uniform vec2 ts; uniform float hq; varying vec2 vUv; varying vec3 vW;
vec3 smp(vec2 u){ return textureLod(map, u, 0.).rgb; }
// 写真を拡大して見ているところは、なめらかに補間して（Catmull-Rom）、輪郭を少し立てる。縮小して見ているところは、ふつうの読み方のまま
vec3 photo(vec2 uv){
  vec3 c = texture2D(map, uv).rgb; if (hq < .5) return c;
  vec2 px = uv * ts; float fw = max(length(dFdx(px)), length(dFdy(px))), k = 1. - smoothstep(.6, 1., fw); if (k <= 0.) return c;
  vec2 tc = floor(px - .5) + .5, f = px - tc;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
  vec2 w12 = w1 + w2, t0 = (tc - 1.) / ts, t3 = (tc + 2.) / ts, t12 = (tc + w2 / w12) / ts;
  vec3 m = smp(t12);
  vec3 r = (smp(vec2(t0.x, t0.y)) * w0.x + smp(vec2(t12.x, t0.y)) * w12.x + smp(vec2(t3.x, t0.y)) * w3.x) * w0.y
         + (smp(vec2(t0.x, t12.y)) * w0.x + m * w12.x + smp(vec2(t3.x, t12.y)) * w3.x) * w12.y
         + (smp(vec2(t0.x, t3.y)) * w0.x + smp(vec2(t12.x, t3.y)) * w12.x + smp(vec2(t3.x, t3.y)) * w3.x) * w3.y;
  vec2 e = 1. / ts; vec3 a = smp(uv + vec2(e.x, 0.)), b = smp(uv - vec2(e.x, 0.)), d = smp(uv + vec2(0., e.y)), g = smp(uv - vec2(0., e.y));
  vec3 mn = min(min(min(a, b), min(d, g)), m), mx = max(max(max(a, b), max(d, g)), m);
  vec3 sh = clamp(r + (r - (a + b + d + g) * .25) * SHARP, mn * .94, mx * 1.06 + .003);   // 立てすぎて白いふちが出ないように、まわりの明るさの範囲におさめる
  return mix(c, sh, k); }
void main(){
  if (mode > .5) { vec3 d = vW - cameraPosition; float t = dot(gP.xz - cameraPosition.xz, gN) / dot(d.xz, gN); vec3 p = cameraPosition + d * t;
    bool th = t > 0. && t < 1. && abs(dot(p.xz - gP.xz, vec2(gN.y, -gN.x))) < gS.x && p.y > gP.y && p.y < gP.y + gS.y;
    if (mode < 1.5 ? th : !th) discard; }
#ifdef PRJ
  vec3 r = vW - apex; float zc = -r.z; vec2 q = zc > .01 ? vec2(.5 + r.x / zc / pk.x, pk.z - r.y / zc / pk.y) : vec2(9.);
  vec2 m = fold > .5 ? 1. - abs(1. - mod(q, 2.)) : clamp(q, 0., 1.); float o = max(max(-q.x, q.x - 1.), max(-q.y, q.y - 1.));   // 写真の外側: fold 1 = 折り返して続きを作る / 0 = 端の色をのばす（o = 写真からどれだけ外か）
  if (flip > .5) m.x = 1. - m.x;
#else
  vec2 m = clamp(vUv, 0., 1.); float o = 0.;
#endif
  vec3 c = photo(clamp(vec2((m.x - uvT.x) * uvT.y, 1. - m.y), 0., 1.));
  float lk = litK > 0. ? litK * (1. - smoothstep(0., 10., dot(vW.xz - lit.xy, lit.zw))) : 0.;   // 入口に近いところほど、手前の明るい場所の光が差しこむ
  vec3 lc = litC * (.74 + .6 * dot(c, vec3(.3, .6, .1)));
  c = mix(c, dtint, dark * smoothstep(0., .14, o)); c = mix(c, lc, lk) * (1. - dim);
  float al = alpha; if (edge > 0.) al = mix(alpha, 1., 1. - smoothstep(0., edge, min(min(min(vUv.x, 1. - vUv.x) * vS.x, (1. - vUv.y) * vS.y), vUv.y * vS.y * 2.2)));   // 入口のふちは、写真に写っている出入口の枠をそのまま残す
  gl_FragColor = vec4(mix(tint, c, mixK), al);
#include <colorspace_fragment>
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .0055;   // なだらかな明暗に「しま模様」が出ないように、目に見えない細かさで散らす
}` }); if (sh) for (const k of ['map', 'uvT', 'mixK', 'tint', 'ts']) mt.uniforms[k] = sh.uniforms[k]; return mt; };   // sh = 同じ写真を使う相手（写真・出かたを共有する）
  const setTex = (s, tex, u0 = 0, u1 = 1) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso; tex.needsUpdate = true; const u = s.mat.uniforms, old = u.map.value, im2 = tex.image; u.map.value = tex; u.ts.value.set(im2.naturalWidth || im2.width, im2.naturalHeight || im2.height); u.uvT.value.set(u0, 1 / (u1 - u0)); if (old) old.dispose(); s.loaded = true; };
  /* 写真の大きさ: PC は 8K（横 7680）。スマホと、大きな写真を扱えない PC は 4K（横 3840）。8K は重いので、先に 4K を出してから差し替える */
  const big = !mobile && renderer.capabilities.maxTextureSize >= 8192 && (navigator.deviceMemory || 8) >= 8;
  const pic = n => EXT !== 'webp' ? ['img/hero/' + (n === 'lobby' ? 'atrium' : n + '-o') + '.jpg'] : big ? [`img/hero/${n}-4k.webp`, `img/hero/${n}-8k.webp`] : [`img/hero/${n}-4k.webp`];
  const getTex = (url, cb) => loader.load(url, t => { const go = () => cb(t), i = t.image; i && i.decode ? i.decode().then(go, go) : go(); });   // 大きな写真は、画面が引っかからないように、裏で開いてから貼る
  const loadTex = s => { if (s.req || !s.urls) return; s.req = true; const next = i => getTex(s.urls[i], t => { setTex(s, t); if (s.urls[i + 1]) next(i + 1); }); next(0); };
  const rdy = s => (s.src || s).loaded; let EXT = 'jpg';
  const phMesh = (s, g) => { const m = new THREE.Mesh(g, s.mat); m.frustumCulled = false; s.ph.add(m); };
  const space = (prj, sh) => ({ mat: photoMat(prj, sh), ph: new THREE.Group(), ct: new THREE.Group(), gate: null, loaded: false });
  // 丸いホール: 床・天井・奥へ回りこむ丸い壁。ax, az = 写真を撮った位置 / h = カメラから床までの高さ
  const roomPh = (s, ax, az, h) => { const y0 = EYE - h, y1 = EYE + RM.hc * h, R = RM.R * h, zc = az - RM.C * h, u = s.mat.uniforms;
    u.apex.value.set(ax, EYE, az); u.pk.value.set(2 * RM.tanH, 2 * RM.tanH / RM.A, RM.vh); s.ax = ax; s.az = az;
    const zn = az - 1.2 * h, zf = zc - R - 1;
    for (const y of [y0, y1]) { const g = new THREE.PlaneGeometry(R * 2.6, zn - zf); g.rotateX(-PI / 2); g.translate(ax, y, (zn + zf) / 2); phMesh(s, g); }
    const w = new THREE.CylinderGeometry(R, R, y1 - y0, 120, 1, true, PI - 2.2, 4.4); w.translate(ax, (y0 + y1) / 2, zc); phMesh(s, w); };
  // 通路: 床・天井・左右の壁・突き当たりの壁の箱に、写真1枚を貼る。ap = 写真を撮った位置 / fl = 左右を反対にする（同じ写真で、窓が反対側にある別の通路になる）
  const corPh = (s, ap, fl) => { const h = HC, k = fl ? -1 : 1, u = s.mat.uniforms, g = new THREE.Group(); g.position.set(ap.x, EYE, ap.z); g.rotation.y = -k * COR.th;
    u.apex.value.set(ap.x, EYE, ap.z); u.pk.value.set(2 * COR.tanH, 2 * COR.tanH / COR.A, COR.vh); u.flip.value = fl ? 1 : 0; u.dark.value = .94; u.fold.value = 0; s.ax = ap.x; s.az = ap.z; u.lit.value.set(ap.x + COR.m * h * SN, ap.z - COR.m * h * CT, SN, -CT);
    const t0 = .2 * h, t1 = COR.D * h, len = t1 - t0, zc = -(t0 + t1) / 2, xl = k * COR.L * h, xr = k * COR.R * h, y0 = -h, y1 = COR.hc * h, wd = Math.abs(xr - xl), xm = (xl + xr) / 2, ht = y1 - y0, ym = (y0 + y1) / 2;
    const add = (geo, x, y, z, rx, ry) => { const m = new THREE.Mesh(geo, s.mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.frustumCulled = false; g.add(m); };
    add(new THREE.PlaneGeometry(wd, len), xm, y0, zc, -PI / 2, 0); add(new THREE.PlaneGeometry(wd, len), xm, y1, zc, -PI / 2, 0);     // 床・天井
    add(new THREE.PlaneGeometry(len, ht), xl, ym, zc, 0, PI / 2); add(new THREE.PlaneGeometry(len, ht), xr, ym, zc, 0, PI / 2);       // 左右の壁
    add(new THREE.PlaneGeometry(wd, ht), xm, ym, -t1, 0, 0);                                                                          // 突き当たりの壁
    s.ph.add(g); };

  /* ===== 次の場所への入口 =====
     入口の四角の中だけ、次の場所が見える。最初は「今いる場所の写真」をそのまま出しておき（veil）、進むにつれて、次の場所にゆっくり入れ替える。
     o = { x, z, ry: 入口の場所と向き / hw, h: 半分の幅と高さ / rev(z): どこまで入れ替わったか 0〜1 / sign, sy, ss: 上に出す札・その高さ・大きさ / near: 札が消える近さ / frame: 光の線の枠を付けるか / shade: 手前の床に影を落とすか / ap, pk: veil に貼る写真のカメラ } */
  const grad = (w, h, draw) => { const c = cv(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mkGate = (s, o) => { const G = { ...o, n: [Math.sin(o.ry), Math.cos(o.ry)], mats: [], grp: new THREE.Group() }; G.grp.position.set(o.x, 0, o.z); G.grp.rotation.y = o.ry;
    const gm = (p, base, kind = 0) => { const mt = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: 0, ...p }); G.mats.push([mt, base, kind]); return mt; };
    const put = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; m.renderOrder = 2; G.grp.add(m); return m; };
    const vm = G.veil = photoMat(true, s.mat), vu = vm.uniforms, su = s.mat.uniforms; vm.transparent = true; vm.depthWrite = false;
    if (o.ap) { vu.apex.value.set(...o.ap); vu.pk.value.set(...o.pk); } else { vu.apex.value.copy(su.apex.value); vu.pk.value.copy(su.pk.value); vu.flip.value = su.flip.value; vu.fold.value = su.fold.value; }
    const vg = new THREE.PlaneGeometry(o.hw * 2, o.h); vg.setAttribute('uvp', vg.attributes.uv); vu.edge.value = o.edge || 0; vu.vS.value.set(o.hw * 2, o.h);
    G.vmesh = put(vg, vm, 0, o.h / 2, 0); G.vmesh.renderOrder = 1; G.vmesh.frustumCulled = false;
    if (o.shade) put(new THREE.PlaneGeometry(o.hw * 2, 16), gm({ color: 0x0d1116, map: grad(64, 128, (x, w, h) => { const g1 = x.createLinearGradient(0, 0, 0, h); g1.addColorStop(0, 'rgba(255,255,255,.62)'); g1.addColorStop(.55, 'rgba(255,255,255,.16)'); g1.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g1; x.fillRect(0, 0, w, h); }) }, 1, 0), 0, .04, 8, -PI / 2);
    if (o.frame) { const fr = gm({ color: new THREE.Color(1, .96, .88) }, .42), T = .06;   // 廊下の写真の扉と同じ色の、細い光の線の枠（ひかえめに）
      for (const sd of [-1, 1]) put(new THREE.BoxGeometry(T, o.h, .04), fr, sd * o.hw, o.h / 2, .03); put(new THREE.BoxGeometry(o.hw * 2 + T, T, .04), fr, 0, o.h, .03); }
    if (o.sign) { const keep = tgt; tgt = G.grp; const m = sign(...o.sign, mtx(0, o.sy, .1, 0, 0, 0, o.ss, o.ss, 1)); m.material.opacity = 0; G.mats.push([m.material, 1, 3]); tgt = keep; }
    return G; };

  /* ===================== 00 入口（ホールの写真） =====================
     この写真だけは、木・ソファ・銀の球などが手前にあるので、1点ずつ「カメラからの距離」を決めて立体にしてある（depth() の中。数字は、KA を掛ける前の大きさ）。
     写真を別のものに替えたら、ここの数字（床と壁の境目・木や球の場所）と、上の SHOT を合わせ直す */
  const zAtrium = () => { const s = space(false);
    const A0 = SHOT, E0 = 1.6, KH = 2 * A0.tanH, KV = KH / A0.A, PD = SN * (RCX - A0.x) + CT * (A0.z - GMZ - SC * SN), FB = [[0, .655], [.37, .655], [.42, .665], [.94, .665], [1, .745]];   // FB = 床と、立っている面（ガラス・壁）の境目。[横の位置, 上からの高さ]
    const fb = u => { for (let i = 0; i < FB.length - 1; i++) if (u <= FB[i + 1][0]) return FB[i][1] + (FB[i + 1][1] - FB[i][1]) * (u - FB[i][0]) / (FB[i + 1][0] - FB[i][0]); return FB[FB.length - 1][1]; };
    const depth = (ur, vr) => { const u = clamp(ur), v = clamp(vr);
      let d = E0 / ((fb(u) - A0.vh) * KV);                                                   // 立っている面（奥のガラス・階段・右の壁）
      d += ((PD / (CT + SN * (u - .5) * KH) + .12) / KA - d) * (1 - sm(.065, .13, Math.abs(u - A0.uc)));   // ガラスの入口のまわりは、入口の面にぴったり合わせる（境目がずれないように）
      if (vr > A0.vh + .003) d = Math.min(d, E0 / ((vr - A0.vh) * KV));                      // 床
      if (vr < A0.vh - .003) { const dc = (9 - E0) / ((A0.vh - vr) * KV), oc = ((u - .565) / .25) ** 2 + ((v - .235) / .135) ** 2; d = Math.min(d, dc + (Math.max(dc, 30) - dc) * (1 - sm(.12, 1.02, oc))); }   // 天井（丸い吹き抜けの中は、なだらかに奥へ）
      const front = (m, dd) => { if (m > 0 && dd < d) d += (dd - d) * m; };                      // 手前に立っているもの
      front(1 - sm(.74, 1.22, ((u - .15) / .165) ** 2 + ((v - .355) / .21) ** 2), 15.4);         // 木
      front((1 - sm(.012, .03, Math.abs(u - .115))) * sm(.5, .56, v) * (1 - sm(.725, .74, v)), 15.4);     // 木の幹
      front(sm(.06, .08, u) * (1 - sm(.375, .39, u)) * sm(.646, .655, v) * (1 - sm(.712, .72, v)), 18.5);  // ソファ
      front(1 - sm(.86, 1.18, ((u - .823) / .0595) ** 2 + ((v - .603) / .1) ** 2), 20.5);        // 銀の球
      return clamp(d, 2.4, 60); };
    const NX = narrow ? 210 : 410, NY = narrow ? 260 : 230, U0 = narrow ? .12 : -.16, U1 = narrow ? 1.06 : 1.3, V0 = -.14, V1 = 1.3, N1 = NX + 1;   // 写真の外側にも少し広げておく（端が見えないように）
    const pos = new Float32Array(N1 * (NY + 1) * 3), uvp = new Float32Array(N1 * (NY + 1) * 2), idx = [];
    for (let j = 0, n = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, n++) { const u = U0 + (U1 - U0) * i / NX, v = V0 + (V1 - V0) * j / NY, d = depth(u, v) * KA;
      pos[n * 3] = A0.x + (u - .5) * KH * d; pos[n * 3 + 1] = A0.eye + (A0.vh - v) * KV * d; pos[n * 3 + 2] = A0.z - d; uvp[n * 2] = u; uvp[n * 2 + 1] = v; }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * N1 + i, b = a + 1, c = a + N1, e = c + 1; idx.push(a, c, b, b, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uvp', new THREE.BufferAttribute(uvp, 2)); g.setIndex(idx);
    phMesh(s, g); s.az = SHOT.z;
    // 廊下の入口: 写真に写っている、階段の右奥のガラスの入口。歩いて近づくと、ガラスの向こうに廊下が見えてくる（遠くからは、写真のまま）
    const T = z => (SHOT.z - z) / (SHOT.z - ZG);
    s.gate = mkGate(s, { x: RCX, z: GMZ + SC * SN, ry: -COR.th, hw: HW, h: MH, rev: z => .88 * sm(.36, .76, T(z)) + .12 * sm(.78, .9, T(z)), edge: 1.15, ap: [SHOT.x, SHOT.eye, SHOT.z], pk: [KH, KV, SHOT.vh] });
    return s; };


  /* ===================== ②廊下: Works（暗いギャラリーの廊下。作品は、右の壁に掛けてある） ===================== */
  const zCor = () => { const s = space(true); s.urls = pic('corridor'); s.mat.uniforms.tint.value.set(0x14171b); corPh(s, PA, false);
    /* 作品は、右の壁に掛けてある（横3列 × 上下2段の画面）。壁にぴったり付けてあるので、写真の壁と同じ遠近で見える。
       wg = 廊下の向きに合わせた入れ物（x = 右 / y = 0 が目の高さ / -z = 奥）。写真の側に入れてあるので、ロビーから入口ごしにも見える */
    const wg = new THREE.Group(); wg.position.set(PA.x, EYE, PA.z); wg.rotation.y = -COR.th; s.ph.add(wg);
    const cw = narrow ? 3.5 : 4.3, ch = cw / 1.6, gp = cw * .1, t0 = narrow ? 29.8 : 23.6, y0 = (narrow ? .62 : .5) - EYE, xw = COR.R * HC;   // 画面の幅・高さ / すきま / いちばん手前の列の位置 / 下の段の下はし / 右の壁
    const f = { z: Z1 - 20, sp: 1, k: 1, wall: true, mats: [], solids: [], loads: [] };
    const onW = (geo, mat, x, y, z, ud) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = -PI / 2; if (ud) { m.userData = ud; hot.push(m); } wg.add(m); return m; };
    const bezel = new THREE.MeshBasicMaterial({ color: 0x0b0d10 });
    const soft = grad(128, 128, (x, W, H) => { const g = x.createRadialGradient(W / 2, H / 2, W * .18, W / 2, H / 2, W / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); });
    const glow = new THREE.MeshBasicMaterial({ map: soft, color: 0x9fb6c9, transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false });
    data.works.slice(0, 6).forEach((w, i) => { const col = i % 3, row = i < 3 ? 0 : 1, z = -(t0 + cw / 2 + col * (cw + gp)), y = y0 + ch / 2 + row * (ch + gp * .7);   // 1〜3 は目の高さの段（手前から奥へ）、4〜6 は上の段
      const m = new THREE.MeshBasicMaterial({ color: 0x15171b });
      f.loads.push(() => loader.load(`img/w/${w.id}-pc.jpg`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; m.map = t; m.color.setScalar(.97); m.needsUpdate = true; }));
      onW(new THREE.PlaneGeometry(cw + 1.5, ch + 1.5), glow, xw - .012, y, z);                   // 画面の光が、まわりの壁に少しもれる
      onW(new THREE.BoxGeometry(cw + .1, ch + .1, .09), bezel, xw - .045, y, z);                                   // 黒いふち（壁から 9cm 出ている）
      onW(new THREE.PlaneGeometry(cw, ch), m, xw - .096, y, z, { room: 'works', sub: 'work-' + w.id, sp: 1 });     // 画面（タップすると、その作品が開く）
    });
    faders.push(f);
    // 突き当たりの壁（扉の右）の案内。正面を向いているので、歩いているあいだ読める
    tgt = wg; const ps = narrow ? 2 / 3 : 1, pw = 3.9 * ps, ph2 = 1.68 * ps, px = narrow ? 4.6 : (COR.door[1] + COR.R) / 2 * HC;   // 縦長の画面では、小さめにして右へ寄せる（歩く線の正面に来るので、画面からはみ出しにくいように）
    const pl = label(pw, ph2, (x, W, H) => { x.save(); x.scale(ps, ps); W /= ps; H /= ps; panel(x, W, H, 6, 'rgba(11,14,18,.9)', 'rgba(220,193,149,.55)');
      txt(x, 'ROOM 01', 26, 40, F.en(500, 13), GOLDL, { ls: 6 }); txt(x, 'Works', 24, 88, F.en(300, 44), '#fff'); txt(x, '制作作品', 172, 86, F.min(22), '#F3ECE0', { ls: 3 });
      rule(x, 26, W - 26, 106, 'rgba(255,255,255,.22)');
      txt(x, '右の壁の画面は、架空のお店・コンセプト作品です。', 26, 131, F.jp(400, 13.5), 'rgba(255,255,255,.88)', { ls: 1 });
      txt(x, '画面をタップすると、その作品が開きます。', 26, 152, F.jp(400, 12.5), GOLDL, { ls: 1 }); x.restore();
    }, mtx(px, 2.75 - EYE, -(COR.D * HC - .07)), { room: 'works', sp: 1, ppm: narrow ? 560 : 420 });
    pl.renderOrder = 0;   // ロビーから入口ごしに見るときは、入口の写真（veil）の向こう側に描く（札だけが先に浮いて見えないように）
    faders.push({ z: PA.z - COR.D * HC * CT + px * SN, sp: 1, k: narrow ? 2.05 : 2.9, still: true, mats: [pl.material], solids: [] });   // 近づいて画面からはみ出す前に、消える
    // 突き当たりの光る扉（写真に写っている本物の扉）。向こうに、明るい円形のホールが見えている
    tgt = s.ct; s.gate = mkGate(s, { x: DA.x, z: DA.z, ry: -COR.th, hw: DW, h: DH, rev: z => sm(.5, 7, ZG - z), sign: ['02', 'About', 'YUKI WEB について'], sy: DH + .62, ss: .86, near: 9 });
    return s; };


  /* ===================== ③円形のホール: About → Service → Contact（奥の大きな窓の前で終わる） ===================== */
  const zHall = () => { const s = space(true); s.urls = pic('hall'); roomPh(s, DA.x, Z2, TH / (DOLLY * (RM.C + RM.R))); tgt = s.ct;
    pane(2, Z2 - 9, (x, W, H) => { glassD(x, W, H);
      txt(x, 'ROOM 02 — ABOUT', 24, 42, F.en(500, 10), GOLDL, { ls: 4 });
      const st = 'ひとりで営む、\n小さなWebデザイン\nスタジオです。', who = 'YUKI WEB ／ 松本 悠生';
      if (narrow) { txt(x, 'Yuki', 20, 150, F.ser(122), '#fff', { ls: -2 }); txt(x, 'Web.', 20, 250, F.it(122), GOLDL, { ls: -2 }); rule(x, 24, W - 24, 280, 'rgba(255,255,255,.25)');
        txt(x, st, 24, 320, F.min(23), '#fff', { maxW: 400, lh: 36, ls: 1 }); txt(x, who, 24, 422, F.jp(400, 10.5), 'rgba(255,255,255,.78)', { ls: 3 }); }
      else { txt(x, 'Yuki', 26, 186, F.ser(130), '#fff', { ls: -2 }); txt(x, 'Web.', 26, 296, F.it(130), GOLDL, { ls: -2 });
        txt(x, st, 318, 146, F.min(24), '#fff', { maxW: 400, lh: 40, ls: 1 }); rule(x, 318, W - 26, 258, 'rgba(255,255,255,.25)'); txt(x, who, 318, 292, F.jp(400, 11), 'rgba(255,255,255,.78)', { ls: 3 }); }
    }, 'about', 'about');
    pane(2, Z2 - 15.5, (x, W, H) => { glassD(x, W, H);
      txt(x, 'PROFILE', 24, 42, F.en(500, 10), GOLDL, { ls: 4 }); txt(x, '作っている人', 24, 86, F.min(24), '#fff', { ls: 2 });
      const y = txt(x, data.intro, 24, 130, F.jp(400, 13), 'rgba(255,255,255,.92)', { maxW: narrow ? W - 48 : 262, lh: 25 });
      const fx = narrow ? 24 : 318, fw = W - (narrow ? 24 : 26) - fx, fy = narrow ? y + 46 : 104, step = narrow ? Math.min(46, (H - 20 - fy) / 3 + 6) : 76;
      data.facts.forEach(([k, v], j) => { const yy = fy + j * step; rule(x, fx, fx + fw, yy - 21, 'rgba(255,255,255,.22)'); txt(x, k, fx, yy, F.jp(400, 10), GOLDL, { ls: 2 }); txt(x, v, fx, yy + (narrow ? 17 : 24), F.jp(500, narrow ? 12.5 : 14), '#fff'); });
    }, 'about', 'about');
    pane(2, Z2 - 22, (x, W, H) => { glassD(x, W, H);
      txt(x, 'PROMISE', 24, 42, F.en(500, 10), GOLDL, { ls: 4 }); txt(x, 'お約束していること', 24, 86, F.min(24), '#fff', { ls: 2 });
      data.values.forEach(([t, d], i) => {
        if (narrow) { const y = 146 + i * 100; rule(x, 24, W - 24, y - 32, 'rgba(255,255,255,.22)'); txt(x, '0' + (i + 1), 24, y + 6, F.it(30), GOLDL); txt(x, t, 70, y, F.min(17), '#fff'); txt(x, d, 70, y + 26, F.jp(400, 11.5), 'rgba(255,255,255,.88)', { maxW: W - 94, lh: 20 }); }
        else { const cx = 26 + i * 178; rule(x, cx, cx + 162, 126, 'rgba(255,255,255,.22)'); txt(x, '0' + (i + 1), cx, 176, F.it(40), GOLDL); txt(x, t, cx, 214, F.min(14.2), '#fff'); txt(x, d, cx, 244, F.jp(400, 11.5), 'rgba(255,255,255,.88)', { maxW: 160, lh: 21 }); }
      });
    }, 'about', 'about');
    pane(2, Z2 - 32, (x, W, H) => { glassL(x, W, H);
      txt(x, 'ROOM 03 — SERVICE', 24, 42, F.en(500, 10), GOLD, { ls: 4 }); txt(x, 'Service', 22, 106, F.ser(58), INK);
      txt(x, 'お店のための、\n1ページのホームページ。', 24, 148, F.min(18), INK, { maxW: 250, lh: 30, ls: 1 });
      const lx = narrow ? 24 : 290, lw = W - (narrow ? 24 : 26) - lx, ly = narrow ? 236 : 108;
      data.incl.forEach(([k, v], j) => { const y = ly + j * (narrow ? 42 : 52); rule(x, lx, lx + lw, y - 27, 'rgba(42,35,30,.2)'); txt(x, k, lx, y, F.jp(500, narrow ? 12 : 12.5), INK);
        if (!narrow) { x.font = F.jp(500, 12.5); if (x.measureText(k).width + 64 < lw) txt(x, v, lx + lw, y, F.it(15), GOLD, { align: 'right' }); } });
    }, 'service', 'service', ['03', 'Service', '作るものと料金']);
    pane(2, Z2 - 39, (x, W, H) => { glassM(x, W, H);
      txt(x, 'ONE-PAGE WEBSITE', 24, 42, F.en(500, 10), GOLDL, { ls: 4 });
      const ps = narrow ? 64 : 76; txt(x, '20,000', 20, 124, F.en(200, ps), IVORY, { ls: -2 }); const pw = x.measureText('20,000').width; txt(x, '円', 20 + pw + 6, 122, F.jp(400, 22), IVORY);
      txt(x, '1ページ制作・税込', 24, 156, F.jp(400, 12.5), 'rgba(248,243,235,.78)', { ls: 2 });
      const ry = txt(x, data.why, 24, 190, F.jp(400, 11.5), GOLDL, { maxW: narrow ? W - 48 : 256, lh: 20 });
      const lx = narrow ? 24 : 300, lw = W - (narrow ? 24 : 26) - lx, ly = narrow ? ry + 42 : 96, st = narrow ? 33 : 48;
      data.terms.forEach(([k, v], j) => { const y = ly + j * st; rule(x, lx, lx + lw, y - 23, 'rgba(248,243,235,.2)'); txt(x, k, lx, y, F.jp(400, 11), 'rgba(248,243,235,.62)'); txt(x, v, lx + lw, y, F.jp(500, 12), IVORY, { align: 'right' }); });
      txt(x, 'ご納得いただけなかった場合、料金はかかりません。', 24, H - 20, F.jp(400, narrow ? 9.4 : 10.5), GOLDL);
    }, 'service', 'service');
    pane(2, Z2 - 46, (x, W, H) => { glassL(x, W, H);
      txt(x, 'FLOW', 24, 42, F.en(500, 10), GOLD, { ls: 4 }); txt(x, 'ご相談から公開まで', 24, 86, F.min(narrow ? 22 : 24), INK, { ls: 2 });
      data.steps.slice(0, 6).forEach(([t, d], i) => {
        if (narrow) { const y = 140 + i * 50; rule(x, 24, W - 24, y - 31, 'rgba(42,35,30,.18)'); txt(x, String(i + 1), 26, y + 3, F.it(28), GOLD); txt(x, t, 62, y, F.min(14), INK); }
        else { const cx = 26 + (i % 2) * 264, cy = 146 + Math.floor(i / 2) * 76; rule(x, cx, cx + 244, cy - 32, 'rgba(42,35,30,.18)'); txt(x, String(i + 1), cx, cy + 8, F.it(34), GOLD); txt(x, t, cx + 36, cy - 4, F.min(14.5), INK); txt(x, d, cx + 36, cy + 17, F.jp(400, 9.8), SUB, { maxW: 206, lh: 15.5 }); }
      });
    }, 'service', 'flow');
    // いちばん奥: お問い合わせ。夜の街の窓の前に、大きな板が1枚
    const cz0 = ZEND - (narrow ? 10.5 : 13.2), cf = { z: cz0, sp: 2, k: 1, far: 38, mats: [], solids: [] };
    const cm = narrow ? label(4.2, 3.44, (x, W, H) => { glassD(x, W, H);
      txt(x, 'CONTACT — FREE SAMPLE', W / 2, 46, F.en(500, 11), GOLDL, { align: 'center', ls: 5 });
      ['まずは、', 'お店の名前で', '見本を無料で。'].forEach((t, j) => txt(x, t, W / 2, 110 + j * 58, F.min(44), IVORY, { align: 'center', ls: 2 }));
      txt(x, 'InstagramのDMに「見本」と', W / 2, 266, F.jp(400, 15.5), 'rgba(248,243,235,.88)', { align: 'center' }); txt(x, 'ひとこと送ってください。', W / 2, 290, F.jp(400, 15.5), 'rgba(248,243,235,.88)', { align: 'center' });
      txt(x, '@yukiweb.studio', W / 2, 320, F.en(400, 13), GOLDL, { align: 'center', ls: 3 }); }, mtx(DA.x, 3.1, cz0), { room: 'contact', sub: 'contact', sp: 2, ppm: 300 })
    : label(10.4, 4.6, (x, W0, H0) => { const k = 1.04, W = W0 / k; x.save(); x.scale(k, k); panel(x, W, H0 / k, 12, 'rgba(14,18,24,.95)', 'rgba(255,255,255,.36)');
      txt(x, 'CONTACT — FREE SAMPLE', W / 2, 78, F.en(500, 13), GOLDL, { align: 'center', ls: 6 });
      txt(x, 'まずは、お店の名前で', W / 2, 168, F.min(60), IVORY, { align: 'center', ls: 3 }); txt(x, '見本を無料で。', W / 2, 252, F.min(60), IVORY, { align: 'center', ls: 3 });
      txt(x, 'InstagramのDMに「見本」とひとこと送ってください。', W / 2, 314, F.jp(400, 18), 'rgba(248,243,235,.86)', { align: 'center', ls: 1 });
      txt(x, '@yukiweb.studio', W / 2, 358, F.en(400, 16), GOLDL, { align: 'center', ls: 3 }); x.restore(); }, mtx(DA.x, 4.1, cz0), { room: 'contact', sub: 'contact', sp: 2 });
    const hs = narrow ? .86 : 1.2; cf.mats.push(cm.material, sign('04', 'Contact', 'お問い合わせ', mtx(DA.x, narrow ? 5.2 : 6.9, cz0, 0, 0, 0, hs, hs, 1)).material); faders.push(cf);
    return s; };
  const builders = [zAtrium, zCor, zHall];

  /* ===== 場所の出し入れ（今いる場所と、入口の向こうに見える次の場所だけ） ===== */
  let cur = -1, ci = 0; const pending = new Set();
  const vis = () => S.forEach((s, i) => { if (!s) return; s.ct.visible = i === ci; if (s.gate) s.gate.grp.visible = i === cur; if (i !== cur + 1) s.ph.visible = i === cur; });
  const ensure = i => { if (S[i] || !builders[i]) return; zPaints = []; zNeed = new Map(); const s = S[i] = builders[i](); scene.add(s.ph, s.ct); if (s.gate) scene.add(s.gate.grp); if (i !== cur) s.ph.visible = false; vis();
    // 文字は、書体が届いてから描く（届くのが遅いときは、いったん手元の書体で描いておく）
    const ps = zPaints, flush = () => paintQ.push(...ps); let got = false;
    const tm = setTimeout(() => { if (!got) flush(); }, 350);
    const nd = [...zNeed]; Promise.resolve(fontCss).then(() => Promise.all(nd.map(([f, t]) => document.fonts.load(f, t)))).then(() => { got = true; clearTimeout(tm); flush(); }, () => {}); };
  const later = i => { if (S[i] || !builders[i] || pending.has(i)) return; pending.add(i); (window.requestIdleCallback || (f => setTimeout(f, 80)))(() => ensure(i), { timeout: 700 }); };
  const zoneAt = z => z > ZG + .08 ? 0 : z > Z2 + .08 ? 1 : 2;   // 今いる場所（入口の面をこえたら、次の場所。ほんの少し手前で切り替える）
  const cAt = z => z > Z1 ? 0 : z > Z2 ? 1 : 2;                         // 中身（作品・文章）を出す場所（通路A は、写真を撮った位置まで来たら出しはじめる）
  const setZone = i => { cur = i; ensure(i); ensure(i + 1); for (const j of [i, i + 1]) if (S[j]) loadTex(S[j]); vis(); };

  /* ===== カメラの動き ===== */
  const zOf = p => { let i = 0; while (i < path.length - 2 && p > path[i + 1][0]) i++; const a = path[i], b = path[i + 1]; return a[1] + (b[1] - a[1]) * clamp((p - a[0]) / (b[0] - a[0])); };
  // ふわっと遅れて付いてくる動き（急に速くならない・急に止まらない）
  let tz = zOf(0), cz = tz, vz = 0, cutting = false;
  const ST = .6;   // 追いつくまでの時間の目安（秒）。速さの上限は、広いホールでは速め・通路や部屋の中ではゆっくり
  const damp = dt => { const mv = (cz > Z1 ? 24 : 15) * ST, om = 2 / ST, x = om * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x); const ch = clamp(cz - tz, -mv, mv), tgt2 = cz - ch, tmp = (vz + om * ch) * dt; vz = (vz - om * tmp) * e; cz = tgt2 + (ch + tmp) * e; };
  // カメラの場所（奥行き z から決まる）。x = 横の位置 / y = 目の高さ / a, b, k = 見える範囲を、場所 a のものから場所 b のものへ、どれだけ切り替えたか。向きは変えない
  const pose = z => { const o = { x: pathX(z), y: EYE, a: 2, b: 2, k: 0 };
    if (z > Z1) { const t = clamp((SHOT.z - z) / (SHOT.z - Z1)); o.y = SHOT.eye + (EYE - SHOT.eye) * sm(.15, 1, t); o.a = 0; o.b = 1; o.k = sm(.3, 1, t); }   // ロビー: 右奥のガラスの入口へ、斜めに歩いていく（最初のコマは、写真と同じ）
    else if (z > Z2) { o.a = 1; o.b = 2; o.k = sm(ZP1, Z2, z); }
    return o; };
  // 遠くへ飛ぶとき（メニューなど）は、建物の中を高速で飛ばさない。いったん画面を切り替える
  const cut = () => { cutting = true; stage.classList.add('cut'); setTimeout(() => { cz = tz; vz = 0; setZone(zoneAt(cz)); requestAnimationFrame(() => requestAnimationFrame(() => { stage.classList.remove('cut'); cutting = false; })); }, 280); };

  /* ===== タップ（作品の画面や文字をタップすると、その部屋の中身を開く） ===== */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null, mx = 0, my = 0, hoverT = 0;
  const pick = e => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = 50; const h = ray.intersectObjects(hot, false).find(h => h.object.userData.sp === ci && h.object.material.opacity > .35); return h ? h.object.userData : null; };
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('pointerup', e => { if (!down) return; const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null; if (d > 8 || dt > 600) return; const u = pick(e); if (u) onPick(u.room, u.sub, e.clientX, e.clientY); });
  if (matchMedia('(pointer:fine)').matches) canvas.addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; const now = performance.now(); if (now - hoverT > 90) { hoverT = now; canvas.style.cursor = pick(e) ? 'pointer' : ''; } });

  /* ===== 毎フレーム ===== */
  let paused = false, last = performance.now(), frames = 0, slow = 0, warm = 0, cmx = 0, cmy = 0, pz = cz, wk = 0, bob = 0;
  const BOB = .016;   // 歩くときの上下の揺れの大きさ（m）。0 にすると揺れない
  const FD0 = narrow ? 4.4 : 2, FD1 = 1.8;   // 板が消えはじめる近さ（縦長の画面は見える幅がせまいので、早めに消える）
  function step(dt) {
    if (!cutting) { if (Math.abs(tz - cz) > 70) cut(); else damp(dt); }
    const zi = zoneAt(cz); if (zi !== cur) setZone(zi);
    const c2 = cAt(cz); if (c2 !== ci) { ci = c2; vis(); }
    if (cz < SHOT.z - 8) later(2); if (S[2] && cz < Z1 + 30) loadTex(S[2]);   // 先の場所は、早めに準備しておく
    const P = pose(cz); cmx += (mx - cmx) * .04; cmy += (my - cmy) * .04;
    const spd = dt > 0 ? Math.abs(cz - pz) / dt : 0; pz = cz; wk += (clamp(spd / 5) - wk) * Math.min(1, dt * 4); bob += dt * 11.5;   // 歩くときの、ごく小さな上下の揺れ（止まると消える。BOB を 0 にすると出ない）
    camera.position.set(P.x + cmx * .28, P.y - cmy * .12 + BOB * wk * Math.sin(bob), cz); setProj(P.a, P.b, P.k);
    if (S[1]) S[1].mat.uniforms.litK.value = sm(ZG - 3, Z1 + 9, cz); { const dm = .3 * sm(Z1 + 40, Z1 + 6, cz); S[0].mat.uniforms.dim.value = dm; S[0].gate.veil.uniforms.dim.value = dm; }   // 暗い廊下に近づくと、ロビーの光が廊下の手前に差しこみ、まわりは少し暗くなる   // マウスでは、向きは変えずに位置だけ少し動く
    for (const s of S) if (s && s.loaded && s.mat.uniforms.mixK.value < 1) s.mat.uniforms.mixK.value = Math.min(1, s.mat.uniforms.mixK.value + dt * 2.4);   // 写真が届いたら、ふわっと出す
    // 次の場所への入口: 四角の中だけ、次の場所が見える（次の場所の写真がまだ届いていなければ、今の写真のままにしておく）
    const sc = S[cur], sn = S[cur + 1], G = sc.gate; let on = false;
    if (G) { const a = sn && rdy(sn) ? G.rev(cz) * sn.mat.uniforms.mixK.value : 0, dist = Math.hypot(camera.position.x - G.x, cz - G.z); on = a > .003;
      if (on) for (const s of [sc, sn]) { const u = s.mat.uniforms; u.gP.value.set(G.x, 0, G.z); u.gN.value.set(G.n[0], G.n[1]); u.gS.value.set(G.hw, G.h); }
      G.veil.uniforms.alpha.value = 1 - a; G.vmesh.visible = on && (a < .997 || !!G.edge);
      for (const [m, b, kind] of G.mats) { const op = b * a * (kind === 3 ? sm(G.near, G.near * 1.8, dist) : 1); if (m.opacity !== op) { m.opacity = op; m.visible = op > .004; } } }   // 札は、近づいたら消える（上のメニューと重ならないように）
    sc.mat.uniforms.mode.value = on ? 1 : 0; if (sn) { sn.ph.visible = on; sn.mat.uniforms.mode.value = 2; }
    const ek = ci > 0 && S[ci] ? sm(narrow ? .2 : .8, narrow ? 2.2 : 3.2, S[ci].az - cz) : 1;   // その場所に入ったら、中のものがふわっと現れる（入った瞬間は、写真だけを見せる）
    for (const f of faders) { const d = cz - f.z;
      if (f.loads && d < (f.wall ? 80 : 30) && d > -3) { f.loads.forEach(l => l()); f.loads = null; }   // 作品の画像は、近づいてから読み込む
      if (f.wall || f.sp !== ci) continue;
      const u = clamp((d / f.k - FD0) / FD1), op = u * u * (3 - 2 * u) * (f.still ? 1 : ek) * (f.far ? 1 - sm(f.far - 8, f.far, d) : 1); if (f.op === op) continue; f.op = op;
      for (const m of f.mats) { m.opacity = op; m.visible = op > .01; } for (const m of f.solids) m.depthWrite = op > .98; }
  }
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (paused || document.hidden) return;
    for (let i = 0; i < 2 && paintQ.length; i++) paintQ.shift()();
    step(dt); render();
    // 遅い端末では、解像度を下げる
    if (fixedQ) return;
    if (warm < 40) warm++; else { slow += dt; if (++frames === 60) { if (slow / 60 > .024) { if (HQ.value) HQ.value = 0; else if (PR > 1) { PR = Math.max(1, PR - .5); size(); } } frames = 0; slow = 0; } }
  }

  /* ===== はじめは、ロビーと廊下だけ作る ===== */
  // 入口の写真は、すでに画面に出ているものをそのまま使い（待ち時間なし）、動き出してから細かい版に差し替える
  const im = stage.querySelector('.poster');
  if (im && !(im.complete && im.naturalWidth)) await new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); setTimeout(r, 4000); });
  if (im && /\.webp(\?|$)/.test(im.currentSrc || '')) EXT = 'webp';   // 軽い形式（WebP）を使える端末では、3D の写真もそちらを使う
  ensure(0); mark('built');
  if (im && im.naturalWidth) { const sp = /lobby-ps|hero-sp/.test(im.currentSrc || im.src); setTex(S[0], new THREE.Texture(im), sp ? .36 : 0, sp ? .84 : 1); S[0].mat.uniforms.mixK.value = 1; }
  const hiRes = () => { const u = pic('lobby'); getTex(u[u.length - 1], t => setTex(S[0], t)); };   // 入口は、最初に出ている写真がすでに細かいので、いちばん大きい版へ直接差し替える
  cur = 0; ensure(1); vis(); step(0);
  S.forEach(s => { if (s) s.ph.visible = s.ct.visible = true; });   // 次の部屋の材料も、先に準備しておく（入るときに引っかからないように）
  try { await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
  S[1].ph.visible = false; vis();
  mark('compiled'); render(); mark('drawn'); requestAnimationFrame(tick); setTimeout(() => { hiRes(); loadTex(S[1]); }, 400);
  return { setP: p => { tz = zOf(clamp(p)); }, warp: p => { tz = zOf(clamp(p)); if (!cutting && Math.abs(tz - cz) > 6) cut(); }, pause: b => { paused = b; if (!b) last = performance.now(); }, jump: p => { tz = cz = pz = zOf(clamp(p)); vz = 0; setZone(zoneAt(cz)); ci = cAt(cz); vis(); } };
}

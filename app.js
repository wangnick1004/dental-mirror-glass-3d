import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { REFS, MAT, PART, IRR, TODO } from './data.js';

{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const srcChip = (lv, r) => r ? `<a class="src s${lv}" href="${REFS[r][1]}" target="_blank" rel="noopener" title="${esc(REFS[r][0])}">${lv}・${r}</a>` : `<span class="src s${lv}">${lv}</span>`;
const isCorning = k => !!(PART[k] && PART[k].m);
const params = new URLSearchParams(location.search);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 靜態區塊 ----------
$('#refs').innerHTML = Object.entries(REFS).map(([k, [t, u]]) => `<li id="ref-${k}"><b>${k}</b>　<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('');
$('#todo tbody').innerHTML = TODO.map((r, i) => `<tr><td>V${i + 1}</td><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('');
const LVW = { 強: 100, 中: 62, 弱: 30 };
$('#irrRows').innerHTML = IRR.map(r => { const m = MAT[r.m]; return `<div class="row">
 <div class="nm">${esc(m.code)}　${esc(m.name)}<small>${esc(m.kind)}</small></div>
 <div class="need">${r.need.map(n => `<span>${esc(n)}</span>`).join('')}</div>
 <div>${esc(r.miss)}</div>
 <div class="lv ${r.strength}">不可取代性 ${r.strength}<i><b style="width:${LVW[r.strength]}%"></b></i></div></div>`; }).join('');

// 頁首：六種康寧材料快速入口
const IDX = [['victus2', 'handle', 'P2v'], ['amgg', 'handle', 'P4w'], ['amggOut', 'handle', 'P5w'], ['lotus', 'screen', 'S_lotus'], ['cover', 'screen', 'S_cover'], ['fibrance', 'dock', 'P8f']];
$('#idx').innerHTML = IDX.map(([m, s, k]) => `<button type="button" data-s="${s}" data-k="${k}"><b>${esc(MAT[m].code)}</b>${esc(MAT[m].name.replace(/^Corning /, '').replace(/（.*）/, ''))}</button>`).join('');
$('#idx').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (S.cur !== b.dataset.s) { history.replaceState(null, '', '#' + b.dataset.s); go(b.dataset.s); } select(b.dataset.k); fig.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); });
// ---------- 共用狀態與介面 ----------
const SCENES = ['handle', 'screen', 'dock'];
const HOTS = {
  handle: [['P2v', 'M2 Victus 2', 0, -34], ['P4w', '內窗 抗菌大猩猩', 40, 44], ['P5w', 'M3 抗菌大猩猩', -20, -40]],
  screen: [['S_cover', 'M1b 大猩猩＋鍍鉻', 0, 0, -0.42, 0.5], ['S_lotus', 'M1a Lotus NXT', 0, 0, 0.42, -0.5]],
  dock: [['P8f', 'M4 Fibrance', 0, -36]],
};
const SCENE_PARTS = { handle: ['P2v', 'P4w', 'P5w', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'], screen: ['S_cover', 'S_lotus', 'S_cr', 'S_oca', 'S_oled', 'S_back', 'S_case'], dock: ['P8f', 'P8', 'P8l'] };
const SCENE_NOTE = {
  handle: '握柄由後往前：P1 電池殼、P2 前段（醫師端螢幕）、P3 熱隔斷與卡口、P4 鈦桿身與探頭、P5 檢查外罩（可切換成 P6 固化外罩）。三片康寧玻璃由內到外：螢幕蓋板（Victus 2）、探頭內窗與外罩外窗（都用抗菌大猩猩）。',
  screen: '15.6 吋 OLED 疊層由病人往後：大猩猩蓋板（背面鍍鉻）→ 光學膠 → OLED 發光層 → Lotus NXT 基板 → 散熱與中框。切換「醫師投放」看同一片玻璃從鏡子變螢幕。',
  dock: '握柄拿掉外罩、送滅菌後橫放進座台充電；405 nm 雷射在座台底部，經兩條 Fibrance 光擴散光纖沿凹槽發光，做輔助減菌。',
};
const S = { cur: 'handle', sel: null, cover: 'P5', screen: 'off', ex: 0.55, only: false };
let view = null; // 3D（WebGL）或圖片版，介面相同：scene()、update()、hot(k,i)→[x,y]|null、pick(x,y)→key
const fig = $('#fig'), hotsEl = $('#hots'), panel = $('#panel'), loadEl = $('#load');

function overview() {
  panel.innerHTML = `<h3>${esc($('.tabs a[aria-current=page]')?.textContent || '')}</h3><p class="why">${esc(SCENE_NOTE[S.cur])}</p>
  <div class="list">${SCENE_PARTS[S.cur].filter(k => k !== 'P6' || S.cover === 'P6').filter(k => k !== 'P5' || S.cover === 'P5').map(k => { const p = PART[k]; const m = p.m && MAT[p.m]; return `<button type="button" data-k="${k}"><span>${esc(p.t)}</span>${m ? `<b>${esc(m.code)} 康寧</b>` : ''}</button>`; }).join('')}</div>
  <p class="note" style="margin-top:14px">在 3D 裡點零件，或點上面的清單。藍底＝目前選取；藍框標籤＝康寧材料。</p>`;
}
function card(k) {
  const p = PART[k];
  if (!p.m) {
    panel.innerHTML = `<div class="cardnav"><button class="back" type="button" data-back>← 回到零件清單</button><button class="back up" type="button" data-up>↑ 回到 3D 圖</button></div><h3>${esc(p.t)}</h3><span class="chip">${esc(p.tag)}</span><p>${esc(p.d)}</p><p class="note">尺寸來自本團隊 Blender 建模說明，多為設計假設；網頁模型為簡化版。</p>`;
    return;
  }
  const m = MAT[p.m];
  panel.innerHTML = `<div class="cardnav"><button class="back" type="button" data-back>← 回到零件清單</button><button class="back up" type="button" data-up>↑ 回到 3D 圖</button></div>
  <h3>${esc(m.name)}</h3><span class="chip cg">${esc(m.code)}</span><span class="chip">${esc(m.kind)}</span>
  <p class="role">${esc(p.t)}：${esc(m.role)}</p><p class="why">${esc(m.why)}</p>
  <table class="stack"><thead><tr><th>性質</th><th>數值</th><th>出處</th></tr></thead><tbody>${m.specs.map(s => `<tr><td>${esc(s[0])}</td><td>${esc(s[1])}</td><td>${srcChip(s[2], s[3])}</td></tr>`).join('')}</tbody></table>
  <h3 style="margin-top:16px">換成別的材料會缺什麼</h3>
  <table class="stack"><thead><tr><th>替代材料</th><th>缺哪一項</th><th>出處</th></tr></thead><tbody>${m.alt.map(s => `<tr><td>${esc(s[0])}</td><td>${esc(s[1])}</td><td>${srcChip(s[2], s[3])}</td></tr>`).join('')}</tbody></table>
  <p class="verdict">${esc(m.verdict)}</p>`;
}
function select(k) { S.sel = k && PART[k] ? k : null; document.querySelectorAll('#idx button').forEach(b => b.classList.toggle('on', b.dataset.k === S.sel)); S.sel ? card(S.sel) : overview(); drawHots(); view && view.update(); }
function drawHots() { hotsEl.innerHTML = HOTS[S.cur].map(([k, t]) => `<button class="hot${S.sel === k ? ' on' : ''}" data-k="${k}" type="button">${esc(t)}</button>`).join(''); }
function placeHots() {
  if (!view) return;
  const w = fig.clientWidth, h = fig.clientHeight;
  hotsEl.querySelectorAll('.hot').forEach((b, i) => {
    const hs = HOTS[S.cur][i] || [], p = view.hot(b.dataset.k, i);
    if (!p) { b.hidden = true; return; }
    b.hidden = false;
    b.style.left = `${Math.min(w - 70, Math.max(70, p[0] + (hs[2] || 0)))}px`;
    b.style.top = `${Math.min(h - 20, Math.max(20, p[1] + (hs[3] || 0)))}px`;
  });
}
const narrow = matchMedia('(max-width:900px)');
const toCard = () => { if (narrow.matches && S.sel) panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
panel.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.up !== undefined) { fig.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); return; } if (b.dataset.back !== undefined) select(null); else if (b.dataset.k) select(b.dataset.k); });
hotsEl.addEventListener('click', e => { const b = e.target.closest('.hot'); if (b) { select(b.dataset.k); toCard(); } });
function go(s) {
  if (!SCENES.includes(s)) s = 'handle';
  S.cur = s;
  document.querySelectorAll('.tabs a').forEach(a => a.dataset.s === s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#segCover').hidden = s !== 'handle'; $('#segScreen').hidden = s !== 'screen';
  view && view.scene(); select(null);
}
function setSeg(id, v) { document.querySelectorAll(`#${id} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); }
addEventListener('hashchange', () => go(location.hash.slice(1)));
$('#ex').addEventListener('input', e => { S.ex = e.target.value / 100; view && view.update(); });
$('#only').addEventListener('change', e => { S.only = e.target.checked; view && view.update(); });
$('#segCover').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.cover = b.dataset.v; setSeg('segCover', S.cover); if (S.sel === 'P5' || S.sel === 'P6') S.sel = S.cover; S.sel ? card(S.sel) : overview(); view && view.update(); });
$('#segScreen').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.screen = b.dataset.v; setSeg('segScreen', S.screen); view && view.update(); });
// 點選：拖曳超過 6 px 視為旋轉
let down = null;
fig.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
fig.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || e.target.closest('.hot') || !view) return;
  const r = fig.getBoundingClientRect();
  select(view.pick(e.clientX - r.left, e.clientY - r.top)); toCard();
});
const hasGL = !params.has('img') && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();

// ================= 3D 版（WebGL） =================
function startGL() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: params.has('bake') });
  renderer.setPixelRatio(params.has('bake') ? 1 : Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  fig.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(200, 400, 300); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fdcff, 0.8); rim.position.set(-300, 100, -300); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 6000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  const G = { handle: new THREE.Group(), dock: new THREE.Group(), screen: new THREE.Group() };
  Object.values(G).forEach(g => { g.visible = false; scene.add(g); });
  const anim = [];
  const reg = (o, k, d) => { o.userData.key = k; o.userData.base = o.position.clone(); if (d) anim.push({ o, d: d.clone ? d : new THREE.Vector3(...d) }); };

  const glass = (c, op) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.04, metalness: 0, transparent: true, opacity: op, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const solid = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

  // ----- 握柄 -----
  const groupOff = { P1: [75, 0, 0], P2: [25, 0, 0], P3: [-20, 0, 0], P4: [-70, 0, 0], P5: [-150, 0, 0] };
  const lift = { P2v: 14, P5w: 20, P4w: 16 };
  const cureParts = [];
  let handleProto = null;
  function keyOf(n) {
    if (n.startsWith('P2_M2_蓋板_Victus2')) return 'P2v';
    if (n.startsWith('P5_外窗')) return 'P5w';
    return n.slice(0, 2);
  }
  function buildHandle(root) {
    const items = [...root.children];
    items.forEach(o => {
      const k = keyOf(o.name), g = o.name.slice(0, 2);
      o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.userData.key = k; } });
      const d = new THREE.Vector3(...groupOff[g]);
      if (lift[k]) d.y += lift[k];
      if (o.name.startsWith('P5_壓框')) d.y += 26;
      if (o.name.startsWith('P5_矽膠墊圈')) d.y += 12;
      reg(o, k, d);
    });
    // 探頭內窗（handle.glb 沒有，依 P4 說明 15.6 × 9.2 × 0.5 補上）
    const iw = box(15.6, 0.5, 9.2, glass(0x8ff5d8, 0.55)); iw.position.set(-149, 4.4, 0);
    root.add(iw); reg(iw, 'P4w', [-70, 16, 0]);
    // 固化外罩附加件：定距墊塊（19.5 × 13.6、壁厚 0.8、高 4）與 451 nm 光錐示意
    const amber = new THREE.MeshPhysicalMaterial({ color: 0xd8902a, roughness: 0.35, transparent: true, opacity: 0.9 });
    const sp = new THREE.Group();
    [[19.5, 0.8, 0, 6.4], [19.5, 0.8, 0, -6.4], [0.8, 12, 9.35, 0], [0.8, 12, -9.35, 0]].forEach(([w, d, x, z]) => { const b = box(w, 4, d, amber); b.position.set(x, 0, z); b.userData.key = 'P6'; sp.add(b); });
    sp.position.set(-149, 8.2, 0);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(5, 1.5, 7, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x3b7bff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.set(-149, 6.8, 0); cone.userData.key = 'P6'; cone.userData.noPick = true;
    root.add(sp, cone); reg(sp, 'P6', [-150, 0, 0]); reg(cone, 'P6', [-150, 0, 0]);
    cureParts.push(sp, cone);
    G.handle.add(root);
    root.position.x = 40;
  }
  function setCover(v) {
    cureParts.forEach(o => o.visible = v === 'P6');
    G.handle.traverse(m => {
      if (!m.isMesh) return;
      if (m.userData.key === 'P5' || m.userData.key === 'P6') {
        if (m.userData.orig == null && m.material.color) m.userData.orig = m.material.color.getHex();
        if (/外罩框/.test(m.name)) m.material.color.setHex(v === 'P6' ? 0xd8902a : m.userData.orig);
        if (m.parent && !cureParts.includes(m.parent) && !cureParts.includes(m)) m.userData.key = v;
      }
    });
  }

  // ----- 充電座台 P8 -----
  function buildDock() {
    const pom = solid(0x3a4047, 0.75);
    const r = 11.6, xs = Math.sqrt(r * r - 1);
    const sh = new THREE.Shape();
    sh.moveTo(-28, -34); sh.lineTo(28, -34); sh.lineTo(28, -1); sh.lineTo(xs, -1);
    sh.absarc(0, 0, r, Math.atan2(-1, xs), Math.atan2(-1, -xs) - Math.PI * 2, true);
    sh.lineTo(-28, -1); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 252, bevelEnabled: true, bevelSize: 1.5, bevelThickness: 1.5, bevelSegments: 3, curveSegments: 48 });
    geo.rotateY(Math.PI / 2); geo.translate(-170, 0, 0);
    const body = new THREE.Mesh(geo, pom); reg(body, 'P8');
    const wall = box(10, 48, 56, pom); wall.position.set(87, -10, 0); reg(wall, 'P8');
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.5, 1.5, 12, 40), solid(0x9aa3ab, 0.3, 0.8)); ring.rotation.y = Math.PI / 2; ring.position.set(81.6, 0, 0); reg(ring, 'P8');
    const gold = solid(0xd4a73a, 0.25, 1);
    [[0, 0], [4.5, 0], [-4.5, 0]].forEach(([y]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 3, 12), gold); p.rotation.z = Math.PI / 2; p.position.set(81, y, 0); reg(p, 'P8'); G.dock.add(p); });
    const strip = box(20, 2, 1, new THREE.MeshStandardMaterial({ color: 0x1a2a22, emissive: 0x2bdc7a, emissiveIntensity: 1.2 })); strip.position.set(-60, -14, 28.6); reg(strip, 'P8');
    G.dock.add(body, wall, ring, strip);
    // Fibrance 光纖（實際 Ø0.23 mm，放大 3 倍畫）
    const fmat = new THREE.MeshStandardMaterial({ color: 0x8a5cff, emissive: 0x9b6bff, emissiveIntensity: 2.2 });
    const a = 55 * Math.PI / 180, rr = 11.5;
    [-1, 1].forEach(s => {
      const pts = [new THREE.Vector3(-160, -rr * Math.cos(a), s * rr * Math.sin(a)), new THREE.Vector3(72, -rr * Math.cos(a), s * rr * Math.sin(a)), new THREE.Vector3(76, -14, s * 6), new THREE.Vector3(62, -24, s * 2)];
      const f = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 200, 0.35, 8), fmat);
      reg(f, 'P8f', [0, 16, 0]); G.dock.add(f);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 232, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x8f6bff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.rotation.z = Math.PI / 2; glow.position.set(-44, -rr * Math.cos(a), s * rr * Math.sin(a)); glow.userData.noPick = true; reg(glow, 'P8f', [0, 16, 0]); G.dock.add(glow);
    });
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 6, 24), solid(0xb8bec4, 0.25, 0.9)); laser.rotation.z = Math.PI / 2; laser.position.set(66, -24, 0); reg(laser, 'P8l', [0, -26, 0]);
    const cpl = box(9, 6, 6, solid(0x22272c, 0.5)); cpl.position.set(57, -24, 0); reg(cpl, 'P8l', [0, -26, 0]);
    G.dock.add(laser, cpl);
    if (handleProto) {
      const h = handleProto.clone(true);
      h.traverse(o => { if (o.userData.key === 'P5' || o.userData.key === 'P6' || o.userData.key === 'P5w') o.visible = false; });
      h.position.set(0, 0, 0);
      h.children.forEach(o => { o.position.copy(o.userData.base || o.position); });
      reg(h, 'P1', [0, 52, 0]); h.userData.key = undefined; G.dock.add(h);
    }
  }

  // ----- 病患端螢幕 P10 -----
  let oled, crFilm, coverGlass;
  const tex = new THREE.TextureLoader().load('./screen.jpg', t => { t.colorSpace = THREE.SRGBColorSpace; });
  function buildScreen() {
    const W = 344, H = 194, step = [0, 1, 2, 3, 4, 5, 6, 7];
    const L = [];
    const add = (m, k, i) => { reg(m, k, [0, 0, 24 * i]); G.screen.add(m); L.push(m); };
    const shell = box(364, 214, 14, solid(0x3b3f45, 0.7)); shell.position.z = -10; add(shell, 'S_case', 0);
    const vesa = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 8, 32), solid(0x2a2e33, 0.6)); vesa.rotation.x = Math.PI / 2; vesa.position.z = -21; add(vesa, 'S_case', 0);
    const backL = box(350, 200, 2, solid(0x7c848c, 0.5, 0.6)); backL.position.z = -2; add(backL, 'S_back', 1);
    const lotus = box(W, H, 0.5, glass(0x7cf0a0, 0.42)); lotus.position.z = -0.6; add(lotus, 'S_lotus', 2);
    oled = box(W, H, 0.1, new THREE.MeshStandardMaterial({ color: 0x050607, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, roughness: 0.4 })); oled.position.z = -0.25; add(oled, 'S_oled', 3);
    const oca = box(W, H, 0.2, glass(0xffffff, 0.12)); oca.position.z = -0.1; add(oca, 'S_oca', 4);
    crFilm = box(W, H, 0.15, new THREE.MeshStandardMaterial({ color: 0xc4c8ce, metalness: 1, roughness: 0.06, transparent: true, opacity: 0.9 })); crFilm.position.z = 0; add(crFilm, 'S_cr', 5);
    coverGlass = box(360, 210, 1.1, glass(0xd6e6f2, 0.22)); coverGlass.position.z = 0.7; add(coverGlass, 'S_cover', 6);
    const bz = solid(0xefeae0, 0.55);
    [[364, 10, 0, 102], [364, 10, 0, -102], [10, 214, 177, 0], [10, 214, -177, 0]].forEach(([w, h, x, y]) => { const b = box(w, h, 5, bz); b.position.set(x, y, -1); add(b, 'S_case', 7); });
    G.screen.rotation.y = -0.18;
  }
  function setScreen(v) {
    const on = v === 'on';
    oled.material.emissiveIntensity = on ? 1 : 0;
    crFilm.material.opacity = on ? 0.38 : 0.9;
  }

  // ----- 拆解、顯示狀態、選取 -----
  let ex = 0;
  const applyExplode = t => anim.forEach(({ o, d }) => o.position.copy(o.userData.base).addScaledVector(d, t));
  function paint() {
    Object.values(G).forEach(g => g.traverse(m => {
      if (!m.isMesh || !m.material || m.userData.noPick) return;
      const mt = m.material, ud = m.userData;
      if (ud.o === undefined) { ud.o = mt.opacity; ud.t = mt.transparent; ud.dw = mt.depthWrite; ud.e = mt.emissive ? mt.emissive.getHex() : null; ud.ei = mt.emissiveIntensity; }
      const ghost = S.only && !isCorning(ud.key);
      mt.transparent = ghost || ud.t; mt.opacity = ghost ? 0.08 : ud.o; mt.depthWrite = ghost ? false : ud.dw;
      if (mt.emissive && ud.key !== 'S_oled' && ud.key !== 'P8f' && ud.key !== 'P8') {
        const hit = S.sel && (ud.key === S.sel || (PART[S.sel] && PART[S.sel].m && PART[ud.key] && PART[ud.key].m === PART[S.sel].m));
        mt.emissive.setHex(hit ? 0x2f6bff : ud.e); mt.emissiveIntensity = hit ? 0.6 : ud.ei;
        if (hit && ud.t) mt.opacity = Math.max(mt.opacity, 0.7);
      }
      mt.needsUpdate = true;
    }));
  }
  let coverNow = null, screenNow = null;
  function update() {
    if (coverNow !== S.cover && cureParts.length) { setCover(S.cover); coverNow = S.cover; }
    if (screenNow !== S.screen) { setScreen(S.screen); screenNow = S.screen; }
    paint();
  }
  const VIEW = { handle: [0.12, 0.55, 1], screen: [0.75, 0.32, 1], dock: [0.45, 0.7, 1] };
  function fit(s, t, asp) {
    applyExplode(t); G[s].updateMatrixWorld(true);
    const b = new THREE.Box3(); G[s].traverse(o => { if (o.isMesh && o.visible && !o.userData.noPick) b.expandByObject(o); });
    applyExplode(ex); G[s].updateMatrixWorld(true);
    if (b.isEmpty()) return null;
    const c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
    const vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * asp);
    return [c, r / Math.sin(Math.min(vf, hf) / 2) * (asp < 1 ? 1.02 : asp < 1.4 ? 0.98 : 0.78)];
  }
  function frameScene() {
    const f = fit(S.cur, Math.max(S.ex, 0.55), (fig.clientWidth || 800) / (fig.clientHeight || 420)); if (!f) return;
    controls.target.copy(f[0]); camera.position.copy(f[0]).addScaledVector(new THREE.Vector3(...VIEW[S.cur]).normalize(), f[1]); controls.update();
  }
  function sceneSwitch() { Object.entries(G).forEach(([k, g]) => g.visible = k === S.cur); frameScene(); }
  function meshesOf(k) { const a = []; G[S.cur].traverse(o => { if (o.isMesh && o.userData.key === k && o.visible) a.push(o); }); return a; }
  function centerOf(k, fx = 0, fy = 0) { const b = new THREE.Box3(); meshesOf(k).forEach(m => b.expandByObject(m)); if (b.isEmpty()) return null; const c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()); c.x += z.x * fx; c.y += z.y * fy; return c; }
  function hot(k, i, W = fig.clientWidth, H = fig.clientHeight) {
    const hs = HOTS[S.cur][i] || []; const c = centerOf(k, hs[4] || 0, hs[5] || 0); if (!c) return null;
    const p = c.project(camera); if (p.z > 1) return null;
    return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H];
  }
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(x, y) {
    ptr.set(x / fig.clientWidth * 2 - 1, -y / fig.clientHeight * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObject(G[S.cur], true).filter(h => { let o = h.object, vis = true; while (o) { if (!o.visible) vis = false; o = o.parent; } return vis && h.object.userData.key && !h.object.userData.noPick && (!S.only || isCorning(h.object.userData.key)); });
    const p = hits.slice(0, 3).find(h => isCorning(h.object.userData.key)) || hits[0];
    return p ? p.object.userData.key : null;
  }
  let fitted = 0;
  new ResizeObserver(() => { const w = fig.clientWidth, h = fig.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); if (Math.abs(w - fitted) > 40) { fitted = w; frameScene(); } }).observe(fig);
  let running = !params.has('bake');
  function loop() {
    if (!running) return;
    ex += reduce ? (S.ex - ex) : (S.ex - ex) * 0.12;
    applyExplode(ex); controls.update(); renderer.render(scene, camera); placeHots();
    requestAnimationFrame(loop);
  }

  // ----- 預先算圖（給沒有 WebGL 的瀏覽器用）：?bake 時由自測腳本呼叫 -----
  const BW = 960, BH = 600;
  const idMat = new Map();
  window.__bake = {
    shot(s, variant, t, az) {
      S.cur = s; if (s === 'handle') S.cover = variant; if (s === 'screen') S.screen = variant; S.sel = null; S.only = false;
      Object.entries(G).forEach(([k, g]) => g.visible = k === s); update();
      renderer.setSize(BW, BH, false); camera.aspect = BW / BH; camera.updateProjectionMatrix();
      const f = fit(s, Math.max(t, 0.5), BW / BH); f[1] *= ({ handle: 1.0, dock: 1.0, screen: 1.0 })[s];
      const d = new THREE.Vector3(...VIEW[s]).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), az);
      ex = t; applyExplode(t);
      controls.target.copy(f[0]); camera.position.copy(f[0]).addScaledVector(d, f[1]); camera.lookAt(f[0]); camera.updateMatrixWorld();
      renderer.render(scene, camera);
      const color = renderer.domElement.toDataURL('image/png');
      // 零件索引圖：每個零件一個純色（R 通道 = 索引 × 16），沒有光影
      const keys = SCENE_PARTS[s], saved = [];
      G[s].traverse(m => { if (!m.isMesh) return; saved.push([m, m.material, m.visible]);
        const i = keys.indexOf(m.userData.key);
        if (m.userData.noPick || i < 0) { m.visible = false; return; }
        if (!idMat.has(i)) { const mm = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide }); mm.color.setRGB((i + 1) * 16 / 255, 0, 0, THREE.LinearSRGBColorSpace); idMat.set(i, mm); }
        m.material = idMat.get(i); });
      const env = scene.environment, cs = renderer.outputColorSpace; scene.environment = null; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      renderer.setClearColor(0x000000, 1); renderer.render(scene, camera);
      const id = renderer.domElement.toDataURL('image/png');
      renderer.setClearColor(0x000000, 0); scene.environment = env; renderer.outputColorSpace = cs;
      saved.forEach(([m, mt, v]) => { m.material = mt; m.visible = v; });
      const hots = HOTS[s].map(([k], i) => { const p = hot(k, i, BW, BH); return p ? [+(p[0] / BW).toFixed(4), +(p[1] / BH).toFixed(4)] : null; });
      return { color, id, hots };
    },
  };

  buildScreen(); setScreen('off');
  fetch('./handle.json').then(async res => {
    const rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; loadEl.textContent = `正在載入 3D 模型… ${(got / 1048576).toFixed(1)} / 2.1 MB`; }
    const txt = new TextDecoder().decode(await new Blob(parts).arrayBuffer());
    new GLTFLoader().parse(txt, './', g => {
      buildHandle(g.scene); handleProto = g.scene; buildDock();
      loadEl.remove(); sceneSwitch(); update(); drawHots();
      window.__ready = true;
    }, err => { throw err; });
  }).catch(err => { loadEl.textContent = '3D 模型載入失敗，請重新整理頁面。'; console.error(err); });
  if (reduce) ex = S.ex;
  requestAnimationFrame(loop);
  return { scene: sceneSwitch, update, hot, pick };
}

// ================= 圖片版（瀏覽器沒有 WebGL 時）：預先算好的 16 個角度 × 3 段拆解 =================
function startImg() {
  const N = 16, COLS = 4, TW = 960, TH = 600, IW = 240, IH = 150, LV = [0, 0.5, 1];
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const ov = document.createElement('canvas'); ov.width = IW; ov.height = IH; const octx = ov.getContext('2d');
  fig.prepend(cv); fig.tabIndex = 0; $('#hint').textContent = '左右拖曳或方向鍵旋轉';
  const note = document.createElement('p'); note.className = 'imgnote'; note.textContent = '這台瀏覽器無法使用 WebGL，改用預先算好的 16 個角度：左右拖曳旋轉，滑桿分三段拆解。';
  fig.append(note);
  let k = 0, hots = null; const cache = new Map();
  const variant = () => S.cur === 'handle' ? S.cover : S.cur === 'screen' ? S.screen : 'x';
  const level = () => LV.reduce((a, b) => Math.abs(b - S.ex) < Math.abs(a - S.ex) ? b : a);
  const name = () => `${S.cur}_${variant()}_${level()}`;
  function get(n) {
    if (cache.has(n)) return cache.get(n);
    const e = { img: new Image(), idImg: new Image(), id: null, ok: 0 };
    const done = () => { if (++e.ok === 2) { const c = document.createElement('canvas'); c.width = e.idImg.width; c.height = e.idImg.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(e.idImg, 0, 0); e.id = x.getImageData(0, 0, c.width, c.height); draw(); } };
    e.img.onload = done; e.idImg.onload = done;
    e.img.onerror = e.idImg.onerror = () => { loadEl.textContent = '圖片載入失敗，請重新整理頁面。'; };
    e.img.src = `./imgs/${n}.webp`; e.idImg.src = `./imgs/${n}_id.png`;
    cache.set(n, e); return e;
  }
  let rect = [0, 0, 1, 1];
  function idAt(e, u, v) { // u,v 為 0–1 的畫面座標
    if (!e.id) return null;
    const x = Math.min(IW - 1, Math.max(0, Math.floor(u * IW))) + (k % COLS) * IW, y = Math.min(IH - 1, Math.max(0, Math.floor(v * IH))) + Math.floor(k / COLS) * IH;
    const r = e.id.data[(y * e.id.width + x) * 4];
    const i = Math.round(r / 16) - 1; return i >= 0 ? SCENE_PARTS[S.cur][i] || null : null;
  }
  function draw() {
    const w = fig.clientWidth, h = fig.clientHeight, dpr = Math.min(devicePixelRatio, 2);
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const e = get(name());
    if (!e.id) { if (loadEl.isConnected) loadEl.textContent = '正在載入預先算好的圖…'; return; }
    if (loadEl.isConnected) loadEl.remove();
    const s = Math.min(w / TW, h / TH), dw = TW * s, dh = TH * s, dx = (w - dw) / 2, dy = (h - dh) / 2; rect = [dx, dy, dw, dh];
    ctx.drawImage(e.img, (k % COLS) * TW, Math.floor(k / COLS) * TH, TW, TH, dx, dy, dw, dh);
    // 選取的零件疊橘色、「只看康寧」時把非康寧零件壓暗
    if (S.sel || S.only) {
      const od = octx.createImageData(IW, IH), ox = (k % COLS) * IW, oy = Math.floor(k / COLS) * IH;
      const same = key => key && (key === S.sel || (S.sel && PART[S.sel].m && PART[key] && PART[key].m === PART[S.sel].m));
      for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) {
        const r = e.id.data[((y + oy) * e.id.width + x + ox) * 4], i = Math.round(r / 16) - 1, key = i >= 0 ? SCENE_PARTS[S.cur][i] : null, o = (y * IW + x) * 4;
        if (same(key)) { od.data[o] = 47; od.data[o + 1] = 107; od.data[o + 2] = 255; od.data[o + 3] = 120; }
        else if (S.only && key && !isCorning(key)) { od.data[o] = 247; od.data[o + 1] = 249; od.data[o + 2] = 252; od.data[o + 3] = 225; }
      }
      octx.putImageData(od, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(ov, dx, dy, dw, dh);
    }
    hots = (HOTDATA[name()] || [])[k] || null;
    placeHots();
  }
  let HOTDATA = {};
  fetch('./imgs/hots.json').then(r => r.json()).then(j => { HOTDATA = j; draw(); }).catch(() => {});
  // 旋轉：拖曳或方向鍵
  let drag = null;
  fig.addEventListener('pointerdown', e => { if (e.target.closest('.hot')) return; drag = [e.clientX, k]; fig.setPointerCapture(e.pointerId); });
  fig.addEventListener('pointermove', e => { if (!drag) return; const nk = ((drag[1] - Math.round((e.clientX - drag[0]) / 28)) % N + N) % N; if (nk !== k) { k = nk; draw(); } });
  fig.addEventListener('pointerup', () => { drag = null; });
  fig.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { k = (k + (e.key === 'ArrowLeft' ? 1 : N - 1)) % N; draw(); e.preventDefault(); } });
  new ResizeObserver(draw).observe(fig);
  // 先在背景把其他拆解段落載好
  setTimeout(() => SCENES.forEach(s => LV.forEach(l => get(`${s}_${s === 'handle' ? 'P5' : s === 'screen' ? 'off' : 'x'}_${l}`))), 1500);
  window.__ready = true;
  return {
    scene() { k = 0; draw(); },
    update: draw,
    hot(key, i) { const p = hots && hots[i]; return p ? [rect[0] + p[0] * rect[2], rect[1] + p[1] * rect[3]] : null; },
    pick(x, y) { const e = get(name()); const key = idAt(e, (x - rect[0]) / rect[2], (y - rect[1]) / rect[3]); return S.only && key && !isCorning(key) ? null : key; },
  };
}

view = hasGL ? startGL() : startImg();
drawHots(); go(location.hash.slice(1) || 'handle');
}

// Page logic and Chinese / English text.
'use strict';

const I18N = {
  zh: {
    title: '米粒慧眼 RiceSight · AI 白米逐粒判讀',
    sub: '拍一盤米，馬上得到品質報告',
    modelT: 'AI 狀態', mDown: p => `準備中… ${Math.round(p * 100)}%（第一次使用需下載約 21 MB）`,
    mInit: '準備中…', mReady: b => '✓ 已就緒，可以開始。照片不會上傳。', engine: b => `AI 引擎：${b}`, advT: '進階設定',
    mFail: e => `AI 無法啟動：${e}。請改用最新版 Chrome 或 Edge。`,
    c1: '選擇背光米粒樣品', sampleLbl: '範例樣品', or: '— 或試試範例樣品 —', uploadLbl: '① 背光照片（必填）',
    upload2Lbl: '② 正面照片（選填，同一盤米）',
    confLbl: 'AI 信心門檻：', analyse: '③ 開始判讀',
    sModel: '判讀中…AI 正在找出每一粒米（約 5–40 秒，依電腦速度）', sRules: '依規則分類中…',
    orderT: '判讀方式',
    order: '熱損害粒 → 被害粒 → 異型粒（細長：長寬比 &gt; 中位數＋3×MAD 且長度 ≥ 代表長度 1.10 倍；或整粒乳白＝糯米）→ 碎米（代表長度 ¼～¾）→ 白粉質粒（背光下 ≥ 50% 面積不透光）→ 完整白米。<br><br>標示圖上紅色像素＝白粉質區域（透光度 &lt; 0.70）。<br>比例以面積計算，與碾米廠 Excel 相同。',
    howT: '三個步驟',
    how: '① 把一盤米放進燈箱，拍一張<b>背光</b>照片（燈從下面照）；也可以再拍一張<b>正面</b>照片。<br>② 上傳照片，按 <b>開始判讀</b>。<br>③ 看結果：各類米的比例、彩色標示圖，按一下任何一粒米可看判定原因，並可下載 Excel 報表。<br><br>沒有照片？在左邊選一個<b>範例樣品</b>試試看。',
    capFront: '正面照（顏色：供人工檢查與下一版模型使用）', capBack: '背面照（AI 判讀用）',
    capOver: 'AI 結果 — 顏色＝最終分類，數字＝Excel 中的米粒編號', dl: '下載 Excel 報表', dlimg: '下載標示圖',
    none: '— 選擇範例樣品 —', split: { test: '測試', train: '訓練', valid: '驗證', unused: '未使用' },
    statN: '找到的米粒', statT: '判讀時間', statBad: '非完整米粒', statChalk: '白粉質面積（全部米粒）', statSample: '樣品',
    thClass: '分類', thAiN: 'AI 粒數', thAiP: 'AI 面積比例', thHN: '人工標註粒數', thHP: '人工面積比例',
    total: '米粒總數', chalkRow: '白粉質面積比例', tabVs: 'AI 結果 vs 人工標註（相同判讀規則）', tabOne: '各類結果',
    noteTrain: '注意：此樣品曾用於調整模型，一致性會偏高。請用「測試」樣品做公平比較。', noteTest: '此樣品從未用於訓練——公平的測試。',
    errPick: '請先上傳背光照片，或選一個範例樣品。', errFew: '找到的米粒少於 5 粒。這是背光照片嗎？',
    foot: '米粒慧眼 RiceSight · AI：YOLO11-seg（Ultralytics）· 在瀏覽器執行：ONNX Runtime Web、OpenCV.js、ExcelJS',
    cls: { 'Heat-damaged': '熱損害粒', 'Damaged': '被害粒', 'Odd-shaped': '異型粒', 'Broken': '碎米', 'Chalky': '白粉質粒', 'Whole white rice': '完整白米' },
  },
  en: {
    title: 'RiceSight · AI Rice Grain Inspection',
    sub: 'Photograph a dish of rice — get the quality report',
    modelT: 'AI status', mDown: p => `Getting ready… ${Math.round(p * 100)}% (about 21 MB, first time only)`,
    mInit: 'Getting ready…', mReady: b => '✓ Ready. Your photos are not uploaded.', engine: b => `AI engine: ${b}`, advT: 'Advanced settings',
    mFail: e => `The AI could not start: ${e}. Please use a recent Chrome or Edge.`,
    c1: 'Select a Backlit Rice Sample', sampleLbl: 'Sample dish', or: '— or try a sample dish —', uploadLbl: '① Back-lit photo (required)',
    upload2Lbl: '② Top-lit photo (optional, same dish)',
    confLbl: 'AI confidence threshold:', analyse: '③ Analyse',
    sModel: 'Analysing… the AI is finding every grain (about 5–40 s, depending on the computer)', sRules: 'Applying the grading rules…',
    orderT: 'How grading works',
    order: 'Heat-damaged → Damaged → Odd-shaped (slender: aspect &gt; median + 3×MAD and length ≥ 1.10× typical; or fully milky = glutinous) → Broken (¼–¾ of typical length) → Chalky (≥ 50% of grain area opaque in backlight) → Whole.<br><br>Red pixels on the overlay = chalky area (transmittance &lt; 0.70).<br>Percentages are by area, like the mill’s Excel.',
    howT: 'Three steps',
    how: '① Put a dish of rice in the light box and take a <b>back-lit</b> photo (light from below); you can also take a <b>top-lit</b> photo.<br>② Upload the photo and press <b>Analyse</b>.<br>③ See the result: the share of each rice class, a colour map (click any grain to see why), and a downloadable Excel report.<br><br>No photo? Choose a <b>sample dish</b> on the left to try it.',
    capFront: 'Front-lit photo (colour: for human check and the next model)', capBack: 'Back-lit photo (what the AI grades)',
    capOver: 'AI result — colour = final class, number = grain ID in the Excel', dl: 'Download Excel report', dlimg: 'Download overlay image',
    none: '— choose a sample dish —', split: { test: 'test', train: 'train', valid: 'valid', unused: 'unused' },
    statN: 'grains found', statT: 'analysis time', statBad: 'grains not whole', statChalk: 'chalky area (all grains)', statSample: 'sample',
    thClass: 'Class', thAiN: 'AI grains', thAiP: 'AI % area', thHN: 'Human-label grains', thHP: 'Human % area',
    total: 'Total grains', chalkRow: 'Chalky area share', tabVs: 'AI result vs hand-checked labels (same grading rules)', tabOne: 'Result by class',
    noteTrain: 'Note: this dish was used while tuning the model, so agreement here is optimistic. Use a “test” dish for a fair comparison.', noteTest: 'This dish was never used in training — a fair test.',
    errPick: 'Upload a back-lit photo first, or choose a sample dish.', errFew: 'Fewer than 5 grains found. Is this a BACKLIT dish photo?',
    foot: 'RiceSight · AI: YOLO11-seg (Ultralytics) · In-browser: ONNX Runtime Web, OpenCV.js, ExcelJS',
    cls: {},
  },
};

// Link options: ?lang=en|zh  ?sample=S09  ?run=1 (start the analysis as soon as the AI is ready)
const PARAMS = new URLSearchParams(location.search);
let LANG = PARAMS.get('lang') || localStorage.getItem('ricesight_lang') || 'zh';
if (!I18N[LANG]) LANG = 'zh';
let SAMPLES = [], LAST = null, VIEW = null, MODEL = { state: 'download', p: 0, backend: '', err: '' };
const $ = id => document.getElementById(id);
const tr = k => I18N[LANG][k];

function applyLang() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-Hant' : 'en';
  document.title = LANG === 'zh' ? '米粒慧眼 RiceSight' : 'RiceSight — AI Rice Grain Inspection';
  document.querySelectorAll('[data-t]').forEach(el => {
    const v = tr(el.dataset.t);
    if (el.dataset.html) el.innerHTML = v; else el.textContent = v;
  });
  $('lzh').classList.toggle('on', LANG === 'zh');
  $('len').classList.toggle('on', LANG === 'en');
  fillSamples(); showModel();
  if (VIEW) show(VIEW);
}
function setLang(l) { LANG = l; localStorage.setItem('ricesight_lang', l); applyLang(); }
$('lzh').onclick = () => setLang('zh');
$('len').onclick = () => setLang('en');

function showModel() {
  const m = MODEL;
  $('mstatus').textContent = m.state === 'download' ? tr('mDown')(m.p) : m.state === 'init' ? tr('mInit')
    : m.state === 'ready' ? tr('mReady')(m.backend) : tr('mFail')(m.err);
  $('mbar').style.width = (m.state === 'ready' ? 100 : Math.round(m.p * 100)) + '%';
  $('go').disabled = m.state !== 'ready';
  $('engine').textContent = m.state === 'ready' ? tr('engine')(m.backend) : '';
  $('mbar').parentElement.style.display = m.state === 'ready' ? 'none' : 'block';
}

function fillSamples() {
  const keep = $('sample').value;
  $('sample').innerHTML = `<option value="">${tr('none')}</option>` + SAMPLES.map(s =>
    `<option value="${s.code}">${s.code} (${s.name_zh}) · ${tr('split')[s.split] || s.split}</option>`).join('');
  if (keep) $('sample').value = keep;
}

$('conf').oninput = () => $('confv').textContent = (+$('conf').value).toFixed(2);
$('file').onchange = () => { if ($('file').files.length) $('sample').value = ''; };
$('file2').onchange = () => { if ($('file2').files.length) $('sample').value = ''; };
$('sample').onchange = () => { if ($('sample').value) { $('file').value = ''; $('file2').value = ''; } };

$('go').onclick = async () => {
  $('err').textContent = '';
  const conf = +$('conf').value;
  let src, sample = null, name, frontSrc = null;
  if ($('file').files.length) {
    const f = $('file').files[0];
    src = URL.createObjectURL(f);
    name = 'RiceSight_' + (f.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 40) || 'upload');
    if ($('file2').files.length) frontSrc = URL.createObjectURL($('file2').files[0]);
  } else if ($('sample').value) {
    sample = SAMPLES.find(s => s.code === $('sample').value);
    src = sample.back; name = 'RiceSight_' + sample.code;
  } else { $('err').textContent = tr('errPick'); return; }
  $('go').disabled = true; $('spin').style.display = 'block'; $('spin').textContent = tr('sModel');
  await new Promise(r => setTimeout(r, 30));
  try {
    const img = await loadImage(src);
    const res = await analyseImage(img, conf, step => { $('spin').textContent = step === 'rules' ? tr('sRules') : tr('sModel'); });
    freeResult(LAST);
    LAST = res;
    VIEW = { res, sample, name, backSrc: src, frontSrc };
    resetInspect();
    show(VIEW); scrollToResult();
  } catch (e) {
    console.error(e);
    $('err').textContent = e.message === 'few' ? tr('errFew') : e.message;
  } finally { $('go').disabled = MODEL.state !== 'ready'; $('spin').style.display = 'none'; }
};

/* Results card: photos first, then the numbers together with the table and chart */
(function () {
  const st = document.createElement('style');
  st.textContent = '#tabtitle + .stats{margin:0 0 16px} #tabtitle + .stats .stat{flex:1 1 120px;background:#F6F2E8}' +
    '@media(max-width:900px){main{grid-template-columns:minmax(0,1fr)}} @media(max-width:600px){main{padding:16px 12px} #tab{font-size:12px} #tab th{white-space:normal} #tab th,#tab td{padding:6px 5px}}';
  document.head.appendChild(st);
  $('tabtitle').after($('stats'));
})();
async function scrollToResult() {          // after an analysis: bring the AI picture into view once the photos have loaded
  await Promise.race([
    Promise.all(['front', 'orig'].map(id => $(id).src ? $(id).decode().catch(() => {}) : 0)),
    new Promise(r => setTimeout(r, 1500))]);
  $('overwrap').scrollIntoView({ behavior: document.hidden ? 'auto' : 'smooth', block: 'start' });
}

function show(v) {
  const d = v.res, s = v.sample, h = s ? s.human : null;
  const cn = c => tr('cls')[c] || c;
  $('intro').style.display = 'none'; $('results').style.display = 'block';
  const bad = d.classes.filter(c => c.cls !== 'Whole white rice').reduce((a, c) => a + c.n, 0);
  $('stats').innerHTML = [
    [d.n, tr('statN')], [d.seconds + ' s', tr('statT')], [bad, tr('statBad')]
  ].map(([b, x]) => `<div class="stat"><b>${b}</b><span>${x}</span></div>`).join('') +
  (s ? `<div class="stat"><b>${s.code}</b><span>${tr('statSample')} · <span class="badge ${s.split}">${tr('split')[s.split]}</span></span></div>` : '');
  $('orig').src = v.backSrc;
  const frontSrc = s ? s.front : v.frontSrc;
  $('frontfig').style.display = frontSrc ? 'block' : 'none';
  if (frontSrc) $('front').src = frontSrc;
  renderInspect(v);
  let head = `<tr><th>${tr('thClass')}</th><th>${tr('thAiN')}</th><th>${tr('thAiP')}</th>` + (h ? `<th>${tr('thHN')}</th><th>${tr('thHP')}</th>` : '') + '</tr>';
  let body = d.classes.map((c, i) => `<tr><td><span class="sw" style="background:${c.color}"></span>${cn(c.cls)}</td><td>${c.n}</td><td>${c.pct.toFixed(2)}%</td>` +
    (h ? `<td>${h.classes[i].n}</td><td>${h.classes[i].pct.toFixed(2)}%</td>` : '') + '</tr>').join('');
  body += `<tr><td><b>${tr('total')}</b></td><td><b>${d.n}</b></td><td></td>` + (h ? `<td><b>${h.n}</b></td><td></td>` : '') + '</tr>';
  $('tab').innerHTML = head + body;
  $('tabtitle').textContent = h ? tr('tabVs') : tr('tabOne');
  $('note').textContent = s ? (s.split === 'test' ? tr('noteTest') : tr('noteTrain')) : '';
  $('dl').onclick = async () => {
    const blob = await buildExcel(d, v.name.replace('RiceSight_', ''), LANG);
    download(blob, `${v.name}_${LANG === 'zh' ? '逐粒統計' : 'grain_statistics'}.xlsx`);
  };
  $('dlimg').onclick = () => exportOverlay(d).toBlob(b => download(b, `${v.name}_overlay.png`), 'image/png');
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

applyLang();
const samplesReady = fetch('samples/samples.json?v=12', { cache: 'no-cache' }).then(r => r.json()).then(list => {
  SAMPLES = list; fillSamples();
  const want = PARAMS.get('sample'), t = list.find(s => s.code === want);
  if (t) $('sample').value = t.code;
});
loadModel((state, p) => { MODEL.state = state; MODEL.p = p; showModel(); })
  .then(async b => {
    MODEL.state = 'ready'; MODEL.backend = b; showModel();
    await samplesReady;
    if (PARAMS.get('run') === '1') { await $('go').onclick(); document.body.dataset.done = '1'; }
  })
  .catch(e => { console.error(e); MODEL.state = 'fail'; MODEL.err = e.message; showModel(); });

// Excel report in the browser — same layout, colours and formulas as 工具/make_report.py build()
// (00_Settings, 01_Grains, 02_Chalky_Regions, 03_Summary). Uses ExcelJS.
'use strict';

const XL_EN = {
  '00_參數設定': '00_Settings', '01_逐粒資料': '01_Grains', '02_白粉質區域': '02_Chalky_Regions', '03_統計摘要': '03_Summary',
  '參數名稱': 'Parameter', '數值': 'Value', '單位': 'Unit', '說明': 'Notes',
  '白粉質粒門檻（白粉質面積比例）': 'Chalky-grain threshold (chalky area share)',
  '尚未定案；白粉質面積 ÷ 整粒面積 ≥ 此值即認定為白粉質粒': 'Not final; chalky area ÷ grain area ≥ this value → chalky grain',
  '碎米最大比例': 'Broken max fraction', '碎米上限：長度 ≤ 完整粒代表長度 × 此值（3/4）': 'Broken upper limit: length ≤ representative length × this value (3/4)',
  '異型粒 MAD 倍數': 'Odd-shape MAD multiple', '長寬比高於中位數超過 此值 × MAD → 異型粒（只看細長側）': 'Aspect ratio above median by more than this × MAD → odd-shaped (slender side only)',
  '完整粒代表長度（程式量測）': 'Representative whole-grain length (measured)', '整盤 rice 長度的核密度眾數': 'Kernel-density mode of all rice lengths in the dish',
  '長寬比中位數（程式量測）': 'Aspect-ratio median (measured)', '非碎米的長寬比中位數': 'Median aspect ratio of non-broken grains',
  '長寬比 MAD（程式量測）': 'Aspect-ratio MAD (measured)', '中位數絕對離差 × 1.4826': 'Median absolute deviation × 1.4826',
  '白粉質透光度切點（計算用）': 'Chalky transmittance cut (record only)',
  '僅供紀錄；白粉質面積已由程式依此切點算好，改這格不會重算面積': 'Record only; chalky areas were computed with this cut, changing it does not recompute them',
  '糯米門檻（內部白粉質覆蓋率）': 'Glutinous threshold (inner chalky cover)',
  '完整粒的白粉質面積 ÷ 內部面積（去掉外圈 2px）≥ 此值 → 糯米（整粒乳白）': 'Whole grain: chalky area ÷ inner area (minus 2 px rim) ≥ this → glutinous (fully milky)',
  '樣品類型': 'Sample type', '填「一般米」時，糯米算異型粒；填其他值則不套用糯米規則': '"Ordinary rice": glutinous grains count as odd-shaped; any other value disables the glutinous rule',
  '異型粒長度倍數': 'Odd-shape length multiple',
  '長寬比過門檻的米，長度還要 ≥ 代表長度 × 此值才算異型（長度差不多只是變窄 → 不飽滿米）': 'A grain over the aspect threshold must also be ≥ representative length × this to be odd-shaped (same length but narrower → under-filled grain)',
  '碎米最小比例': 'Broken min fraction', '碎米下限：長度 ≥ 完整粒代表長度 × 此值（1/4）': 'Broken lower limit: length ≥ representative length × this value (1/4)',
  '比例': 'ratio', '倍': '×', '像素': 'px',
  '只需修改數值欄（藍色格），其他分頁自動更新': 'Only edit the blue cells; all other sheets update automatically',
  '面積單位為像素；尚未用尺標換算成 mm²，各類「幾趴」為面積比例，不受單位影響。': 'Areas are in pixels (no scale bar yet, not mm²); percentages are area shares, so units do not matter.',
  '編號': 'ID', '來源': 'Source', '中心X': 'Centre X', '中心Y': 'Centre Y', '面積(px)': 'Area (px)', '長(px)': 'Length (px)',
  '寬(px)': 'Width (px)', '長寬比': 'Aspect ratio', '白粉質面積(px)': 'Chalky area (px)', '白粉質區塊數': 'Chalky regions',
  '白粉質比例': 'Chalky share', '碎米?': 'Broken?', '異型?': 'Odd-shaped?', '白粉質粒?': 'Chalky grain?', '最終分類': 'Final class',
  '內部面積(px)': 'Inner area (px)', '內部白粉質覆蓋率': 'Inner chalky cover', '異型原因': 'Odd-shape reason',
  '米粒編號': 'Grain ID', '區塊序號': 'Region #', '區塊面積(px)': 'Region area (px)', '該粒白粉質比例': 'Grain chalky share',
  '合計': 'Total', '類別': 'Class', '粒數': 'Grains', '面積和(px)': 'Area sum (px)', '佔全部米面積': 'Share of all rice area',
  '熱損害粒': 'Heat-damaged', '被害粒': 'Damaged', '異型粒': 'Odd-shaped', '碎米': 'Broken', '白粉質粒': 'Chalky', '完整白米': 'Whole white rice',
  '所有米合計': 'All rice total', '各類面積與比例': 'Area and share per class', '白粉質': 'Chalkiness', '粒型': 'Grain shape',
  '白粉質區域面積總和（所有米粒）': 'Total chalky area (all grains)', '有白粉質的米粒數（比例 > 0）': 'Grains with any chalk (share > 0)',
  '完整粒代表長度(px)': 'Representative whole length (px)', '碎米長度門檻(px)': 'Broken length limit (px)',
  '平均長寬比（rice）': 'Mean aspect ratio (rice)', '異型粒中：長寬比 / 糯米': 'Odd-shaped: by aspect / glutinous',
  '註：白粉質粒門檻在 00_參數設定 B4，目前為暫定值；修改後本頁自動更新。': 'Note: the chalky-grain threshold is 00_Settings B4 (provisional); this sheet updates when it changes.',
  '是': 'Yes', '否': 'No', '一般米': 'Ordinary rice', '糯米': 'Glutinous', '熱損': 'Heat damaged', '被害': 'Damaged area',
};
const SRC_ZH = { 'rice': 'rice', 'Damaged area': '被害', 'Heat damaged': '熱損' };

async function buildExcel(res, name, lang) {
  const t = s => (lang === 'zh' ? s : (XL_EN[s] || s));
  const q = s => '"' + t(s) + '"';
  const S0 = t('00_參數設定'), S1 = t('01_逐粒資料'), S2 = t('02_白粉質區域'), S3 = t('03_統計摘要');
  const pp = c => `'${S0}'!${c}`;
  const wb = new ExcelJS.Workbook();
  wb.calcProperties.fullCalcOnLoad = true;

  const fill = h => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + h } });
  const border = () => { const s = { style: 'thin', color: { argb: 'FF30363D' } }; return { top: s, left: s, bottom: s, right: s }; };
  const al = (h = 'left') => ({ horizontal: h, vertical: 'middle', wrapText: true });
  const val = v => (typeof v === 'string' && v.startsWith('=')) ? { formula: v.slice(1) } : v;
  const input = (ws, r, c, v, fmt) => { const x = ws.getCell(r, c); x.value = val(v); x.font = { color: { argb: 'FF0000FF' }, bold: true, size: 11, name: 'Arial' }; x.fill = fill('E8F4FD'); x.border = border(); x.alignment = al('center'); if (fmt) x.numFmt = fmt; return x; };
  const data = (ws, r, c, v, fmt, h = 'center') => { const x = ws.getCell(r, c); x.value = val(v); x.font = { color: { argb: 'FFC9D1D9' }, size: 10, name: 'Arial' }; x.border = border(); x.alignment = al(h); if (fmt) x.numFmt = fmt; return x; };
  const header = (ws, r, hs) => hs.forEach((h, i) => { const x = ws.getCell(r, i + 1); x.value = h; x.font = { color: { argb: 'FF3FB950' }, bold: true, size: 10, name: 'Arial' }; x.fill = fill('1A3A1A'); x.border = border(); x.alignment = al('center'); });
  const section = (ws, r, title, n) => { ws.mergeCells(r, 1, r, n); const x = ws.getCell(r, 1); x.value = '▌ ' + title; x.font = { color: { argb: 'FFD29922' }, bold: true, size: 10.5, name: 'Arial' }; x.fill = fill('1C2128'); x.alignment = al('left'); ws.getRow(r).height = 20; };
  const title = (ws, text, n) => { ws.mergeCells(1, 1, 1, n); const x = ws.getCell(1, 1); x.value = text; x.font = { color: { argb: 'FFFFFFFF' }, bold: true, size: 13, name: 'Arial' }; x.fill = fill('161B22'); x.alignment = al('center'); ws.getRow(1).height = 26; };
  const total = (ws, r, c, v, fmt) => { const x = ws.getCell(r, c); x.value = val(v); x.font = { color: { argb: 'FF3FB950' }, bold: true, size: 10, name: 'Arial' }; x.fill = fill('1A3A1A'); x.border = border(); x.alignment = al('center'); if (fmt) x.numFmt = fmt; };
  const dark = (ws, nr, nc) => { for (let r = 1; r <= nr; r++) for (let c = 1; c <= nc; c++) { const x = ws.getCell(r, c); if (!x.fill || !x.fill.fgColor) x.fill = fill('0D1117'); } };
  const widths = (ws, ws_) => ws_.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

  const rows = res.rows, st = res.stats;
  // ---------- 00 settings ----------
  let ws = wb.addWorksheet(S0);
  title(ws, lang === 'zh' ? `${name} 逐粒統計 — 參數設定` : `${name} grain-by-grain statistics — settings`, 4);
  header(ws, 3, ['參數名稱', '數值', '單位', '說明'].map(t));
  const params = [
    ['白粉質粒門檻（白粉質面積比例）', RS.CHALKY_GRAIN, '比例', '尚未定案；白粉質面積 ÷ 整粒面積 ≥ 此值即認定為白粉質粒', '0.00'],
    ['碎米最大比例', RS.BROKEN_MAX, '比例', '碎米上限：長度 ≤ 完整粒代表長度 × 此值（3/4）', '0.00'],
    ['異型粒 MAD 倍數', RS.ODD_K, '倍', '長寬比高於中位數超過 此值 × MAD → 異型粒（只看細長側）', '0.0'],
    ['完整粒代表長度（程式量測）', pyRound(st.fullLen, 2), '像素', '整盤 rice 長度的核密度眾數', '0.0'],
    ['長寬比中位數（程式量測）', pyRound(st.med, 3), '', '非碎米的長寬比中位數', '0.000'],
    ['長寬比 MAD（程式量測）', pyRound(st.mad, 4), '', '中位數絕對離差 × 1.4826', '0.0000'],
    ['白粉質透光度切點（計算用）', RS.T_CUT, 'T', '僅供紀錄；白粉質面積已由程式依此切點算好，改這格不會重算面積', '0.00'],
    ['糯米門檻（內部白粉質覆蓋率）', RS.GLUT, '比例', '完整粒的白粉質面積 ÷ 內部面積（去掉外圈 2px）≥ 此值 → 糯米（整粒乳白）', '0.00'],
    ['樣品類型', t('一般米'), '', '填「一般米」時，糯米算異型粒；填其他值則不套用糯米規則', null],
    ['異型粒長度倍數', RS.ODD_LEN, '倍', '長寬比過門檻的米，長度還要 ≥ 代表長度 × 此值才算異型（長度差不多只是變窄 → 不飽滿米）', '0.00'],
    ['碎米最小比例', RS.BROKEN_MIN, '比例', '碎米下限：長度 ≥ 完整粒代表長度 × 此值（1/4）', '0.00'],
  ];
  params.forEach(([p, v, u, n, f], i) => { const r = 4 + i; data(ws, r, 1, t(p), null, 'left'); input(ws, r, 2, v, f); data(ws, r, 3, u ? t(u) : u); data(ws, r, 4, t(n), null, 'left'); });
  ws.getCell(15, 1).value = t('只需修改數值欄（藍色格），其他分頁自動更新'); ws.getCell(15, 1).font = { color: { argb: 'FFD29922' }, bold: true, name: 'Arial' };
  ws.getCell(16, 1).value = t('面積單位為像素；尚未用尺標換算成 mm²，各類「幾趴」為面積比例，不受單位影響。'); ws.getCell(16, 1).font = { color: { argb: 'FF8B949E' }, name: 'Arial' };
  widths(ws, [lang === 'zh' ? 34 : 42, 14, 8, lang === 'zh' ? 70 : 95]);
  const [PB, PBR, PK, PL, PM, PMAD, PG, PT, PLEN, PBRMIN] = ['B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B11', 'B12', 'B13', 'B14'];
  dark(ws, 16, 4);

  // ---------- 01 grains ----------
  ws = wb.addWorksheet(S1, { views: [{ state: 'frozen', ySplit: 3 }] });
  const heads = ['編號', '來源', '中心X', '中心Y', '面積(px)', '長(px)', '寬(px)', '長寬比', '白粉質面積(px)', '白粉質區塊數', '白粉質比例',
    '碎米?', '異型?', '白粉質粒?', '最終分類', '內部面積(px)', '內部白粉質覆蓋率', '異型原因'].map(t);
  title(ws, lang === 'zh' ? `${name} 逐粒資料（判定順序：熱損 → 被害 → 異型（長寬比、糯米）→ 碎米 → 白粉質 → 完整）`
    : `${name} grains (judging order: heat-damaged → damaged → odd-shaped (aspect, glutinous) → broken → chalky → whole)`, heads.length);
  header(ws, 3, heads);
  const first = 4, Y = q('是'), N = q('否');
  rows.forEach((r, i) => {
    const R = first + i;
    const src = lang === 'zh' ? SRC_ZH[r.source] : t(SRC_ZH[r.source]);
    const vals = [r.id, src, r.cx, r.cy, r.area, r.length, r.width, r.aspect, r.chalky_area, r.regions.length];
    const fmts = [null, null, '0', '0', '0', '0.0', '0.0', '0.000', '0', '0'];
    vals.forEach((v, c) => data(ws, R, c + 1, v, fmts[c]));
    data(ws, R, 11, `=I${R}/E${R}`, '0.0%');
    data(ws, R, 12, `=IF(B${R}<>"rice","—",IF(AND(F${R}>=${pp(PBRMIN)}*${pp(PL)},F${R}<=${pp(PBR)}*${pp(PL)}),${Y},${N}))`);
    const oddA = `AND(H${R}-${pp(PM)}>${pp(PK)}*${pp(PMAD)},F${R}>=${pp(PLEN)}*${pp(PL)})`;
    const oddG = `AND(${pp(PT)}=${q('一般米')},Q${R}>=${pp(PG)})`;
    data(ws, R, 13, `=IF(B${R}<>"rice","—",IF(AND(L${R}=${N},OR(${oddA},${oddG})),${Y},${N}))`);
    data(ws, R, 14, `=IF(B${R}<>"rice","—",IF(AND(L${R}=${N},M${R}=${N},K${R}>=${pp(PB)}),${Y},${N}))`);
    data(ws, R, 15, `=IF(B${R}=${q('熱損')},${q('熱損害粒')},IF(B${R}=${q('被害')},${q('被害粒')},IF(M${R}=${Y},${q('異型粒')},` +
      `IF(L${R}=${Y},${q('碎米')},IF(N${R}=${Y},${q('白粉質粒')},${q('完整白米')})))))`);
    data(ws, R, 16, r.inner_area, '0');
    data(ws, R, 17, `=IF(P${R}=0,0,I${R}/P${R})`, '0.0%');
    data(ws, R, 18, `=IF(M${R}=${Y},IF(${oddA},${q('長寬比')},${q('糯米')}),"")`);
  });
  const last = first + rows.length - 1;
  widths(ws, lang === 'zh' ? [8, 7, 8, 8, 10, 8, 8, 9, 13, 11, 11, 7, 7, 10, 12, 11, 14, 9] : [8, 14, 9, 9, 10, 11, 10, 11, 14, 13, 12, 9, 12, 13, 17, 13, 16, 15]);
  dark(ws, last, heads.length);

  // ---------- 02 chalky regions ----------
  const ws2 = wb.addWorksheet(S2);
  title(ws2, lang === 'zh' ? `${name} 白粉質區域個別面積（每粒米內每一塊相連的白粉質）` : `${name} chalky regions (each connected chalky patch inside each grain)`, 4);
  header(ws2, 3, ['米粒編號', '區塊序號', '區塊面積(px)', '該粒白粉質比例'].map(t));
  let R = 4;
  for (const r of rows) {
    r.regions.slice().sort((a, b) => b - a).forEach((a, j) => {
      data(ws2, R, 1, r.id); data(ws2, R, 2, j + 1); data(ws2, R, 3, a, '0');
      data(ws2, R, 4, `=INDEX('${S1}'!K:K,MATCH(A${R},'${S1}'!A:A,0))`, '0.0%');
      R++;
    });
  }
  total(ws2, R, 1, t('合計')); total(ws2, R, 2, `=COUNT(B4:B${R - 1})`, '0'); total(ws2, R, 3, `=SUM(C4:C${R - 1})`, '0');
  widths(ws2, lang === 'zh' ? [11, 10, 14, 16] : [11, 11, 16, 19]);
  dark(ws2, R, 4);

  // ---------- 03 summary ----------
  const ws3 = wb.addWorksheet(S3);
  title(ws3, lang === 'zh' ? `${name} 品質統計摘要（以面積計）` : `${name} quality summary (by area)`, 4);
  const rng = col => `'${S1}'!$${col}$${first}:$${col}$${last}`;
  section(ws3, 3, t('各類面積與比例'), 4);
  header(ws3, 4, ['類別', '粒數', '面積和(px)', '佔全部米面積'].map(t));
  const cls = ['熱損害粒', '被害粒', '異型粒', '碎米', '白粉質粒', '完整白米'];
  const tr_ = 5 + cls.length;
  cls.forEach((c, i) => {
    const r = 5 + i;
    data(ws3, r, 1, t(c), null, 'left');
    data(ws3, r, 2, `=COUNTIF(${rng('O')},A${r})`, '0');
    data(ws3, r, 3, `=SUMIF(${rng('O')},A${r},${rng('E')})`, '0');
    data(ws3, r, 4, `=C${r}/$C$${tr_}`, '0.00%');
  });
  total(ws3, tr_, 1, t('所有米合計')); total(ws3, tr_, 2, `=SUM(B5:B${tr_ - 1})`, '0');
  total(ws3, tr_, 3, `=SUM(C5:C${tr_ - 1})`, '0'); total(ws3, tr_, 4, `=C${tr_}/C${tr_}`, '0.00%');
  R = tr_ + 2;
  section(ws3, R, t('白粉質'), 4);
  data(ws3, R + 1, 1, t('白粉質區域面積總和（所有米粒）'), null, 'left'); data(ws3, R + 1, 3, `=SUM(${rng('I')})`, '0'); data(ws3, R + 1, 4, `=C${R + 1}/$C$${tr_}`, '0.00%');
  data(ws3, R + 2, 1, t('有白粉質的米粒數（比例 > 0）'), null, 'left'); data(ws3, R + 2, 2, `=COUNTIF(${rng('K')},">0")`, '0');
  data(ws3, R + 3, 1, t('白粉質區塊數'), null, 'left'); data(ws3, R + 3, 2, `=SUM(${rng('J')})`, '0');
  R += 5;
  section(ws3, R, t('粒型'), 4);
  data(ws3, R + 1, 1, t('完整粒代表長度(px)'), null, 'left'); data(ws3, R + 1, 3, `=${pp(PL)}`, '0.0');
  data(ws3, R + 2, 1, t('碎米長度門檻(px)'), null, 'left'); data(ws3, R + 2, 3, `=${pp(PL)}*${pp(PBR)}`, '0.0');
  data(ws3, R + 3, 1, t('平均長寬比（rice）'), null, 'left'); data(ws3, R + 3, 3, `=AVERAGEIF(${rng('B')},"rice",${rng('H')})`, '0.000');
  data(ws3, R + 4, 1, t('異型粒中：長寬比 / 糯米'), null, 'left');
  data(ws3, R + 4, 2, `=COUNTIF(${rng('R')},${q('長寬比')})`, '0'); data(ws3, R + 4, 3, `=COUNTIF(${rng('R')},${q('糯米')})`, '0');
  data(ws3, R + 6, 1, t('註：白粉質粒門檻在 00_參數設定 B4，目前為暫定值；修改後本頁自動更新。'), null, 'left');
  ws3.mergeCells(R + 6, 1, R + 6, 4);
  widths(ws3, lang === 'zh' ? [32, 10, 14, 16] : [40, 10, 16, 22]);
  dark(ws3, R + 6, 4);

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

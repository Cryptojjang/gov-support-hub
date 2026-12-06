// 지원금 알리미 공통 매칭 규칙 (웹 화면과 매일 발송 스크립트가 같은 규칙을 쓴다)
// cond = { r: [지역], t: [관심 분야], w: [대상 가산], x: 1(교육·행사 제외), k: 키워드 }
function alimiMatch(items, cond, today) {
  const r = cond.r || [], t = cond.t || [], w = cond.w || [];
  const kw = (cond.k || '').trim().toLowerCase();
  const out = [];
  for (const it of items) {
    if (it.end && it.end < today) continue;
    const regs = it.regions || [];
    if (r.length && !regs.includes('전국') && !regs.some(x => r.includes(x))) continue;
    const tags = it.tags || [];
    if (t.length && !tags.some(x => t.includes(x))) continue;
    if (cond.x && (it.kind === '교육' || /교육생|설명회|교육 참가|세미나|박람회|네트워킹|포럼|간담회|결과 ?공고|선정 ?결과/.test(it.title || '') ||
        (tags.length && tags.every(x => x === '교육·컨설팅' || x === '행사·공모')))) continue;
    // 대상이 특정 집단(여성·청년)으로만 정해진 공고는 해당 대상을 고른 사람에게만
    if (tags.includes('여성') && !w.includes('여성') && /여성/.test(it.title || '')) continue;
    if (kw) {
      const hay = ((it.title || '') + ' ' + (it.summary || '') + ' ' + (it.target || '') + ' ' + (it.org || '')).toLowerCase();
      if (!kw.split(/\s+/).every(k => hay.includes(k))) continue;
    }
    let score = 0;
    for (const x of w) if (tags.includes(x)) score += 2;
    if (r.length && regs.some(x => r.includes(x))) score += 1;
    out.push({ it, score });
  }
  out.sort((a, b) => (b.score - a.score) || ((a.it.end || '9999') < (b.it.end || '9999') ? -1 : (a.it.end || '9999') > (b.it.end || '9999') ? 1 : 0));
  return out.map(o => o.it);
}
function alimiDday(end, today) {
  if (!end) return '상시';
  const d = Math.round((Date.parse(end) - Date.parse(today)) / 86400000);
  return d === 0 ? 'D-day' : 'D-' + d;
}
if (typeof module !== 'undefined') module.exports = { alimiMatch, alimiDday };

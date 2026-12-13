// 검색 노출용 정적 페이지 만들기 (update.mjs 다음에 실행)
// - p/<공고id>.html : 공고마다 글자로 된 페이지 (검색엔진이 읽을 수 있게)
// - p/index.html    : 현재 공고 전체 목록
// - sitemap.xml, robots.txt
// 화면 앱(index.html + assets/app.js)은 그대로 두고, 각 페이지에서 앱의 공고 상세(#/p/<id>)로 연결한다.
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://gov-support-hub-kr.vercel.app';
const ROOT = process.env.SEO_ROOT || process.cwd();
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/programs.json'), 'utf8'));
const items = (data.items || []).filter((x) => x && x.id && x.title);
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = (s) => String(s ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
const para = (s) => clean(s).split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n');
const safeId = (id) => String(id).replace(/[^\w-]/g, '_');
const period = (x) => x.periodText || (x.start && x.end ? `${x.start} ~ ${x.end}` : (x.end || '공고문 확인'));
const short = (s, n) => { const t = clean(s).replace(/\s+/g, ' '); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const isSafeUrl = (u) => /^https?:\/\//.test(String(u || ''));

const STYLE = `body{font-family:Pretendard,system-ui,-apple-system,"Malgun Gothic",sans-serif;max-width:760px;margin:0 auto;padding:20px 16px 60px;line-height:1.7;color:#1a1a1a}
a{color:#1849a9}h1{font-size:1.45rem;line-height:1.4;margin:.4em 0}h2{font-size:1.1rem;margin:1.6em 0 .4em;border-left:4px solid #1849a9;padding-left:8px}
.meta{background:#f4f7fc;border-radius:12px;padding:12px 14px}.meta div{margin:2px 0}.btns a{display:inline-block;margin:6px 6px 0 0;padding:10px 14px;border-radius:10px;background:#1849a9;color:#fff;text-decoration:none;font-weight:700}
.btns a.alt{background:#ffd43b;color:#111}.crumb{font-size:.9rem}.muted{color:#666;font-size:.9rem}ul.l{padding-left:18px}ul.l li{margin:6px 0}`;

function page({ title, desc, canonical, body, jsonld }) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:site_name" content="지원사업 모아보기">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>` : ''}
<style>${STYLE}</style>
</head>
<body>
${body}
<p class="muted" style="margin-top:2em">지원사업 모아보기는 기업마당(중소벤처기업부)과 K-Startup(창업진흥원)의 공개 공고를 매일 자동으로 모아 보여 줍니다. 공고 내용은 바뀔 수 있으니 신청 전 원문 공고를 꼭 확인하세요.</p>
</body>
</html>
`;
}

// 1) 공고별 페이지
const outDir = path.join(ROOT, 'p');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const x of items) {
  const id = safeId(x.id);
  const url = `${SITE}/p/${id}.html`;
  const org = x.org || x.agency || '';
  const desc = short(`${org ? org + ' · ' : ''}신청기간 ${period(x)}. ${x.target ? '대상: ' + x.target + '. ' : ''}${x.summary || ''}`, 155);
  const app = `${SITE}/#/p/${encodeURIComponent(x.id)}`;
  const docs = `${SITE}/#/docs?pid=${encodeURIComponent(x.id)}`;
  const sec = (h, v) => (clean(v) ? `<h2>${h}</h2>\n${para(v)}` : '');
  const body = `<p class="crumb"><a href="${SITE}/">지원사업 모아보기</a> › <a href="${SITE}/p/">전체 공고 목록</a>${x.cat ? ' › ' + esc(x.cat) : ''}</p>
<h1>${esc(x.title)}</h1>
<div class="meta">
${org ? `<div><b>주관·수행</b> ${esc(org)}${x.agency && x.agency !== org ? ' / ' + esc(x.agency) : ''}</div>` : ''}
<div><b>신청기간</b> ${esc(period(x))}</div>
${x.cat ? `<div><b>분야</b> ${esc(x.cat)}</div>` : ''}
${Array.isArray(x.regions) && x.regions.length ? `<div><b>지역</b> ${esc(x.regions.join(', '))}</div>` : ''}
${x.reg ? `<div><b>공고 등록일</b> ${esc(x.reg)}</div>` : ''}
</div>
<div class="btns"><a href="${esc(app)}">공고 자세히 보기·관심 저장</a><a class="alt" href="${esc(docs)}">이 공고로 신청 서류 초안 만들기</a></div>
${sec('사업 개요', x.summary)}
${sec('지원 대상', x.target)}
${sec('제외 대상', x.exclude)}
${sec('지원 내용', typeof x.support === 'string' ? x.support : '')}
${sec('신청 방법', x.howto)}
${sec('제출 서류', x.docs)}
${sec('문의처', x.contact)}
${isSafeUrl(x.url) ? `<h2>원문 공고</h2><p><a href="${esc(x.url)}" rel="nofollow noopener" target="_blank">${x.src === 'kstartup' ? 'K-Startup' : '기업마당'}에서 원문 공고 보기</a></p>` : ''}
<p><a href="https://jiwon-alimi.pages.dev/">🔔 내 조건에 맞는 새 지원사업, 매일 아침 알림 받기</a></p>`;
  const jsonld = { '@context': 'https://schema.org', '@type': 'WebPage', name: x.title, description: desc, url, inLanguage: 'ko', dateModified: data.updatedAt || today };
  fs.writeFileSync(path.join(outDir, `${id}.html`), page({ title: `${x.title} | 지원사업 모아보기`, desc, canonical: url, body, jsonld }));
}

// 2) 전체 목록 (분야별)
const byCat = {};
for (const x of items) (byCat[x.cat || '기타'] ||= []).push(x);
const cats = Object.keys(byCat).sort((a, b) => byCat[b].length - byCat[a].length);
const listBody = `<p class="crumb"><a href="${SITE}/">지원사업 모아보기</a> › 전체 공고 목록</p>
<h1>지금 신청할 수 있는 정부·지자체 지원사업 ${items.length}건</h1>
<p>소상공인, 예비창업자, 창업 초기 기업이 지금 신청할 수 있는 지원사업 공고입니다. ${esc(data.updatedAtKST || today)} 기준으로 매일 자동 갱신됩니다.</p>
<div class="btns"><a href="${SITE}/#/match">내 조건으로 맞춤 찾기</a><a class="alt" href="https://jiwon-alimi.pages.dev/">🔔 매일 아침 맞춤 알림 받기</a></div>
${cats.map((c) => `<h2>${esc(c)} (${byCat[c].length})</h2>\n<ul class="l">\n${byCat[c].sort((a, b) => String(a.end).localeCompare(String(b.end))).map((x) => `<li><a href="${SITE}/p/${safeId(x.id)}.html">${esc(x.title)}</a> <span class="muted">${esc(x.org || x.agency || '')} · ${esc(period(x))}</span></li>`).join('\n')}\n</ul>`).join('\n')}`;
fs.writeFileSync(path.join(outDir, 'index.html'), page({ title: `지금 신청 가능한 정부지원사업 ${items.length}건 전체 목록 | 지원사업 모아보기`, desc: `소상공인·예비창업자·창업기업이 지금 신청할 수 있는 정부·지자체 지원사업 ${items.length}건을 분야별로 정리했습니다. 매일 자동 갱신.`, canonical: `${SITE}/p/`, body: listBody }));

// 3) sitemap.xml, robots.txt
const urls = [`${SITE}/`, `${SITE}/p/`, ...items.map((x) => `${SITE}/p/${safeId(x.id)}.html`)];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`seo: 공고 페이지 ${items.length}개, sitemap ${urls.length}개 주소`);

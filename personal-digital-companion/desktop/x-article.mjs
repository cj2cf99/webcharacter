// X 长文与媒体归档（纯 Node 工具 + Electron 隐藏窗页面抓取器）。
import {randomBytes} from 'node:crypto';

export const DEFAULT_REPLIES=2;
export const MIN_REPLIES=0;
export const MAX_REPLIES=10;
export const ARTICLE_LIMIT_MS=3*60_000;

export function validateReplies(raw){
  if(raw===undefined||raw===null||raw==='')return DEFAULT_REPLIES;
  const text=String(raw).trim();
  if(!/^\d+$/.test(text))throw Error(`回复数必须是 ${MIN_REPLIES}～${MAX_REPLIES} 的整数`);
  const n=Number(text);
  if(!Number.isInteger(n)||n<MIN_REPLIES||n>MAX_REPLIES)throw Error(`回复数必须在 ${MIN_REPLIES}～${MAX_REPLIES} 之间`);
  return n;
}

export function formatJstIso(input=Date.now()){
  const ms=input instanceof Date?input.getTime():typeof input==='number'?input:Date.parse(String(input));
  if(!Number.isFinite(ms))return '';
  const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(ms);
  return parts.replace(' ','T')+'+09:00';
}

export function normalizeImageUrl(raw){
  try{
    const url=new URL(String(raw??'').trim());
    if(!/^https?:$/.test(url.protocol))return '';
    if(url.hostname==='pbs.twimg.com'&&url.pathname.startsWith('/media/')){
      url.searchParams.set('name','orig');
    }
    return url.href;
  }catch{return '';}
}

async function resolveOneTco(shortUrl,fetcher,signal){
  let current=shortUrl;
  for(let hop=0;hop<3;hop++){
    if(signal?.aborted)break;
    let res;
    try{
      const reqSig=signal?AbortSignal.any([signal,AbortSignal.timeout(6000)]):AbortSignal.timeout(6000);
      res=await fetcher(current,{method:'HEAD',redirect:'manual',signal:reqSig});
      if(res.status===405&&!signal?.aborted){
        const reqSig2=signal?AbortSignal.any([signal,AbortSignal.timeout(6000)]):AbortSignal.timeout(6000);
        res=await fetcher(current,{method:'GET',redirect:'manual',signal:reqSig2});
      }
    }catch{break;}
    const location=res.headers?.get?.('location');
    if(res.status>=300&&res.status<400&&location){
      try{
        const next=new URL(location,current).href;
        current=next;
        if(!/^https?:\/\/t\.co\//i.test(next))return next;
      }catch{break;}
    }else{
      if(res.url&&!/^https?:\/\/t\.co\//i.test(res.url))return res.url;
      break;
    }
  }
  return current;
}

export async function resolveTcoLinks(text,links={},fetcher=fetch,signal){
  const source=String(text??'');
  const matches=source.match(/https?:\/\/t\.co\/[A-Za-z0-9]+/g);
  if(!matches?.length)return source;
  const resolved=new Map();
  for(const short of new Set(matches)){
    if(signal?.aborted)break;
    const mapped=links?.[short];
    if(mapped&&/^https?:\/\/\S+$/i.test(mapped)&&!/^https?:\/\/t\.co\//i.test(mapped)&&!mapped.includes('…')&&!mapped.endsWith('...')){
      resolved.set(short,mapped);continue;
    }
    resolved.set(short,await resolveOneTco(short,fetcher,signal));
  }
  return source.replace(/https?:\/\/t\.co\/[A-Za-z0-9]+/g,match=>resolved.get(match)??match);
}

const yamlScalar=value=>JSON.stringify(value??'');
function yamlList(lines,key,values){
  if(!values?.length){lines.push(`${key}: []`);return;}
  lines.push(`${key}:`);
  for(const item of values)lines.push(`  - ${yamlScalar(item)}`);
}
function renderQuote(quote){
  if(!quote)return '';
  const head=`> 引用 ${quote.author||'@unknown'}${quote.url?` ([原链](${quote.url}))`:''}`;
  const body=String(quote.text||'').split(/\r?\n/).map(line=>'> '+line).join('\n');
  return [head,body].filter(Boolean).join('\n');
}

export function renderArticleMarkdown(doc){
  const lines=['---',
    `id: ${yamlScalar(doc.id)}`,
    `type: ${yamlScalar(doc.type||'tweet')}`,
    `title: ${yamlScalar(doc.title||'')}`,
    `author: ${yamlScalar(doc.author||'')}`,
    `url: ${yamlScalar(doc.url||'')}`,
    `published_at: ${yamlScalar(doc.publishedAt||'')}`,
    `saved_at: ${yamlScalar(doc.savedAt||'')}`,
    `replies_limit: ${Number(doc.repliesLimit??DEFAULT_REPLIES)}`,
    `replies_collected: ${Number(doc.repliesCollected??0)}`];
  yamlList(lines,'media',doc.media??[]);
  yamlList(lines,'failed_media',(doc.failedMedia??[]).map(f=>`${f.url} (${f.error})`));
  lines.push('---','');

  const blocks=[`# ${doc.title||doc.author||'X 长文归档'}`];
  const metaLine=[doc.author,doc.publishedAt?`发布：${doc.publishedAt}`:'',doc.url?`[原帖](${doc.url})`:''].filter(Boolean).join(' · ');
  if(metaLine)blocks.push(metaLine);
  if(doc.text)blocks.push(doc.text);
  if(doc.quote)blocks.push(renderQuote(doc.quote));

  if(doc.replies?.length){
    blocks.push('## 回复');
    doc.replies.forEach((reply,index)=>{
      const parts=[`### ${index+1}. ${reply.author||'@unknown'}`+(reply.publishedAt?` · ${reply.publishedAt}`:'')];
      if(reply.text)parts.push(reply.text);
      if(reply.quote)parts.push(renderQuote(reply.quote));
      blocks.push(parts.join('\n\n'));
    });
  }
  if(doc.failedMedia?.length){
    blocks.push('## 未下载媒体\n'+doc.failedMedia.map(f=>`- ${f.url}（${f.error}）`).join('\n'));
  }
  return lines.join('\n')+'\n'+blocks.filter(Boolean).join('\n\n')+'\n';
}

const ARTICLE_TAGS=new Set(['a','b','blockquote','br','code','div','em','figcaption','figure','h1','h2','h3','h4','h5','h6','hr',
  'i','li','ol','p','pre','s','strong','table','tbody','td','th','thead','tr','u','ul']);
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const safeWebLink=value=>/^https?:\/\/[^\s]+$/i.test(value??'')?escapeHtml(value):'';
function articleLink(url,label){
  const href=safeWebLink(url);
  return href?`<a href="${href}" rel="noreferrer">${escapeHtml(label)}</a>`:escapeHtml(label);
}
function articleMedia(media){
  if(!/^[0-9]+\.[a-z0-9]+$/i.test(media.file))return '';
  const src='./'+media.file;
  if(media.type==='video')return `<figure><video src="${src}" controls playsinline preload="none"></video><figcaption><a href="${src}">打开视频文件</a></figcaption></figure>`;
  return `<img src="${src}" alt="${escapeHtml(media.alt||'文章配图')}" loading="lazy">`;
}
function articleContent(post){
  const local=post.localMedia??[],inline=new Set();
  function render(node){
    if(typeof node==='string')return escapeHtml(node);
    if(Array.isArray(node))return node.map(render).join('');
    if(node?.media){
      const items=local.filter(item=>item.url===node.media);
      for(const item of items)inline.add(item.file);
      return items.length?items.map(articleMedia).join(''):'<span class="missing">此处媒体未能保存</span>';
    }
    if(!ARTICLE_TAGS.has(node?.tag))return '';
    const children=render(node.children??[]);
    if(node.tag==='a'){
      const href=safeWebLink(node.href);
      return href?`<a href="${href}" rel="noreferrer">${children}</a>`:children;
    }
    if(node.tag==='br'||node.tag==='hr')return `<${node.tag}>`;
    return `<${node.tag}>${children}</${node.tag}>`;
  }
  const rich=render(post.body??[]).trim();
  const text=post.text?`<div class="plain">${escapeHtml(post.text)}</div>`:'';
  return (rich||text)+local.filter(item=>!inline.has(item.file)).map(articleMedia).join('');
}

export function renderArticleHtml(doc){
  const title=doc.title||doc.author||'X 文章归档';
  const meta=post=>[escapeHtml(post.author),escapeHtml(post.publishedAt?.replace('T',' ').replace('+09:00',' JST')),
    post.url?articleLink(post.url,'查看原帖'):''].filter(Boolean).join(' · ');
  const quote=post=>post?`<aside><p class="meta">引用 · ${meta(post)}</p>${articleContent(post)}</aside>`:'';
  const replies=(doc.replies??[]).map(reply=>`<section class="reply"><p class="meta">${meta(reply)}</p>${articleContent(reply)}${quote(reply.quote)}</section>`).join('');
  const missing=(doc.failedMedia??[]).map(item=>`<li>${articleLink(item.url,item.url)} · ${escapeHtml(item.error)}</li>`).join('');
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src file:; media-src file:; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer"><title>${escapeHtml(title)}</title>
<style>
  :root{color-scheme:light dark;--paper:#f6f3ed;--surface:#fffefa;--ink:#232523;--muted:#636760;--line:#deded3;--accent:#2c685b}
  @media(prefers-color-scheme:dark){:root{--paper:#171b19;--surface:#202622;--ink:#e9eae3;--muted:#b3bdb2;--line:#414b43;--accent:#8fd1ba}}
  *{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.75 system-ui,"Microsoft YaHei",sans-serif;overflow-wrap:anywhere}
  main{max-width:54rem;margin:clamp(0rem,4vw,3rem) auto;padding:clamp(1.25rem,5vw,3.75rem);background:var(--surface)}
  header{border-top:4px solid var(--accent);border-bottom:1px solid var(--line);padding:1rem 0 1.35rem;margin-bottom:1.6rem}
  h1,h2,h3,h4{line-height:1.28}h1{font-size:clamp(1.8rem,5vw,3.15rem);margin:.3em 0 .45em;letter-spacing:-.025em}
  p,ul,ol,figure,.plain{margin:0 0 1rem}.plain{white-space:pre-wrap}.meta,figcaption,.missing{font-size:.88rem;color:var(--muted);margin:0}
  a{color:var(--accent);text-underline-offset:.18em}img,video{display:block;max-width:100%;height:auto;margin:1.25rem auto;border-radius:.45rem}
  figure img,figure video{margin-bottom:.35rem}figcaption{text-align:center}aside,blockquote{margin:1.25rem 0;padding:.8rem 1rem;border-left:3px solid var(--accent);background:var(--paper)}
  .reply,details{border-top:1px solid var(--line);padding:1rem 0}.reply .meta,aside .meta{margin-bottom:.45rem}
  pre{overflow:auto;padding:.8rem;background:var(--paper)}td,th{padding:.25em .5em;border-bottom:1px solid var(--line)}
  @media print{main{margin:0;padding:0}body,main{background:white;color:black}img,figure,aside{break-inside:avoid}}
</style></head><body><main>
<header><h1>${escapeHtml(title)}</h1><p class="meta">${meta(doc)}</p></header>
<article>${articleContent(doc)}${quote(doc.quote)}</article>
${replies?`<section aria-label="回复"><h2>回复</h2>${replies}</section>`:''}
${missing?`<details><summary>未保存的媒体</summary><ul>${missing}</ul></details>`:''}
</main></body></html>`;
}

// 轻量读取 article.md 头部 frontmatter，供目录同步重建索引（不依赖第三方 YAML 库）。
export function parseArticleFrontmatter(markdown){
  const match=/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(String(markdown??'').replace(/^\uFEFF/,''));
  if(!match)return null;
  const out={};let listKey='';
  const unquote=raw=>{
    const s=raw.trim();
    if(s.startsWith('"')&&s.endsWith('"')){try{return JSON.parse(s);}catch{return s.slice(1,-1);}}
    if(s.startsWith("'")&&s.endsWith("'"))return s.slice(1,-1);
    if(s==='[]')return [];
    if(/^-?\d+$/.test(s))return Number(s);
    return s;
  };
  for(const line of match[1].split(/\r?\n/)){
    const item=/^\s*-\s+(.*)$/.exec(line);
    if(item&&listKey){
      if(!Array.isArray(out[listKey]))out[listKey]=[];
      out[listKey].push(unquote(item[1]));
      continue;
    }
    const kv=/^([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
    if(!kv){listKey='';continue;}
    listKey=kv[2]===''?kv[1]:'';
    out[kv[1]]=kv[2]===''?[]:unquote(kv[2]);
  }
  return out.id?out:null;
}

// 注入到隐藏 Electron 页面中的抓取脚本：展开显示更多，滚动收集主贴/X Article、引用与前 N 条可见非广告回复。
export function buildExtractionScript(repliesLimit){
  return `(async () => {
    const LIMIT = ${Number(repliesLimit)};
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const urlNow = location.href;
    const bodyText = (document.body?.innerText || '').trim();
    const TEXT_SEL = '[data-testid="tweetText"], [id$="-text"], div[dir="auto"][lang], div[lang]';
    const RESERVED_PATHS = /^\\/(?:i|home|explore|notifications|messages|settings|compose|search|hashtag)$/i;
    const isPostArticle = el => !el.parentElement?.closest('article')
      && !el.closest('[data-slot="embedded-tweet-frame"]')
      && Boolean(el.querySelector('a[href*="/status/"], time[datetime], div[lang], [id$="-text"]'));
    const listTweets = () => {
      const legacy = [...document.querySelectorAll('article[data-testid="tweet"]')];
      return legacy.length ? legacy : [...document.querySelectorAll('article')].filter(isPostArticle);
    };
    const articleFrame = document.querySelector('[data-testid="twitterArticleReadView"]');
    const articleView = (articleFrame || document).querySelector('[data-testid="article-content"]') || articleFrame;
    const hasContent = Boolean(articleView || listTweets().length);
    if (/\\/i\\/flow\\/login/.test(urlNow) || /Sign in to X|登录 X|Log in/i.test(bodyText) && !hasContent) {
      return { blocked: 'login', message: 'X 登录态失效或未登录，请通过插件重新导入 Cookie。' };
    }
    if (/Are you a robot|Verify you are human|Something went wrong|arkoselabs|captcha/i.test(bodyText) && !hasContent) {
      return { blocked: 'captcha', message: '触发 X 人机校验或风控，请在 Chrome 手动处理后再试。' };
    }
    const tweets = listTweets();
    if (!tweets.length && !articleView) {
      return { blocked: 'not_found', message: '未加载到帖子内容（可能已删除、受保护或需要登录）。' };
    }

    function findQuote(el) {
      const qt = el.querySelector('[data-testid="quoteTweet"], [data-slot="embedded-tweet-frame"]');
      if (qt) return qt;
      return [...el.querySelectorAll('[role="link"][tabindex="0"]')].find(node =>
        Boolean(node.querySelector('[data-testid="tweetText"], [data-testid="tweetPhoto"], [data-testid="videoPlayer"], video, time[datetime], div[lang], [data-slot="xds-context-menu-trigger"]'))
      ) || null;
    }
    function ownTimeEl(el, quoteEl) {
      return [...el.querySelectorAll('time[datetime]')].find(t => !quoteEl || !quoteEl.contains(t)) || null;
    }
    function ownTimeLink(el, quoteEl) {
      const timeLink = ownTimeEl(el, quoteEl)?.closest('a');
      if (timeLink) return timeLink;
      const inTweet = a => (!quoteEl || !quoteEl.contains(a)) && /\\/status\\/\\d+(?:\\/|\\?|$)/.test(a.getAttribute('href') || '');
      const marked = [...el.querySelectorAll('a[id$="-time"][href*="/status/"], a[data-base-ui-tooltip-trigger][href*="/status/"]')].find(inTweet);
      if (marked) return marked;
      const candidates = [...el.querySelectorAll('a[href*="/status/"]')].filter(a => inTweet(a) && !a.closest(TEXT_SEL));
      return candidates.find(a => /\\/status\\/\\d+(?:\\?|$)/.test(a.getAttribute('href') || '')) || candidates[0] || null;
    }
    function tweetStatusId(el) {
      const quoteEl = findQuote(el);
      const timeHref = ownTimeLink(el, quoteEl)?.getAttribute('href') || '';
      const m1 = /\\/status\\/(\\d+)(?:\\/|\\?|$)/.exec(timeHref);
      if (m1) return m1[1];
      for (const a of el.querySelectorAll('a[href*="/status/"]')) {
        if (quoteEl && quoteEl.contains(a)) continue;
        const m = /\\/status\\/(\\d+)(?:\\/|\\?|$)/.exec(a.getAttribute('href') || a.href || '');
        if (m) return m[1];
      }
      return '';
    }
    function snowflakeIso(id) {
      if (!/^\\d{15,25}$/.test(id || '')) return '';
      try {
        const ms = Number((BigInt(id) >> 22n) + 1288834974657n);
        return Number.isFinite(ms) && ms > 1288834974657 ? new Date(ms).toISOString() : '';
      } catch { return ''; }
    }

    const statusMatch = /status\\/(\\d+)/.exec(urlNow);
    const targetId = statusMatch ? statusMatch[1] : '';
    let mainIdx = 0;
    if (targetId && !articleView) {
      mainIdx = tweets.findIndex(el => tweetStatusId(el) === targetId);
      if (mainIdx < 0) {
        return { blocked: 'not_found', message: '未找到目标帖子（可能已删除、受保护或未加载完成）。' };
      }
    }

    const spamRe = /Show probable spam|显示可能包含冒犯|Additional replies|不適切な可能性のある返信|スパムの可能性|さらに返信を表示/i;
    const isAd = el => Boolean(el.querySelector('[data-testid="placementTracking"]')) || /^(?:Ad|广告|プロモーション|広告|Promoted)$/m.test((el.innerText || '').slice(0, 120));
    const isNavHref = href => Boolean(href && !href.startsWith('#') && !/^javascript:/i.test(href));
    const expandMore = async (el, quoteEl) => {
      const isOwn = n => !quoteEl || !quoteEl.contains(n);
      const more = el.querySelector('a[data-testid="tweet-text-show-more-link"]')
        || [...el.querySelectorAll('button, [role="button"], a[href]')].find(b => isOwn(b) && /^(?:Show more|显示更多|さらに表示)[….]*$/i.test((b.textContent || '').trim()));
      if (!more || !isOwn(more)) return false;
      if (more.tagName === 'A' && isNavHref(more.getAttribute('href') || '')) return 'truncated';
      try { more.click(); await sleep(180); } catch {}
      return true;
    };
    function extractLinks(root) {
      const map = {};
      for (const a of root?.querySelectorAll('a[href]') || []) {
        if (/^https?:\\/\\/t\\.co\\//i.test(a.href)) {
          const cand = (a.getAttribute('title') || a.innerText || '').trim();
          if (/^https?:\\/\\/\\S+$/i.test(cand) && !cand.includes('…') && !cand.endsWith('...')) map[a.href] = cand;
        }
      }
      return map;
    }
    function imageMedia(img) {
      const srcset = (img.getAttribute('srcset') || '').split(',')[0].trim().split(/\\s+/)[0];
      for (const source of [img.getAttribute('data-src'), img.getAttribute('data-original'), img.currentSrc, img.src, srcset]) {
        if (!/^https?:\\/\\//i.test(source || '') || /profile_images|emoji|amplify_video_thumb|ext_tw_video_thumb|tweet_video_thumb|card_img/i.test(source)) continue;
        return { type: 'image', url: source, alt: img.alt || '' };
      }
      return null;
    }
    function extractMedia(root, statusHref, exclude) {
      const media = [], seen = new Set();
      for (const img of root?.querySelectorAll('[data-testid="tweetPhoto"] img, [data-testid="article-cover-image"] img, [data-testid="twitterArticleReadView"] img, [data-slot="xds-context-menu-trigger"] img, img[src*="pbs.twimg.com/media/"]') || []) {
        if (exclude && exclude.contains(img)) continue;
        if (img.closest('video, [data-testid="videoPlayer"], [data-press-control], [aria-label="视频"], [aria-label="Video"]')) continue;
        const item = imageMedia(img);
        if (item && !seen.has(item.url)) { seen.add(item.url); media.push(item); }
      }
      const hasVideo = [...(root?.querySelectorAll('[data-testid="videoPlayer"], video') || [])].some(v => !exclude || !exclude.contains(v));
      if (hasVideo && statusHref) media.push({ type: 'video', url: statusHref });
      return media;
    }
    function extractAuthor(el, quoteEl) {
      const isOwn = n => !quoteEl || !quoteEl.contains(n);
      const userLinks = [...el.querySelectorAll('[data-testid="User-Name"] a[href^="/"], [data-anchor-to-hovered-child] a[href^="/"]')].filter(isOwn);
      const handleLink = userLinks.find(a => /^\\/[A-Za-z0-9_]{1,30}$/.test(a.getAttribute('href') || '') && !RESERVED_PATHS.test(a.getAttribute('href') || ''));
      if (handleLink) return '@' + handleLink.getAttribute('href').slice(1);
      const fallback = [...el.querySelectorAll('a[href^="/"]')].find(a =>
        isOwn(a) && !a.closest(TEXT_SEL) && /^\\/[A-Za-z0-9_]{1,30}$/.test(a.getAttribute('href') || '') && !RESERVED_PATHS.test(a.getAttribute('href') || '')
      );
      return fallback ? '@' + fallback.getAttribute('href').slice(1) : '';
    }
    function extractArticleBody(root, title, postHref, media) {
      const tags = new Set(${JSON.stringify([...ARTICLE_TAGS])});
      const seen = new Set(media.map(item => item.url));
      function addMedia(item) {
        if (!item) return [];
        if (!seen.has(item.url)) { seen.add(item.url); media.push(item); }
        return { media: item.url };
      }
      function walk(node) {
        if (node.nodeType === 3) return node.nodeValue || '';
        if (node.nodeType !== 1 || node === title || node.hidden ||
            node.matches('script, style, iframe, svg, form, button, template, [data-testid="User-Name"], [data-testid="quoteTweet"], [data-slot="embedded-tweet-frame"]')) return [];
        const tag = node.localName;
        if (tag === 'img') return addMedia(imageMedia(node));
        if (tag === 'video' || node.matches('[data-testid="videoPlayer"]'))
          return postHref ? addMedia({ type: 'video', url: postHref }) : [];
        let children = [...node.childNodes].map(walk);
        if (tag === 'span') {
          const weight = node.style.fontWeight;
          if (weight === 'bold' || Number(weight) >= 600) children = [{ tag: 'strong', children }];
          if (node.style.fontStyle === 'italic') children = [{ tag: 'em', children }];
        }
        if (tag === 'a') return { tag, href: node.href, children };
        return tags.has(tag) ? { tag, children } : children;
      }
      const cover = articleFrame?.querySelector('[data-testid="article-cover-image"] img');
      return [cover && !root.contains(cover) ? addMedia(imageMedia(cover)) : [], ...[...root.childNodes].map(walk)];
    }
    function extractTweet(el) {
      const quoteEl = findQuote(el);
      const author = extractAuthor(el, quoteEl);
      const timeEl = ownTimeEl(el, quoteEl);
      const timeLink = ownTimeLink(el, quoteEl);
      const sid = tweetStatusId(el);
      const postHref = timeLink?.href || urlNow;
      const cloneText = (node, exclude) => {
        if (!node) return '';
        const textEl = [...node.querySelectorAll(TEXT_SEL)].find(n => !exclude || !exclude.contains(n));
        if (!textEl) return '';
        let text = (textEl.innerText || '').trim();
        for (const a of textEl.querySelectorAll('a[href]')) {
          const shown = (a.innerText || '').trim();
          const title = (a.getAttribute('title') || '').trim();
          if (shown && /^https?:\\/\\/\\S+$/i.test(title) && (shown.endsWith('…') || shown.endsWith('...')) && !title.includes('…') && !title.endsWith('...')) {
            text = text.replace(shown, () => title);
          }
        }
        return text;
      };
      const quoteText = quoteEl ? cloneText(quoteEl, null) : '';
      const quoteHrefRaw = quoteEl?.querySelector('time')?.closest('a')?.href
        || quoteEl?.getAttribute('data-href')
        || quoteEl?.querySelector('a[href*="/status/"]')?.getAttribute('href')
        || '';
      const quoteTimeHref = quoteHrefRaw ? new URL(quoteHrefRaw, location.origin).href : '';
      const quoteMedia = quoteEl ? extractMedia(quoteEl, quoteTimeHref || postHref, null) : [];
      const quoteAuthor = (() => {
        if (!quoteEl) return '';
        const qh = [...quoteEl.querySelectorAll('a[href^="/"]')].find(a => /^\\/[A-Za-z0-9_]{1,30}$/.test(a.getAttribute('href') || '') && !RESERVED_PATHS.test(a.getAttribute('href') || ''));
        if (qh) return '@' + qh.getAttribute('href').slice(1);
        const qSpan = [...quoteEl.querySelectorAll('span')].map(s => (s.textContent || '').trim()).find(t => /^@[A-Za-z0-9_]{1,30}$/.test(t));
        if (qSpan) return qSpan;
        const m = /\\/([A-Za-z0-9_]{1,30})\\/status\\/\\d+/.exec(quoteTimeHref);
        return m && m[1] !== 'i' ? '@' + m[1] : '';
      })();
      const quote = quoteEl && (quoteText || quoteMedia.length) ? {
        author: quoteAuthor,
        text: quoteText,
        url: quoteTimeHref,
        media: quoteMedia
      } : null;

      return {
        author,
        publishedAt: timeEl?.getAttribute('datetime') || snowflakeIso(sid) || (timeLink?.innerText || '').trim(),
        url: postHref,
        text: cloneText(el, quoteEl),
        links: extractLinks(el),
        media: extractMedia(el, postHref, quoteEl),
        quote
      };
    }

    const mainEl = tweets[mainIdx] || null;
    const mainExpanded = mainEl ? await expandMore(mainEl, findQuote(mainEl)) : false;
    const mainTweet = mainEl ? extractTweet(mainEl) : { author: '', publishedAt: '', url: urlNow, text: '', links: {}, media: [], quote: null };
    if (mainExpanded === 'truncated' && mainTweet.text) mainTweet.text += '\\n\\n（正文已截断，完整内容见原帖）';
    let type = 'tweet', title = '';
    if (articleView) {
      type = 'article';
      const h = document.querySelector('[data-testid="twitter-article-title"], h1');
      title = (h?.innerText || '').trim();
      let articleBody = (articleView.innerText || '').trim();
      if (title && h && articleView.contains(h) && articleBody.startsWith(title))
        articleBody = articleBody.slice(title.length).trim();
      if (articleBody) mainTweet.text = articleBody;
      mainTweet.author = extractAuthor(articleFrame || articleView, null) || mainTweet.author;
      Object.assign(mainTweet.links, extractLinks(articleView));
      mainTweet.body = extractArticleBody(articleView, h, mainTweet.url, mainTweet.media);
    }
    if (!mainTweet.author || (!mainTweet.text && !mainTweet.media.length && !mainTweet.quote)) {
      return { blocked: 'empty', message: '未提取到有效帖子内容（缺少作者或正文/媒体为空），已中止保存。' };
    }
    if (!title && mainTweet.text) title = mainTweet.text.split(/\\r?\\n/)[0].slice(0, 60).trim();

    const waitMore = async (prevCount, maxMs) => {
      const deadline = Date.now() + maxMs;
      while (Date.now() < deadline) {
        await sleep(200);
        if (listTweets().length > prevCount) return true;
      }
      return listTweets().length > prevCount;
    };

    const replies = [];
    if (LIMIT > 0 && mainEl) {
      const seenKeys = new Set();
      let prevCell = mainEl.closest('[data-testid="cellInnerDiv"], li') || null;
      let hitSpam = false, idleRounds = 0;
      for (let round = 0; round < 12 && replies.length < LIMIT && !hitSpam; round++) {
        let cur = listTweets();
        let mPos = cur.indexOf(mainEl);
        let start = mPos >= 0 ? mPos + 1 : 0;
        if (round === 0 && cur.length <= start) {
          await waitMore(cur.length, 2500);
          cur = listTweets();
          mPos = cur.indexOf(mainEl);
          start = mPos >= 0 ? mPos + 1 : 0;
        }
        let added = 0;
        for (let i = start; i < cur.length && replies.length < LIMIT; i++) {
          const el = cur[i];
          const sid = tweetStatusId(el);
          if (targetId && sid === targetId) continue;
          const cell = el.closest('[data-testid="cellInnerDiv"], li');
          for (let p = cell?.previousElementSibling; p && p !== prevCell; p = p.previousElementSibling) {
            if (!p.querySelector('article') && spamRe.test(p.innerText || '')) { hitSpam = true; break; }
          }
          if (hitSpam || (cell && spamRe.test((cell.innerText || '').replace(el.innerText || '', '')))) { hitSpam = true; break; }
          prevCell = cell || prevCell;
          if (isAd(el)) continue;
          const key = sid || (el.innerText || '').trim().slice(0, 80);
          if (!key || seenKeys.has(key)) continue;
          seenKeys.add(key);
          const exp = await expandMore(el, findQuote(el));
          const item = extractTweet(el);
          if (exp === 'truncated' && item.text) item.text += '\\n\\n（正文已截断，完整内容见原帖）';
          if (!item.text && !item.media.length && !item.quote) continue;
          replies.push(item);
          added++;
        }
        if (replies.length >= LIMIT || hitSpam) break;
        const prevCount = cur.length;
        window.scrollBy(0, Math.max(window.innerHeight || 900, 900));
        const grew = await waitMore(prevCount, 2000);
        idleRounds = (added || grew) ? 0 : idleRounds + 1;
        if (idleRounds >= 2) break;
      }
    }
    return { type, title, ...mainTweet, replies };
  })()`;
}

export function createElectronArticleFetcher({BrowserWindow,session}){
  return async function fetchArticle({url,repliesLimit=DEFAULT_REPLIES,cookiesText='',signal}){
    if(!BrowserWindow||!session)throw Error('当前环境不支持隐藏窗口抓取 X 长文');
    const partition='x-article-'+randomBytes(6).toString('hex');
    const ses=session.fromPartition(partition,{cache:false});
    ses.setPermissionRequestHandler?.((_wc,_perm,cb)=>cb(false));
    if(cookiesText){
      for(const raw of String(cookiesText).split(/\r?\n/)){
        const line=raw.replace(/^\uFEFF/,'');
        if(!line.trim()||line.startsWith('#')&&!line.startsWith('#HttpOnly_'))continue;
        const fields=line.split('\t');
        if(fields.length!==7)continue;
        const domain=fields[0].replace(/^#HttpOnly_/,'');
        const host=domain.replace(/^\./,'').toLowerCase();
        if(!['x.com','twitter.com'].some(h=>host===h||host.endsWith('.'+h)))continue;
        const secure=fields[3]==='TRUE';
        const expires=Number(fields[4]);
        const hostOnly=fields[1]==='FALSE';
        try{
          await ses.cookies.set({
            url:`https://${host}${fields[2]||'/'}`,
            name:fields[5],
            value:fields[6],
            ...(!hostOnly&&{domain}),
            path:fields[2]||'/',
            secure,
            httpOnly:line.startsWith('#HttpOnly_'),
            ...(expires>0&&{expirationDate:expires})
          });
        }catch{}
      }
    }

    const win=new BrowserWindow({
      width:1280,height:900,show:false,autoHideMenuBar:true,
      webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false}
    });
    win.webContents.setAudioMuted?.(true);
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    const onAbort=()=>{if(!win.isDestroyed())win.destroy();};
    signal?.addEventListener('abort',onAbort,{once:true});
    try{
      if(signal?.aborted)throw Error('文章抓取已中止');
      await win.loadURL(url);
      for(let i=0;i<50;i++){
        if(signal?.aborted)throw Error('文章抓取已中止');
        const ready=await win.webContents.executeJavaScript(
          `Boolean(document.querySelector('article[data-testid="tweet"], [data-testid="twitterArticleReadView"], [data-testid="article-content"]') || [...document.querySelectorAll('article')].some(el=>!el.parentElement?.closest('article')&&!el.closest('[data-slot="embedded-tweet-frame"]')&&el.querySelector('a[href*="/status/"], time[datetime], div[lang], [id$="-text"]')) || /\\/i\\/flow\\/login/.test(location.href))`
        ).catch(()=>false);
        if(ready)break;
        await new Promise(r=>setTimeout(r,450));
      }
      await new Promise(r=>setTimeout(r,800));
      if(signal?.aborted)throw Error('文章抓取已中止');
      const data=await win.webContents.executeJavaScript(buildExtractionScript(repliesLimit));
      if(data?.blocked)throw Error(data.message||'无法访问该 X 帖子');
      return data;
    }finally{
      signal?.removeEventListener('abort',onAbort);
      if(!win.isDestroyed())win.destroy();
      try{await ses.clearStorageData();}catch{}
    }
  };
}

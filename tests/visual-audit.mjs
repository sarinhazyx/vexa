import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';

const root = resolve(import.meta.dirname, '..');
const output = join(root, 'artifacts', 'visual-audit');
const widths = process.env.VEXA_FLOW_ONLY === '1' ? [] : [320, 375, 430, 768, 1024, 1366, 1920];
const height = 1000;
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const errors = [];
const resourceErrors = [];
const buttonAudit = new Map();
const interactionAudit = new Map();

function findChrome() {
  const candidates = [process.env.CHROME_PATH, 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].filter(Boolean);
  return candidates.find(existsSync);
}

function safePath(url) {
  const requestPath = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  const file = resolve(root, `.${normalize(requestPath).replaceAll('/', sep)}`);
  return file === root || file.startsWith(root + sep) ? file : null;
}

class CDP {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 0;
    this.pending = new Map();
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.method === 'Runtime.exceptionThrown') errors.push({ page: this.page || '', error: message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text });
      if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
        const entry = { page: this.page || '', error: message.params.entry.text, url: message.params.entry.url || '' };
        if (entry.url.endsWith('/favicon.ico')) return;
        if (message.params.entry.source === 'network') resourceErrors.push(entry);
        else errors.push(entry);
      }
      if (!message.id || !this.pending.has(message.id)) return;
      const { resolve: done, reject } = this.pending.get(message.id);
      this.pending.delete(message.id);
      message.error ? reject(new Error(message.error.message)) : done(message.result || {});
    });
  }
  static async connect(url) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
    return new CDP(socket);
  }
  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error(`Timeout no Chrome DevTools: ${method}`)); }, 15000);
      this.pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  }
  close() { this.socket.close(); }
}

const server = createServer(async (request, response) => {
  const file = safePath(request.url);
  if (!file) { response.writeHead(403).end(); return; }
  try {
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(content);
  } catch { response.writeHead(404).end('Not found'); }
});

const chrome = findChrome();
if (!chrome) throw new Error('Chrome ou Edge não foi encontrado. Defina CHROME_PATH com o executável do navegador.');
await mkdir(output, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'vexa-visual-audit-'));
server.listen(0, '127.0.0.1');
await new Promise(resolveListen => server.once('listening', resolveListen));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
const child = spawn(chrome, ['--headless=old', '--disable-gpu', '--disable-gpu-compositing', '--disable-software-rasterizer', '--no-sandbox', '--disable-features=VizDisplayCompositor', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', windowsHide: true });
let browser;
let page;
let navigationCount = 0;

async function waitFor(predicate, timeout = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try { const value = await predicate(); if (value) return value; } catch {}
    await new Promise(resolveWait => setTimeout(resolveWait, 100));
  }
  throw new Error('Tempo esgotado aguardando inicialização do navegador.');
}

async function pageReady(path, width, label) {
  page.width = width;
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width <= 430 });
  const destination = new URL(path, baseUrl);
  destination.searchParams.set('__vexaAudit', String(++navigationCount));
  await page.send('Page.navigate', { url: destination.href });
  page.page = `${label}/${width}`;
  await waitFor(async () => (await page.evaluate('document.readyState')).includes('complete'));
  await new Promise(resolveWait => setTimeout(resolveWait, 400));
}

async function auditButtons(label) {
  const buttons = await page.evaluate(`(() => [...document.querySelectorAll('button,[role="button"],a.botao')].map((el,index) => { const s=getComputedStyle(el); const r=el.getBoundingClientRect(); return {index,text:(el.innerText||el.getAttribute('aria-label')||'').trim().replace(/\\s+/g,' ').slice(0,100),classes:el.className?.baseVal||el.className||'',background:s.backgroundColor,backgroundImage:s.backgroundImage,color:s.color,border:s.borderColor,opacity:s.opacity,filter:s.filter,disabled:Boolean(el.disabled||el.getAttribute('aria-disabled')==='true'),visible:s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0,tag:el.tagName}; }))()`);
  buttonAudit.set(`${label}-${page.width}`, buttons);
  return buttons;
}

async function auditInteractionStates(label) {
  const originalScrollY = await page.evaluate('window.scrollY');
  await page.evaluate(`(() => {const style=document.createElement('style');style.id='vexa-audit-disable-motion';style.textContent='*,*::before,*::after{transition:none!important;animation:none!important}';document.head.append(style)})()`);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await page.send('Emulation.setDeviceMetricsOverride', { width: page.width, height, deviceScaleFactor: 1, mobile: false });
  const controlSelector = 'button:not(:disabled),a.botao:not([aria-disabled="true"]),[role="button"]:not([aria-disabled="true"])';
  const visible = await page.evaluate(`(() => [...document.querySelectorAll(${JSON.stringify(controlSelector)})].map((el,index) => {const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {index,text:(el.innerText||el.getAttribute('aria-label')||'').trim().replace(/\\s+/g,' ').slice(0,80),visible:s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0};}))()`);
  const states = [];
  for (const item of visible.filter(button => button.visible)) {
    const rect = await page.evaluate(`(() => {const el=document.querySelectorAll(${JSON.stringify(controlSelector)})[${item.index}];if(!el)return null;el.scrollIntoView({block:'center',inline:'nearest'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    if (!rect) continue;
    const readStyle = () => page.evaluate(`(() => {const el=document.querySelectorAll(${JSON.stringify(controlSelector)})[${item.index}];if(!el)return null;const s=getComputedStyle(el);return {background:s.backgroundColor,backgroundImage:s.backgroundImage,color:s.color,border:s.borderColor,outline:s.outlineColor,outlineWidth:s.outlineWidth,opacity:s.opacity,filter:s.filter,transform:s.transform,matchesHover:el.matches(':hover'),matchesFocusVisible:el.matches(':focus-visible'),matchesActive:el.matches(':active'),hoverMedia:matchMedia('(hover:hover)').matches}})()`);
    const stateStyles = {};
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
    stateStyles.hover = await readStyle();
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await page.evaluate(`document.querySelectorAll(${JSON.stringify(controlSelector)})[${item.index}]?.focus()`);
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    stateStyles.focus = await readStyle();
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rect.x, y: rect.y });
    await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: rect.x, y: rect.y, button: 'left', buttons: 1, clickCount: 1 });
    stateStyles.active = await readStyle();
    await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 1, y: 1, button: 'left', buttons: 0, clickCount: 1 });
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
    states.push({ text: item.text, ...stateStyles });
  }
  await page.evaluate(`window.scrollTo(0, ${originalScrollY}); document.activeElement?.blur(); document.getElementById('vexa-audit-disable-motion')?.remove()`);
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: page.width <= 430 });
  await page.send('Emulation.setDeviceMetricsOverride', { width: page.width, height, deviceScaleFactor: 1, mobile: page.width <= 430 });
  await page.evaluate(`window.scrollTo(0, ${originalScrollY})`);
  interactionAudit.set(`${label}-${page.width}`, states);
}

async function capture(name, width, path, setup) {
  await pageReady(path, width, name);
  if (setup) await setup();
  // Allow page transition animations triggered by setup navigation to settle before capture.
  if (setup) await new Promise(resolveWait => setTimeout(resolveWait, 350));
  await auditButtons(name);
  const geometry = await page.evaluate('({viewport:innerWidth,document:document.documentElement.scrollWidth,body:document.body.scrollWidth,height:document.documentElement.scrollHeight,scrollY:window.scrollY,title:document.title})');
  const image = await page.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, fromSurface: true });
  const screenshot = join(output, `${name}-${width}.png`);
  await writeFile(screenshot, Buffer.from(image.data, 'base64'));
  // Capture the intended page state before exercising controls. Some real controls open dialogs,
  // submit forms, or trigger notifications during active-state inspection.
  if (['home', 'login-freelancer', 'login-empresa', 'cadastro-freelancer', 'cadastro-empresa', 'login-esqueceu-senha', 'login-senha-visivel', 'freelancer', 'freelancer-candidaturas', 'empresa-candidaturas', 'empresa-confirmacao-cancelar-proposta', 'freelancer-formulario-avaliacao-preview', 'empresa-formulario-avaliacao-preview'].includes(name)) await auditInteractionStates(name);
  return { name, width, screenshot: screenshot.slice(root.length + 1), ...geometry, horizontalOverflow: geometry.document > geometry.viewport };
}

async function click(selector) {
  return page.evaluate(`(() => {const el=document.querySelector(${JSON.stringify(selector)}); if(!el)return false; el.click(); return true;})()`);
}

async function addRatingPreview(reviewerType) {
  const config = reviewerType === 'company'
    ? { projectId: 1, applicationId: 'proposta-1-1', reviewerType: 'company', reviewerId: 'technova', reviewerName: 'TechNova', targetType: 'freelancer', targetId: 1, targetName: 'Mariana Costa' }
    : { projectId: 1, applicationId: 'proposta-1-1', reviewerType: 'freelancer', reviewerId: 1, reviewerName: 'Mariana Costa', targetType: 'company', targetId: 'technova', targetName: 'TechNova' };
  await page.evaluate(`(() => {const section=document.querySelector(${JSON.stringify(reviewerType === 'company' ? '[aria-labelledby="companyRatingsTitle"]' : '#freelancerRatingsContent')});if(!section||!window.VexaReviews)return false;section.insertAdjacentHTML('beforeend',window.VexaReviews.formHtml(${JSON.stringify(config)}));document.querySelector('[data-review-form]')?.scrollIntoView({block:'center'});return true;})()`);
}

try {
  await waitFor(async () => {
    const activePort = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
    return activePort.split(/\r?\n/)[0];
  });
  const port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0];
  browser = await CDP.connect((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl);
  const target = await browser.send('Target.createTarget', { url: 'about:blank' });
  const targetInfo = await waitFor(async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(item => item.id === target.targetId));
  page = await CDP.connect(targetInfo.webSocketDebuggerUrl);
  await page.send('Page.enable'); await page.send('Runtime.enable'); await page.send('Log.enable');

  // Test-only fixture copied from the bundled Freelancer fallback application; this profile is temporary and isolated.
  await pageReady('/index.html', 375, 'fixture');
  await page.evaluate(`(() => { if (!localStorage.getItem('vexa_candidaturas')) localStorage.setItem('vexa_candidaturas', JSON.stringify([{ title:'Identidade visual completa para startup', projectName:'Identidade visual completa para startup', company:'TechNova', companyId:'technova', date:'26/11/2026', status:'Em análise', statusClass:'pending', applicationId:'proposta-1-1', projectId:1, freelancerId:1 }])); })()`);

  const results = [];
  for (const width of widths) {
    for (const [label, route] of [['home', '/index.html'], ['freelancer', '/pages/freelancer/freelancer.html'], ['empresa', '/pages/empresa/index.html']]) {
      results.push(await capture(label, width, route));
    }
  }

  for (const width of (process.env.VEXA_FLOW_ONLY === '1' ? [] : [375, 1366])) {
    for (const [role, href] of [['freelancer', 'tipo=freelancer'], ['empresa', 'tipo=empresa']]) {
      results.push(await capture(`home-rota-login-${role}`, width, '/index.html', async () => {
        await click(`a.botao[href*="${href}"]`);
        await waitFor(async () => (await page.evaluate('location.pathname')).endsWith('/login.html'));
      }));
      results.push(await capture(`login-${role}`, width, `/login.html?${href}`));
      results.push(await capture(`cadastro-${role}`, width, `/cadastro.html?${href}`));
    }
    results.push(await capture('login-esqueceu-senha', width, '/login.html?tipo=freelancer', async () => {
      await click('#esqueciSenha');
      await waitFor(async () => (await page.evaluate('location.pathname')).endsWith('/esqueci-senha.html'));
    }));
    results.push(await capture('login-senha-visivel', width, '/login.html?tipo=freelancer', async () => { await click('#alternarSenha'); }));

    const froute = '/pages/freelancer/freelancer.html';
    results.push(await capture('freelancer-formulario-avaliacao-preview', width, froute, async () => { await click('#freelancerAvatarButton'); await addRatingPreview('freelancer'); }));
    for (const [label, selector] of [['freelancer-filtros', '#filterToggle'], ['freelancer-candidaturas', '[data-view="applications"]'], ['freelancer-portfolio', '[data-view="portfolio"]'], ['freelancer-perfil', '#freelancerAvatarButton'], ['freelancer-chat', '#freelancerMessagesFab'], ['freelancer-notificacoes', '#freelancerNotificationButton']]) {
      results.push(await capture(label, width, froute, async () => { await click(selector); await new Promise(resolveWait => setTimeout(resolveWait, 200)); }));
    }
    results.push(await capture('freelancer-detalhes', width, froute, async () => { await click('[data-open-project]'); await new Promise(resolveWait => setTimeout(resolveWait, 200)); }));

    const eroute = '/pages/empresa/index.html';
    results.push(await capture('empresa-formulario-avaliacao-preview', width, eroute, async () => { await click('.profile-avatar'); await addRatingPreview('company'); }));
    for (const [label, selector] of [['empresa-projetos', '[data-page="projetos"]'], ['empresa-candidaturas', '[data-page="candidaturas"]'], ['empresa-talentos', '[data-page="freelancers"]'], ['empresa-publicar-projeto', '#header-new-project'], ['empresa-perfil', '.profile-avatar'], ['empresa-chat', '#chat-toggle'], ['empresa-notificacoes', '#notification-button']]) {
      results.push(await capture(label, width, eroute, async () => { await click(selector); await new Promise(resolveWait => setTimeout(resolveWait, 200)); }));
    }
    results.push(await capture('empresa-portfolio-candidato', width, eroute, async () => { await click('[data-page="candidaturas"]'); await click('[data-application-profile="1"]'); await new Promise(resolveWait => setTimeout(resolveWait, 250)); }));
    results.push(await capture('empresa-responsavel-aprovado', width, eroute, async () => { await click('[data-page="candidaturas"]'); await click('[data-decide-application="accepted"]'); await new Promise(resolveWait => setTimeout(resolveWait, 250)); }));
    results.push(await capture('empresa-confirmacao-cancelar-proposta', width, eroute, async () => { await click('[data-page="candidaturas"]'); await click('[data-cancel-proposal]'); await new Promise(resolveWait => setTimeout(resolveWait, 250)); }));
  }

  const partnershipFlow = { passed: true, checks: [] };
  const checkFlow = (condition, description) => {
    partnershipFlow.checks.push({ description, passed: Boolean(condition) });
    if (!condition) throw new Error('Partnership flow failed: ' + description);
  };
  // Screenshots exercise real controls; reset only this disposable Chrome profile before the
  // deterministic lifecycle assertions so visual clicks cannot influence their starting state.
  await page.evaluate("localStorage.removeItem('vexa_projetos');localStorage.removeItem('vexa_candidaturas')");
  await pageReady('/pages/empresa/index.html', 1366, 'partnership-flow');
  const initialSeed = await page.evaluate("(() => {const p=JSON.parse(localStorage.getItem('vexa_projetos')||'[]').filter(x=>[101,102,103,104,105].includes(Number(x.id))),a=JSON.parse(localStorage.getItem('vexa_candidaturas')||'[]').filter(x=>[101,102,103,104,105].includes(Number(x.projectId))&&Number(x.freelancerId)===1&&x.statusClass==='pending');return {projects:p.length,open:p.every(x=>x.status==='Aberto para candidaturas'&&!x.responsavelId),applications:a.length}})()");
  checkFlow(initialSeed.projects===5&&initialSeed.open&&initialSeed.applications===5,'cinco projetos abertos e cinco candidaturas pendentes da Mariana');
  await pageReady('/pages/empresa/index.html',1366,'partnership-seed-reload');
  const stableSeed=await page.evaluate("(() => ({projects:JSON.parse(localStorage.getItem('vexa_projetos')||'[]').filter(x=>[101,102,103,104,105].includes(Number(x.id))).length,apps:JSON.parse(localStorage.getItem('vexa_candidaturas')||'[]').filter(x=>[101,102,103,104,105].includes(Number(x.projectId))&&Number(x.freelancerId)===1).length}))()");
  checkFlow(stableSeed.projects===5&&stableSeed.apps===5,'recarregar não duplica projetos ou candidaturas');
  await page.evaluate("navegar('candidaturas')");
  await click('[data-decide-application="accepted"][data-application-id="demo-technova-101-freelancer-1"]');
  const acceptedSeeds=await page.evaluate("['demo-technova-102-freelancer-1','demo-technova-103-freelancer-1'].map(id=>alterarStatusCandidatura(id,'accepted'))");
  await page.evaluate("navegar('candidaturas')");
  const acceptedRows=await page.evaluate("document.querySelectorAll('.active-partnership').length");
  checkFlow(acceptedSeeds.every(Boolean)&&acceptedRows===3,'Mariana aparece em três registros de parceria independentes');
  if (process.env.VEXA_FLOW_ONLY !== '1') {
    results.push(await capture('empresa-parcerias-ativas',375,'/pages/empresa/index.html',async()=>{await page.evaluate("navegar('candidaturas')")}));
    results.push(await capture('empresa-parcerias-ativas',1366,'/pages/empresa/index.html',async()=>{await page.evaluate("navegar('candidaturas')")}));
    results.push(await capture('freelancer-minhas-candidaturas-aprovadas',375,'/pages/freelancer/freelancer.html',async()=>{await click('[data-view="applications"]')}));
  }
  checkFlow(await page.evaluate("(() => {const n=JSON.parse(localStorage.getItem('vexa_notificacoes')||'[]');return ['demo-technova-101-freelancer-1','demo-technova-102-freelancer-1','demo-technova-103-freelancer-1'].every(id=>n.some(item=>item.applicationId===id&&item.status==='Aprovada'))})()"),'notificações de aprovação ficam vinculadas às candidaturas corretas');
  await pageReady('/pages/freelancer/freelancer.html',1366,'partnership-freelancer-sync');
  await click('[data-view="applications"]');
  const freelancerAccepted=await page.evaluate("['demo-technova-101-freelancer-1','demo-technova-102-freelancer-1','demo-technova-103-freelancer-1'].every(id=>document.querySelector('[id=\"freelancer-application-'+id+'\"] .status.accepted'))");
  checkFlow(freelancerAccepted,'a área Minhas candidaturas sincroniza as três aprovações');
  await pageReady('/pages/empresa/index.html',1366,'partnership-flow-company-return');
  await page.evaluate("navegar('candidaturas')");
  const chatBefore=await page.evaluate("localStorage.getItem('vexa_mensagens')||'{}'");
  await click('[data-cancel-partnership="demo-technova-101-freelancer-1"]');
  const modal=await page.evaluate("({title:document.querySelector('#modal-title')?.textContent.trim(),copy:document.querySelector('.modal-description')?.textContent||''})");
  checkFlow(modal.title==='Cancelar parceria?'&&modal.copy.includes('histórico da candidatura e da conversa será preservado'),'modal informa cancelamento e preservação do histórico');
  await click('#cancel-modal');
  const unchanged=await page.evaluate("(() => {const a=JSON.parse(localStorage.getItem('vexa_candidaturas')||'[]').find(x=>x.applicationId==='demo-technova-101-freelancer-1'),p=JSON.parse(localStorage.getItem('vexa_projetos')||'[]').find(x=>Number(x.id)===101);return a?.statusClass==='accepted'&&p?.responsavelCandidaturaId===a.applicationId})()");
  checkFlow(unchanged,'Voltar não altera a parceria');
  await click('[data-cancel-partnership="demo-technova-101-freelancer-1"]');
  await click('#confirm-modal');
  const ended=await page.evaluate("(() => {const apps=JSON.parse(localStorage.getItem('vexa_candidaturas')||'[]'),projects=JSON.parse(localStorage.getItem('vexa_projetos')||'[]'),p=projects.find(x=>Number(x.id)===101),a=apps.find(x=>x.applicationId==='demo-technova-101-freelancer-1');return {ended:a?.statusClass==='partnership-ended',open:p?.status==='Aberto para candidaturas'&&p.recebendoCandidaturas===true,released:!p?.responsavelId&&!p?.responsavelCandidaturaId,others:[102,103].every(id=>Number(projects.find(x=>Number(x.id)===id)?.responsavelId)===1),history:p?.historicoResponsaveis?.some(x=>x.applicationId===a.applicationId),chat:(localStorage.getItem('vexa_mensagens')||'{}')==="+JSON.stringify(chatBefore)+"}})()");
  checkFlow(ended.ended&&ended.open&&ended.released&&ended.others&&ended.history&&ended.chat,'cancelamento libera somente o projeto escolhido e preserva chat e demais parcerias');
  checkFlow(await page.evaluate("JSON.parse(localStorage.getItem('vexa_notificacoes')||'[]').some(n=>n.applicationId==='demo-technova-101-freelancer-1'&&n.status==='Parceria encerrada')"),'notificação de encerramento aponta para a candidatura e o projeto corretos');
  await pageReady('/pages/freelancer/freelancer.html',1366,'partnership-reapply');
  await click('[data-open-project="101"]');
  await page.evaluate("(() => {document.getElementById('proposal').value='Tenho experiência em UX e posso contribuir novamente para este projeto.';document.getElementById('applicationForm').requestSubmit()})()");
  const reapply=await page.evaluate("JSON.parse(localStorage.getItem('vexa_candidaturas')||'[]').filter(x=>Number(x.projectId)===101&&Number(x.freelancerId)===1)");
  checkFlow(reapply.length===2&&reapply.some(x=>x.statusClass==='partnership-ended')&&reapply.some(x=>x.statusClass==='pending'&&x.applicationId!=='demo-technova-101-freelancer-1'),'Mariana pode se candidatar novamente com novo ID após encerramento');
  await pageReady('/pages/empresa/index.html',1366,'partnership-new-owner');
  await page.evaluate("(() => {const a=JSON.parse(localStorage.getItem('vexa_candidaturas')||'[]');a.push({applicationId:'flow-other-101-2',projectId:101,freelancerId:2,company:'TechNova',companyId:'technova',projectName:'Landing page para plataforma financeira',title:'Landing page para plataforma financeira',date:new Date().toLocaleDateString('pt-BR'),status:'Pendente',statusClass:'pending',message:'Posso desenvolver a interface responsiva.'});localStorage.setItem('vexa_candidaturas',JSON.stringify(a));return alterarStatusCandidatura('flow-other-101-2','accepted')})()");
  await page.evaluate("navegar('candidaturas')");
  const newOwner=await page.evaluate("(() => {const p=JSON.parse(localStorage.getItem('vexa_projetos')||'[]').find(x=>Number(x.id)===101),ps=JSON.parse(localStorage.getItem('vexa_projetos')||'[]');return Number(p?.responsavelId)===2&&p.responsavelCandidaturaId==='flow-other-101-2'&&document.querySelectorAll('.active-partnership').length===3&&[102,103].every(id=>Number(ps.find(x=>Number(x.id)===id)?.responsavelId)===1)})()");
  checkFlow(newOwner,'novo responsável assume apenas o projeto reaberto');
  await pageReady('/pages/empresa/index.html',1366,'partnership-persistence');
  const persisted=await page.evaluate("(() => {const p=JSON.parse(localStorage.getItem('vexa_projetos')||'[]').find(x=>Number(x.id)===101),a=JSON.parse(localStorage.getItem('vexa_candidaturas')||'[]');return Number(p?.responsavelId)===2&&p.responsavelCandidaturaId==='flow-other-101-2'&&a.find(x=>x.applicationId==='demo-technova-101-freelancer-1')?.statusClass==='partnership-ended'&&a.some(x=>Number(x.projectId)===101&&Number(x.freelancerId)===1&&x.statusClass==='pending')})()");
  checkFlow(persisted,'nova responsabilidade e histórico permanecem após recarga');
  await page.evaluate("(() => {const x=projetos.find(y=>Number(y.id)===102);x.status='Em andamento';x.iniciadoEm=new Date().toISOString();salvarDados();navegar('candidaturas')})()");
  await click('[data-cancel-partnership="demo-technova-102-freelancer-1"]');
  checkFlow(await page.evaluate("document.querySelector('.modal-description')?.textContent.includes('interromperá a execução')||false"),'modal informa interrupção da execução em andamento');
  await click('#confirm-modal');
  checkFlow(await page.evaluate("(() => {const p=JSON.parse(localStorage.getItem('vexa_projetos')||'[]').find(x=>Number(x.id)===102);return p?.status==='Aberto para candidaturas'&&!p.responsavelId})()"),'parceria em andamento é encerrada após confirmação e projeto reaberto');
  await page.evaluate("(() => {const x=projetos.find(y=>Number(y.id)===103);x.status='Concluído';salvarDados();navegar('candidaturas')})()");
  checkFlow(await page.evaluate("!document.querySelector('[data-cancel-partnership=\"demo-technova-103-freelancer-1\"]')"),'projeto concluído não permite cancelar parceria');
  await page.evaluate("(() => {alterarStatusCandidatura('demo-technova-104-freelancer-1','accepted');const x=projetos.find(y=>Number(y.id)===104);x.status='Cancelado';salvarDados();navegar('candidaturas')})()");
  checkFlow(await page.evaluate("!document.querySelector('[data-cancel-partnership=\"demo-technova-104-freelancer-1\"]')"),'projeto cancelado bloqueia cancelamento da parceria');

  const colorAnomalies = [];
  for (const [screen, buttons] of buttonAudit) for (const button of buttons) {
    const match = button.background.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    const isGrayBackground = match && Math.max(...match.slice(1).map(Number)) - Math.min(...match.slice(1).map(Number)) < 15 && Number(match[1]) > 65;
    if (button.visible && isGrayBackground && !button.disabled) colorAnomalies.push({ screen, ...button });
  }
  const report = { generatedAt: new Date().toISOString(), browser: chrome, viewportWidths: widths, screenshots: results, javascriptErrors: errors, blockedOrMissingResources: resourceErrors, grayButtonBackgrounds: colorAnomalies, buttonAudits: Object.fromEntries(buttonAudit), interactionStates: Object.fromEntries(interactionAudit), visualFixtures: ['Os formulários de avaliação foram renderizados somente em memória, com os IDs demonstrativos já existentes; nenhuma avaliação ou dado de projeto foi persistido.'] };
  report.partnershipFlow = partnershipFlow;
  report.visualFixtures = ['Formulários de avaliação renderizados apenas para inspeção. O ciclo de projetos foi exercitado em perfil temporário e isolado; nenhum dado do navegador normal foi acessado ou alterado.'];
  await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ screenshots: results.length, viewports: widths, overflow: results.filter(item => item.horizontalOverflow), javascriptErrors: errors, grayButtonBackgrounds: colorAnomalies, output }));
  if (errors.length || results.some(item => item.horizontalOverflow) || partnershipFlow.checks.some(check => !check.passed)) process.exitCode = 1;
} finally {
  try { await browser?.send('Browser.close'); } catch {}
  page?.close(); browser?.close();
  if (child.exitCode === null) {
    await Promise.race([new Promise(resolveExit => child.once('exit', resolveExit)), new Promise(resolveDelay => setTimeout(resolveDelay, 3000))]);
    if (child.exitCode === null) child.kill();
  }
  await new Promise(resolveClose => server.close(resolveClose));
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 }).catch(() => {});
}

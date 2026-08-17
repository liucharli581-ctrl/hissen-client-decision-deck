import { readFile, writeFile } from 'node:fs/promises';
import { createHash, randomBytes, webcrypto } from 'node:crypto';
import { resolve } from 'node:path';

const sourcePath = process.env.DECK_SOURCE;
const password = process.env.DECK_PASSWORD;
const outputPath = resolve(process.env.DECK_OUTPUT || 'index.html');
const versionPath = resolve(process.env.DECK_VERSION_OUTPUT || 'version.json');
const iterations = 250_000;

if (!sourcePath) throw new Error('DECK_SOURCE must point to the approved plaintext deck.');
if (!password || password.length < 12) throw new Error('DECK_PASSWORD must contain at least 12 characters.');

const plaintext = await readFile(resolve(sourcePath));
const sourceSha256 = createHash('sha256').update(plaintext).digest('hex');
const salt = randomBytes(16);
const iv = randomBytes(12);
const material = await webcrypto.subtle.importKey(
  'raw',
  new TextEncoder().encode(password),
  'PBKDF2',
  false,
  ['deriveKey'],
);
const key = await webcrypto.subtle.deriveKey(
  { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
  material,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt'],
);
const ciphertext = Buffer.from(await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext));
const payload = {
  v: 1,
  kdf: 'PBKDF2-SHA-256',
  cipher: 'AES-256-GCM',
  iterations,
  salt: salt.toString('base64'),
  iv: iv.toString('base64'),
  data: ciphertext.toString('base64'),
};
const release = process.env.DECK_RELEASE || 'CLIENT-V1-PROTECTED-2026-08-17';
const generatedAt = new Date().toISOString();

const shell = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="robots" content="noindex,nofollow,noarchive,nosnippet,noimageindex">
  <meta name="referrer" content="no-referrer">
  <title>Hissen · 客户决策演示</title>
  <style>
    :root{--paper:#f4f4f1;--ink:#0a0a0a;--muted:#717171;--line:#c9c9c4;--ikb:#1238b0;--error:#b3261e;--pad:clamp(24px,4vw,72px)}
    *{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--paper);color:var(--ink);font-family:Arial,"Noto Sans SC","Microsoft YaHei",sans-serif}
    body{min-height:100svh;display:grid;grid-template-rows:auto 1fr auto;padding:28px var(--pad) 24px;overflow-x:hidden}
    header,footer{display:flex;justify-content:space-between;gap:20px;font:600 11px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}
    main{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(310px,.65fr);align-items:end;gap:clamp(48px,8vw,140px);padding:9vh 0 8vh;border-bottom:1px solid var(--line)}
    .kicker{margin:0 0 22px;color:var(--ikb);font:700 12px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.18em;text-transform:uppercase}
    h1{max-width:11ch;margin:0;font-size:clamp(46px,7.4vw,110px);font-weight:400;line-height:.94;letter-spacing:-.055em}
    .context{max-width:620px;margin:30px 0 0;color:var(--muted);font-size:clamp(15px,1.25vw,19px);line-height:1.65}
    form{border-top:4px solid var(--ink);padding-top:24px;align-self:end}
    label{display:block;margin-bottom:12px;font:700 12px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase}
    .field{display:grid;grid-template-columns:1fr auto;border-bottom:1px solid var(--ink)}
    input{min-width:0;border:0;background:transparent;padding:15px 0;color:var(--ink);font:400 18px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;outline:0}
    input:focus-visible{box-shadow:inset 0 -4px 0 var(--ikb)}
    button{border:0;background:var(--ikb);color:#fff;min-width:118px;padding:0 18px;font:700 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;cursor:pointer}
    button:hover{background:#0c2b8d}button:focus-visible{outline:3px solid var(--ink);outline-offset:3px}button:disabled{background:var(--muted);cursor:wait}
    .status{min-height:24px;margin:14px 0 0;color:var(--muted);font-size:13px;line-height:1.45}.status.error{color:var(--error)}
    .security{margin:30px 0 0;padding-left:18px;border-left:3px solid var(--ikb);color:var(--muted);font-size:12px;line-height:1.55}
    footer{padding-top:18px}.version{letter-spacing:.08em}
    @media(max-width:800px){body{padding-top:22px}main{grid-template-columns:1fr;align-items:center;padding:8vh 0 6vh}h1{max-width:9ch}.context{margin-top:22px}form{align-self:auto}footer{flex-direction:column}}
    @media(prefers-reduced-motion:no-preference){main>*{animation:enter .46s both}form{animation-delay:.08s}@keyframes enter{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}}
  </style>
</head>
<body>
  <header><span>Hissen / Strategy</span><span>Protected Presentation</span></header>
  <main>
    <section aria-labelledby="page-title">
      <p class="kicker">Internal decision support · 2026</p>
      <h1 id="page-title">客户决策演示</h1>
      <p class="context">这份材料用于讨论 361° 网站在不同业务准备度下可实现的页面、Listing 与功能。请输入访问密码后查看。</p>
    </section>
    <form id="unlock-form">
      <label for="password">Access password / 访问密码</label>
      <div class="field"><input id="password" name="password" type="password" autocomplete="current-password" required autofocus><button id="submit" type="submit">UNLOCK →</button></div>
      <p id="status" class="status" aria-live="polite">内容已加密；验证在当前设备中完成。</p>
      <p class="security">静态分享保护 · 请勿转发链接或密码。此页面不提供企业级身份认证与访问日志。</p>
    </form>
  </main>
  <footer><span>Hissen client decision deck</span><span class="version">${release}</span></footer>
  <script id="deck-payload" type="application/json">${JSON.stringify(payload)}</script>
  <script>
    const form=document.getElementById('unlock-form'),input=document.getElementById('password'),button=document.getElementById('submit'),status=document.getElementById('status');
    const payload=JSON.parse(document.getElementById('deck-payload').textContent);
    const bytes=value=>Uint8Array.from(atob(value),char=>char.charCodeAt(0));
    const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    async function unlock(password){
      const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
      const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes(payload.salt),iterations:payload.iterations},material,{name:'AES-GCM',length:256},false,['decrypt']);
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(payload.iv)},key,bytes(payload.data));
      return new TextDecoder().decode(plain);
    }
    form.addEventListener('submit',async event=>{
      event.preventDefault();button.disabled=true;input.disabled=true;status.className='status';status.textContent='正在验证并解密演示内容…';
      try{const deck=await unlock(input.value);document.open();document.write(deck);document.close()}
      catch(error){await pause(1100);button.disabled=false;input.disabled=false;input.value='';input.focus();status.className='status error';status.textContent='密码不正确，未显示任何演示内容。'}
    });
  </script>
</body>
</html>`;

await writeFile(outputPath, shell, 'utf8');
await writeFile(versionPath, `${JSON.stringify({
  schema: 'hissen.protected-deck/v1',
  release,
  sourceSha256,
  cipher: payload.cipher,
  kdf: payload.kdf,
  iterations,
  generatedAt,
}, null, 2)}\n`, 'utf8');

console.log(JSON.stringify({ outputPath, versionPath, sourceSha256, encryptedBytes: ciphertext.length }));

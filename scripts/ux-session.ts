const cdp = Bun.env.CDP_URL ?? 'http://127.0.0.1:9222';
const [action = 'snapshot', ...args] = Bun.argv.slice(2);
const targets = await (await fetch(`${cdp}/json/list`)).json() as Array<{ type: string; url: string; webSocketDebuggerUrl: string }>;
const page = targets.find(target => target.type === 'page' && target.url.startsWith('http://127.0.0.1:3000'))
  ?? targets.find(target => target.type === 'page');
if (!page) throw new Error('No browser tab is available. Start Chrome with --remote-debugging-port=9222.');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise<void>((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error('Chrome did not accept the debugging connection.')), 5000);
  socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
  socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Chrome debugging connection failed.')); }, { once: true });
});

let nextId = 0;
const pending = new Map<number, { resolve: (value: any) => void; reject: (error: Error) => void; timer: Timer }>();
socket.addEventListener('message', event => {
  const message = JSON.parse(String(event.data));
  const wait = pending.get(message.id);
  if (!wait) return;
  clearTimeout(wait.timer);
  pending.delete(message.id);
  if (message.error) wait.reject(new Error(message.error.message));
  else wait.resolve(message.result);
});

function call(method: string, params: Record<string, unknown> = {}): Promise<any> {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`${method} timed out`));
    }, 5000);
    pending.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression: string): Promise<any> {
  const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text ?? 'Page expression failed.');
  return result.result.value;
}

try {
  if (action === 'navigate') {
    await call('Page.navigate', { url: args[0] ?? 'http://127.0.0.1:3000/' });
  } else if (action === 'click') {
    const label = JSON.stringify(args.join(' '));
    const clicked = await evaluate(`(() => { const wanted = ${label}; const button = [...document.querySelectorAll('button')].find(item => item.innerText.trim() === wanted); if (!button) throw new Error('Button not found: ' + wanted); button.click(); return button.innerText.trim(); })()`);
    console.log(`Clicked: ${clicked}`);
  } else if (action === 'fill') {
    const selector = JSON.stringify(args[0]);
    const value = JSON.stringify(args.slice(1).join(' '));
    const filled = await evaluate(`(() => { const input = document.querySelector(${selector}); if (!input) throw new Error('Field not found'); input.focus(); input.value = ${value}; input.dispatchEvent(new Event('input', { bubbles: true })); return input.getAttribute('aria-label') || input.name || input.id; })()`);
    console.log(`Filled: ${filled}`);
  } else if (action === 'submit') {
    await evaluate(`document.querySelector(${JSON.stringify(args[0] ?? '#question-form')}).requestSubmit()`);
    console.log('Submitted.');
  } else if (action === 'snapshot') {
    console.log(await evaluate(`JSON.stringify({url:location.href,title:document.title,body:document.body.innerText,controls:[...document.querySelectorAll('button,input,textarea,select')].filter(e=>!e.closest('[hidden]')).map(e=>({tag:e.tagName,text:e.innerText,label:e.getAttribute('aria-label'),placeholder:e.getAttribute('placeholder'),value:e.value,disabled:e.disabled})),focus:document.activeElement?.outerHTML?.slice(0,300)})`));
  } else if (action === 'screenshot') {
    const shot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const path = args[0] ?? '/tmp/kyotsu-chatbot.png';
    await Bun.write(path, Buffer.from(shot.data, 'base64'));
    console.log(path);
  } else if (action === 'viewport') {
    await call('Emulation.setDeviceMetricsOverride', { width: Number(args[0]), height: Number(args[1]), deviceScaleFactor: 1, mobile: Number(args[0]) < 640 });
    console.log(`Viewport: ${args[0]}x${args[1]}`);
  } else if (action === 'click-text') {
    const text = JSON.stringify(args.join(' '));
    await evaluate(`(() => { const wanted = ${text}; const item = [...document.querySelectorAll('button,[role=button]')].find(element => element.textContent.trim() === wanted); if (!item) throw new Error('Choice not found: ' + wanted); item.click(); })()`);
    console.log(`Selected: ${args.join(' ')}`);
  } else if (action === 'evaluate') {
    console.log(await evaluate(args.join(' ')));
  } else {
    throw new Error('Use navigate, click, click-text, fill, submit, snapshot, screenshot, viewport, or evaluate.');
  }
} finally {
  for (const wait of pending.values()) clearTimeout(wait.timer);
  socket.close();
}

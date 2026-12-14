const root = document.documentElement;
const reader = document.querySelector<HTMLDetailsElement>('#reader')!;
const progress = document.getElementById('reading-progress')!;
const focusMode = document.querySelector<HTMLInputElement>('#focus-mode')!;
const content = document.querySelector<HTMLElement>('.sl-markdown-content');
const positionKey = 'reading:' + location.pathname;

function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* Storage may be disabled. */ }
}

document.addEventListener('click', (event) => {
  if (!reader.contains(event.target as Node)) reader.open = false;
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && reader.open) {
    reader.open = false;
    reader.querySelector('summary')?.focus();
  }
});

// Search by block position so margins, floating controls and images do not obscure the anchor.
const readingLine = 130;
function readingBlock() {
  if (!content) return;
  let low = 0;
  let high = content.children.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (content.children[mid]!.getBoundingClientRect().bottom < readingLine) low = mid + 1;
    else high = mid;
  }
  return content.children[low];
}

function reflow(change: () => void) {
  const block = scrollY > readingLine ? readingBlock() : undefined;
  const top = block?.getBoundingClientRect().top;
  change();
  if (block && top !== undefined) window.scrollBy(0, block.getBoundingClientRect().top - top);
  updateProgress();
}

for (const input of reader.querySelectorAll<HTMLInputElement>('input[name=size]')) {
  if (input.value === read('reading-size')) {
    input.checked = true;
    root.dataset.size = input.value;
  }
  input.onchange = () => {
    reflow(() => { root.dataset.size = input.value; });
    save('reading-size', input.value);
  };
}
focusMode.onchange = () => reflow(() => root.classList.toggle('immersive', focusMode.checked));

// Enhance the built-in TOCs without replacing their links or scroll tracking.
for (const toc of document.querySelectorAll('starlight-toc, mobile-starlight-toc')) {
  if (toc.querySelectorAll('a').length < 12) continue;
  const toggles = new Map<Element, HTMLButtonElement>();
  for (const list of toc.querySelectorAll('li > ul')) {
    const link = list.previousElementSibling!;
    const button = document.createElement('button');
    button.className = 'branch-toggle';
    button.setAttribute('aria-label', '展开或收起' + link.textContent);
    button.setAttribute('aria-expanded', 'false');
    button.onclick = () => button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    list.before(button);
    toggles.set(list.parentElement!, button);
  }
  function revealCurrent() {
    const current = toc.querySelector('a[aria-current=true]');
    if (!current) return;
    for (let item = current.closest('li'); item; item = item.parentElement?.closest('li') ?? null) {
      toggles.get(item)?.setAttribute('aria-expanded', 'true');
    }
    const pane = toc.closest('.right-sidebar');
    if (pane && !pane.matches(':hover, :focus-within')) {
      const rect = current.getBoundingClientRect();
      if (rect.top < 100 || rect.bottom > innerHeight - 40) pane.scrollTop += rect.top - innerHeight / 3;
    }
  }
  new MutationObserver(revealCurrent).observe(toc, { subtree: true, attributeFilter: ['aria-current'] });
  revealCurrent();
}

function updateProgress() {
  const range = root.scrollHeight - innerHeight;
  const fraction = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0;
  progress.style.transform = 'scaleX(' + fraction + ')';
}

// Offer a return point instead of overriding fragments or browser history restoration.
const saved = read(positionKey);
if (content && saved && !location.hash && !scrollY) {
  const [index, fraction] = saved.split(':').map(Number);
  const block = content.children[index!];
  if (block && Number.isFinite(fraction)) {
    const resume = document.createElement('button');
    resume.id = 'resume';
    resume.textContent = '继续上次阅读 ↓';
    document.getElementById('_top')?.after(resume);
    resume.onclick = () => {
      resume.remove();
      const rect = block.getBoundingClientRect();
      window.scrollBy(0, rect.top + rect.height * fraction! - readingLine);
    };
  }
}

function remember() {
  if (!content || scrollY < innerHeight / 2) return;
  const block = readingBlock();
  if (!block) return;
  const { top, height } = block.getBoundingClientRect();
  if (height) save(positionKey, Array.prototype.indexOf.call(content.children, block) + ':' + (readingLine - top) / height);
}
let last = scrollY;
let timer: number;
window.addEventListener('scroll', () => {
  updateProgress();
  if (Math.abs(scrollY - last) > 10 || scrollY < 120) {
    root.classList.toggle('reading-down', scrollY > 120 && scrollY > last);
    last = scrollY;
  }
  clearTimeout(timer);
  timer = window.setTimeout(remember, 400);
}, { passive: true });
window.addEventListener('pagehide', remember);
new ResizeObserver(updateProgress).observe(document.body);
updateProgress();

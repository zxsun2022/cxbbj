const root = document.documentElement;
const reader = document.querySelector<HTMLDivElement>('#reader')!;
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

const toggle = reader.querySelector<HTMLButtonElement>('#reader-toggle')!;
const panel = reader.querySelector<HTMLElement>('#reader-panel')!;
function setPanel(open: boolean) {
  toggle.setAttribute('aria-expanded', String(open));
  panel.inert = !open;
}
toggle.onclick = () => setPanel(panel.inert);
function dismiss(event: Event) {
  if (!panel.inert && !reader.contains(event.target as Node)) setPanel(false);
}
document.addEventListener('click', dismiss, true);
document.addEventListener('focusin', dismiss);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !panel.inert) {
    setPanel(false);
    toggle.focus();
  }
  if (!event.shiftKey || event.key.toLowerCase() !== 'f' || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.defaultPrevented || event.repeat || event.isComposing || document.querySelector('dialog[open]')) return;
  if (event.target instanceof HTMLElement &&
      (event.target.isContentEditable || event.target.closest('input:not(#focus-mode), textarea, select, [role="textbox"]'))) return;
  event.preventDefault();
  focusMode.click();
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

const sizes = reader.querySelectorAll<HTMLInputElement>('input[name=size]');
for (const input of sizes) {
  input.onchange = () => {
    reflow(() => { root.dataset.size = input.value; });
    save('reading-size', input.value);
  };
}
focusMode.onchange = () => {
  if (focusMode.checked) {
    document.querySelector<HTMLButtonElement>('starlight-menu-button[aria-expanded="true"] button')?.click();
  }
  reflow(() => root.classList.toggle('immersive', focusMode.checked));
};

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

// Keep the two native Starlight theme selectors and system mode in sync.
const themeSelect = document.querySelector<HTMLSelectElement>('starlight-theme-select select');
const papers = reader.querySelectorAll<HTMLInputElement>('input[name=paper]');
function showPaper() {
  const current = themeSelect?.value === 'auto' ? 'auto'
    : root.dataset.theme === 'dark' ? 'ink' : root.dataset.paper ?? 'paper';
  for (const input of papers) input.checked = input.value === current;
}
for (const input of papers) {
  input.onchange = () => {
    if (input.value === 'paper' || input.value === 'white') {
      root.dataset.paper = input.value;
      save('reading-paper', input.value);
    }
    const theme = input.value === 'auto' ? 'auto' : input.value === 'ink' ? 'dark' : 'light';
    if (themeSelect) {
      themeSelect.value = theme;
      themeSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
    showPaper();
  };
}
new MutationObserver(showPaper).observe(root, { attributeFilter: ['data-theme'] });
function syncControls() {
  for (const input of sizes) input.checked = input.value === (root.dataset.size ?? 'normal');
  focusMode.checked = root.classList.contains('immersive');
  showPaper();
}
syncControls();
// Browsers can restore stale form values after navigating through history.
window.addEventListener('pageshow', () => requestAnimationFrame(syncControls));

if (content) {
  for (const image of content.querySelectorAll('img')) {
    if (image.closest('a, button, [role=button]')) continue;
    const media = image.closest('picture') ?? image;
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'image-zoom';
    const description = image.alt.trim();
    trigger.setAttribute('aria-label', description ? '放大图片：' + description : '放大图片');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.onclick = () => openImage(image);
    media.before(trigger);
    trigger.append(media);
    if (image.title && !image.closest('figure') && trigger.matches('p > :only-child')) {
      const caption = document.createElement('span');
      caption.className = 'image-caption';
      caption.textContent = image.title;
      trigger.after(caption);
    }
  }
}

function openImage(image: HTMLImageElement) {
  const dialog = document.createElement('dialog');
  dialog.className = 'image-viewer';
  dialog.setAttribute('aria-label', image.alt || '图片预览');
  // Let the browser select a larger candidate from the original picture or srcset.
  const media = (image.closest('picture') ?? image).cloneNode(true) as HTMLElement;
  const preview = media instanceof HTMLImageElement ? media : media.querySelector('img')!;
  media.removeAttribute('id');
  preview.removeAttribute('id');
  preview.removeAttribute('width');
  preview.removeAttribute('height');
  preview.loading = 'eager';
  preview.sizes = '180vw';
  for (const source of media.querySelectorAll('source')) source.sizes = preview.sizes;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'viewer-close';
  close.textContent = '关闭';
  close.onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.className = 'preview-toggle';
  zoom.setAttribute('aria-label', '进一步放大图片');
  zoom.setAttribute('aria-pressed', 'false');
  zoom.onclick = () => {
    const expanded = dialog.classList.toggle('zoomed');
    zoom.setAttribute('aria-pressed', String(expanded));
  };
  zoom.append(media);
  dialog.onclose = () => dialog.remove();
  dialog.append(close, zoom);
  document.body.append(dialog);
  dialog.showModal();
}

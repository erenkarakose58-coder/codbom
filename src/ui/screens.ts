import type { Level, Section } from '../content/types';
import { escapeHtml, highlight } from '../editor/editor';
import type { GameEnd } from '../game/game';
import { TEMPOS, type Tempo } from '../game/pace';

/** What Esc does on the screen that was just rendered. */
export interface ScreenKeys {
  escape?: () => void;
  keys?: Record<string, () => void>;
}

function mount(root: HTMLElement, html: string, actions: Record<string, () => void>): void {
  root.innerHTML = html;
  root.querySelectorAll<HTMLElement>('[data-action]').forEach((el) => {
    const action = actions[el.dataset.action ?? ''];
    if (action) el.addEventListener('click', action);
  });
  root.querySelector<HTMLElement>('[autofocus]')?.focus();
}

export function starsHtml(count: number, big = false): string {
  const stars = [0, 1, 2].map((i) => (i < count ? '★' : '<span class="off">★</span>')).join('');
  return `<span class="stars ${big ? 'big' : ''}" aria-label="${count} yıldız">${stars}</span>`;
}

export function renderMenu(root: HTMLElement, a: { start: () => void; settings: () => void }): ScreenKeys {
  mount(
    root,
    `<div class="menu">
      <div class="logo-mark">&lt;|&gt;</div>
      <h1 class="logo">codbom</h1>
      <p class="tag">Kodu yazarak öğren.</p>
      <p class="card-less desc" style="color:var(--muted);line-height:1.6">Düşen kod satırlarını yaz, böcekleri vur, programını satır satır kur. HTML, CSS ve JavaScript, sıfırdan.</p>
      <div class="btn-row">
        <button class="btn primary" data-action="start" autofocus>Başla <kbd>Enter</kbd></button>
        <button class="btn" data-action="settings">Ayarlar</button>
      </div>
      <p class="foot">Fiziksel klavye gerekir · İlerlemen bu tarayıcıda saklanır</p>
    </div>`,
    { start: a.start, settings: a.settings },
  );
  return {};
}

export function renderSettings(
  root: HTMLElement,
  current: { tempo: Tempo; sound: boolean },
  a: { tempo: (t: Tempo) => void; sound: (on: boolean) => void; back: () => void },
): ScreenKeys {
  const hints: Record<Tempo, string> = {
    slow: 'Dakikada ~10 kelime. Yeni başlıyorsan bununla başla.',
    normal: 'Dakikada ~20 kelime. Tuşları bulmaya alıştıysan.',
    fast: 'Dakikada ~35 kelime. Kendini zorlamak için.',
  };
  const tempos = (Object.keys(TEMPOS) as Tempo[])
    .map(
      (t) =>
        `<button type="button" data-action="tempo-${t}" aria-pressed="${t === current.tempo}"><b>${TEMPOS[t].label}</b><span>${hints[t]}</span></button>`,
    )
    .join('');
  const actions: Record<string, () => void> = { back: a.back };
  (Object.keys(TEMPOS) as Tempo[]).forEach((t) => (actions[`tempo-${t}`] = () => a.tempo(t)));
  actions['sound-on'] = () => a.sound(true);
  actions['sound-off'] = () => a.sound(false);
  mount(
    root,
    `<div class="card">
      <button class="back" data-action="back">← Geri</button>
      <h2>Ayarlar</h2>
      <div class="label">Tempo</div>
      <div class="seg">${tempos}</div>
      <div class="label">Ses</div>
      <div class="seg" style="grid-template-columns:repeat(2,1fr)">
        <button type="button" data-action="sound-on" aria-pressed="${current.sound}"><b>Açık</b><span>Lazer ve patlama sesleri</span></button>
        <button type="button" data-action="sound-off" aria-pressed="${!current.sound}"><b>Kapalı</b><span>Sessiz oyna</span></button>
      </div>
    </div>`,
    actions,
  );
  return { escape: a.back };
}

export interface SectionCard {
  section: Section;
  unlocked: boolean;
  stars: number;
  lockedReason: string;
}

export function renderSections(root: HTMLElement, cards: SectionCard[], a: { pick: (i: number) => void; back: () => void }): ScreenKeys {
  const actions: Record<string, () => void> = { back: a.back };
  const tiles = cards
    .map((c, i) => {
      actions[`pick-${i}`] = () => a.pick(i);
      return `<button class="tile" data-action="pick-${i}" ${c.unlocked ? '' : 'disabled'} ${i === 0 ? 'autofocus' : ''}>
        <span class="num">${String(i + 1).padStart(2, '0')}</span>
        <span class="big">${escapeHtml(c.section.title)}</span>
        <span class="small">${escapeHtml(c.section.tagline)}</span>
        <span class="bottom">${
          c.unlocked
            ? `<span>${c.section.levels.length} seviye</span><span class="stars">★ ${c.stars}/${c.section.levels.length * 3}</span>`
            : `<span>🔒 ${escapeHtml(c.lockedReason)}</span>`
        }</span>
      </button>`;
    })
    .join('');
  mount(
    root,
    `<div class="card wide">
      <button class="back" data-action="back">← Ana menü</button>
      <div class="eyebrow">Bölümler</div>
      <h2>Ne öğrenmek istiyorsun?</h2>
      <div class="grid sections">${tiles}</div>
    </div>`,
    actions,
  );
  return { escape: a.back };
}

export interface LevelCard {
  level: Level;
  unlocked: boolean;
  stars: number;
}

export function renderLevels(
  root: HTMLElement,
  section: Section,
  cards: LevelCard[],
  a: { pick: (i: number) => void; back: () => void },
): ScreenKeys {
  const actions: Record<string, () => void> = { back: a.back };
  const firstOpen = Math.max(0, cards.findIndex((c) => c.unlocked && c.stars === 0));
  const tiles = cards
    .map((c, i) => {
      actions[`pick-${i}`] = () => a.pick(i);
      return `<button class="tile" data-action="pick-${i}" ${c.unlocked ? '' : 'disabled'} ${i === firstOpen ? 'autofocus' : ''}>
        <span class="num">${section.id.toUpperCase()} · ${i + 1}</span>
        <span class="name">${escapeHtml(c.level.title)}</span>
        <span class="small">${escapeHtml(c.level.intro)}</span>
        <span class="bottom">${c.unlocked ? starsHtml(c.stars) : '<span>🔒 Kilitli</span>'}</span>
      </button>`;
    })
    .join('');
  mount(
    root,
    `<div class="card wide">
      <button class="back" data-action="back">← Bölümler</button>
      <div class="eyebrow">${escapeHtml(section.title)}</div>
      <h2>Seviye seç</h2>
      <div class="grid levels">${tiles}</div>
    </div>`,
    actions,
  );
  return { escape: a.back };
}

export function renderIntro(root: HTMLElement, section: Section, level: Level, a: { start: () => void; back: () => void }): ScreenKeys {
  mount(
    root,
    `<div class="card">
      <button class="back" data-action="back">← Seviyeler</button>
      <div class="eyebrow">${escapeHtml(section.title)}</div>
      <h2>${escapeHtml(level.title)}</h2>
      <p>${escapeHtml(level.intro)}</p>
      <ul class="howto">
        <li><span class="k">yaz</span><span><b>Düşen kodu aynen yaz.</b> Her doğru harf bir atış.</span></li>
        <li><span class="k">↓</span><span>Vurduğun satır sağdaki editörde <b>kendi yerine</b> oturur.</span></li>
        <li><span class="k">⌫</span><span>Yanlış hedefe başladıysan Backspace ile geri al.</span></li>
        <li><span class="k">Esc</span><span>Duraklat. Yere değen satır gövdeden 1 can götürür.</span></li>
      </ul>
      <div class="btn-row" style="justify-content:flex-start">
        <button class="btn primary" data-action="start" autofocus>Başla <kbd>Enter</kbd></button>
      </div>
    </div>`,
    { start: a.start, back: a.back },
  );
  return { escape: a.back };
}

export function renderPause(root: HTMLElement, a: { resume: () => void; restart: () => void; quit: () => void }): ScreenKeys {
  mount(
    root,
    `<div class="card">
      <div class="eyebrow">Duraklatıldı</div>
      <h2>Mola</h2>
      <p>Hazır olduğunda kaldığın yerden devam et.</p>
      <div class="btn-row" style="justify-content:flex-start">
        <button class="btn primary" data-action="resume" autofocus>Devam <kbd>Esc</kbd></button>
        <button class="btn" data-action="restart">Yeniden başla <kbd>R</kbd></button>
        <button class="btn" data-action="quit">Seviyeler</button>
      </div>
      <p class="foot" style="margin:16px 0 0;font-size:12.5px">M: sesi aç/kapat</p>
    </div>`,
    a,
  );
  return { escape: a.resume, keys: { r: a.restart, R: a.restart } };
}

export function renderResult(
  root: HTMLElement,
  section: Section,
  level: Level,
  result: GameEnd,
  hasNext: boolean,
  a: { retry: () => void; next: () => void; levels: () => void },
): ScreenKeys {
  const explain = level.lines
    .map(
      (line) =>
        `<div class="row"><code>${'  '.repeat(line.indent ?? 0)}${highlight(line.code, section.lang)}</code><span>${escapeHtml(line.explain)}</span></div>`,
    )
    .join('');
  const title = result.finished ? 'Program tamam!' : 'Gemi düştü';
  const sub = result.finished
    ? 'Programın çalıştı. Sağda çıktısını görüyorsun. Satırların ne yaptığına bir göz at:'
    : 'Bu sefer olmadı. Tempo zorluyorsa Ayarlar\'dan Yavaş\'ı seçebilirsin.';
  const showNext = result.finished && hasNext;
  mount(
    root,
    `<div class="card wide">
      <div class="eyebrow">${escapeHtml(section.title)} · ${escapeHtml(level.title)}</div>
      <h2>${title}</h2>
      ${starsHtml(result.stars, true)}
      <div class="stats-row">
        <div><b>${result.wpm}</b><span>WPM</span></div>
        <div><b>${Math.round(result.accuracy * 100)}%</b><span>Doğruluk</span></div>
        <div><b>${result.score}</b><span>Puan</span></div>
      </div>
      <p>${sub}</p>
      ${result.finished ? `<div class="explain">${explain}</div>` : ''}
      <div class="btn-row" style="justify-content:flex-start">
        ${showNext ? '<button class="btn primary" data-action="next" autofocus>Sonraki seviye <kbd>Enter</kbd></button>' : ''}
        <button class="btn ${showNext ? '' : 'primary'}" data-action="retry" ${showNext ? '' : 'autofocus'}>Tekrar oyna <kbd>R</kbd></button>
        <button class="btn" data-action="levels">Seviyeler <kbd>Esc</kbd></button>
      </div>
    </div>`,
    a,
  );
  return { escape: a.levels, keys: { r: a.retry, R: a.retry } };
}

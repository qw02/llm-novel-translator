import { DomainAdapter } from '../DomainAdapter.js';

export class FreewebnovelAdapter extends DomainAdapter {
  constructor() {
    super();
    this.paragraphs = [];
  }

  /**
   * @type {string[]}
   */
  static matchPatterns = [
    'https://freewebnovel.com/novel/*',
    'https://www.freewebnovel.com/novel/*',
  ];

  getId() {
    return 'freewebnovel';
  }

  /** Series id = slug книги из URL, глоссарий будет общим для всех глав серии. */
  getSeriesId() {
    const { pathname } = window.location;
    const segments = pathname.split('/').filter(Boolean);
    // ['novel', '<slug>', 'chapter-NN']
    if (segments[0] === 'novel' && segments.length >= 2) {
      return segments[1];
    }
    return 'freewebnovel-fallback';
  }

  extractText() {
    const container = document.getElementById('article');
    if (!container) return [];

    const candidates = container.querySelectorAll('h4, p');
    const paragraphs = [];
    let index = 0;

    for (const el of candidates) {
      // Пропускаем рекламные и translate-no блоки (skiptranslate, translate="no")
      if (el.closest('.skiptranslate')) continue;
      if (el.closest('[translate="no"]')) continue;
      // Пропускаем вложенные блоки (на случай рекламных вставок внутри)
      if (el.parentElement && el.parentElement.closest('#article p, #article h4')) {
        if (el.closest('#article p') !== el) continue;
      }

      const text = this._normalizeText(el.textContent || '');
      if (!text) continue;

      const id = this.ensureElementParagraphId(el, index, { injectIfMissing: true });
      paragraphs.push({ id, index, text });
      index += 1;
    }

    this.paragraphs = paragraphs;
    return paragraphs;
  }

  replaceText(items, config) {
    for (const item of items) {
      if (item.translatedText === undefined) continue;

      const el = document.querySelector('.' + CSS.escape(item.id));
      if (!el) continue;

      if (item.translatedText === null) {
        el.style.display = 'none';
      } else {
        el.textContent = item.translatedText;
        el.classList.add(DomainAdapter.CSS_EXT_CLASS);
      }
    }
  }

  _normalizeText(raw) {
    return raw
      .replace(/\u00A0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }
}

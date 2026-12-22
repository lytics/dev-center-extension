// Static tagLink script for Chrome extension
class TagLinkInternal {
  constructor() {
    this.init();
  }

  init() {
    this.printBoiler();
    this.emitLog('tag', { msg: 'initialized' });
    this.jstagReady();
    this.addListeners();
  }

  retryCount = 0;
  // Poll for ~30s: SPAs often inject jstag only after their own boot/auth, which routinely
  // takes longer than a few seconds.
  maxRetry = 16;
  retryInterval = 2000;
  loadedCheckInterval = 500;
  loadedMaxChecks = 20;

  addListeners() {
    const onMessage = event => {
      // Only this page's own window talks to tagLink. On file:// and sandboxed pages both origins are
      // 'null', while location.origin is not.
      if (event.source !== window || event.origin !== window.origin) return;
      switch (event.data.action) {
        case 'getConfig':
          this.emitLog('tag', 'get config');
          this.getConfig();
          break;
        case 'getEntity':
          this.emitLog('tag', 'get entity');
          this.getEntity();
          break;
        case 'getUID':
          this.emitLog('tag', 'get UID');
          break;
        case 'getExperiences':
          this.emitLog('tag', 'get experiences');
          break;
        case 'getJstagStatus':
          // The content script runs in an isolated world and cannot read window.jstag itself.
          window.postMessage(
            { action: 'jstagStatus', requestId: event.data.requestId, available: this.jstagExist() },
            '/',
          );
          break;
        default:
          // this.emitLog('tag', `invalid action: ${event.data.action}`);
          break;
      }
    };
    window.addEventListener('message', onMessage);
  }

  emitLog(name, payload) {
    console.log(`lyticsdev ::: ${name} ::`, payload);
  }

  jstagReady() {
    this.retryCount++;
    if (this.retryCount >= this.maxRetry) {
      this.emitLog('tag', { msg: 'max retry reached' });
      return;
    }
    // Require jstag.call, not just window.jstag: some loaders assign a bare `{ config: {} }`
    // placeholder before the tag script has loaded.
    if (this.jstagExist()) {
      this.emitLog('tag', 'found jstag');
      this.getConfig();
      this.getEntity();
    } else {
      this.emitLog('tag', { msg: 'jstag not found trying again in 2 seconds', retryCount: this.retryCount });
      setTimeout(() => this.jstagReady(), this.retryInterval);
    }
  }

  jstagExist() {
    return typeof window.jstag !== 'undefined' && window.jstag !== null && typeof window.jstag.call === 'function';
  }

  // Runs callback once the tag script has initialized, so jstag.config is the resolved config
  // rather than the install snippet's. jstag v3 sets jstag.isLoaded; tags without that flag
  // fall back to entityReady.
  whenTagLoaded(callback) {
    let checks = 0;
    const check = () => {
      if (window.jstag && window.jstag.isLoaded === true) {
        callback();
        return;
      }
      checks++;
      if (checks >= this.loadedMaxChecks) {
        window.jstag.call('entityReady', () => callback());
        return;
      }
      setTimeout(check, this.loadedCheckInterval);
    };
    check();
  }

  getConfig() {
    if (!this.jstagExist()) return;

    // Do not gate on entityReady: it never fires when the tag runs with entity.preload disabled,
    // which left the extension without a config on those sites.
    this.whenTagLoaded(() => {
      try {
        this.dispatchEvent('config', window.jstag.config);
      } catch (err) {
        this.emitLog('tag', { msg: 'failed to read config', error: String(err) });
      }
    });
  }

  getEntity() {
    if (!this.jstagExist()) return;

    window.jstag.call('entityReady', entity => {
      window.jstag.getid(id => {
        try {
          entity.data._uid = id;
          this.dispatchEvent('entity', entity);
        } catch (err) {
          this.emitLog('tag', { msg: 'failed to read entity', error: String(err) });
        }
      });
    });
  }

  printBoiler() {
    console.log(`
    ============================================================
    ============================================================
    _        _   _       
    | |  _  _| |_(_)__ ___
    | |_| || |  _| / _(_-<
    |____\\_, |\\__|_\\__/__/
         |__/             
    ============================================================
    Lytics Developer Tools Extension Active
    ============================================================
    `);
  }

  safeClone(value, seen = new WeakSet()) {
    if (value === null || typeof value !== 'object') {
      return typeof value === 'bigint' ? value.toString() : value;
    }

    try {
      if (value === value.window || value.self === value) return undefined;
    } catch {
      return undefined;
    }

    // Walk arrays and ordinary object data, including class instances: jstag's entity is one, and
    // JSON.stringify serializes those too. Skip everything else - DOM nodes, Window, Map/Set, promises,
    // etc. report a different tag and can reach huge or exotic graphs (e.g. a DOM element's
    // ownerDocument/parentNode chain).
    let tag;
    try {
      tag = Object.prototype.toString.call(value);
    } catch {
      return undefined; // cross-origin object
    }
    if (tag === '[object Date]') {
      return Number.isNaN(value.getTime()) ? null : value.toISOString();
    }
    if (!Array.isArray(value) && tag !== '[object Object]') {
      return undefined;
    }

    if (seen.has(value)) return undefined;
    seen.add(value);

    if (Array.isArray(value)) return value.map(v => this.safeClone(v, seen));

    // Own enumerable keys only, like JSON.stringify (a class's methods and getters live on its prototype)
    const out = {};
    for (const key of Object.keys(value)) {
      try {
        const v = value[key];
        if (typeof v !== 'function') out[key] = this.safeClone(v, seen);
      } catch {
        // skip unreadable (cross-origin) property
      }
    }
    return out;
  }

  dispatchEvent(name, payload) {
    try {
      const customEvent = new CustomEvent(name, {
        detail: {
          data: JSON.stringify(this.safeClone(payload)),
        },
      });
      document.dispatchEvent(customEvent);
    } catch (err) {
      this.emitLog('tag', { msg: 'failed to serialize payload', name, error: String(err) });
    }
  }
}

// Initialize TagLink
if (typeof window.TagLink === 'undefined') {
  window.TagLink = new TagLinkInternal();
}

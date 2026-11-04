const HISTORY_INDEX = '__adminNavigationIndex';

interface NavigationOptions {
  window: Window;
  document: Document;
  isDirty: () => boolean;
  isBusy: () => boolean;
  navigate: (href: string) => void;
  onBlocked: (action: () => void) => void;
  onLeave?: () => void;
}

function indexOf(state: unknown): number | undefined {
  if (!state || typeof state !== 'object') return undefined;
  const index = (state as Record<string, unknown>)[HISTORY_INDEX];
  return typeof index === 'number' && Number.isFinite(index) ? index : undefined;
}

function stamp(state: unknown, index: number) {
  return { ...(state && typeof state === 'object' ? state : {}), [HISTORY_INDEX]: index };
}

// Preserve Next's state and history entries. A blocked traversal is restored
// before the router sees popstate; approval replays the original delta once.
export class UnsavedNavigationService {
  private currentIndex = 0;
  private currentUrl = '';
  private restoring: { action?: () => void } | null = null;
  private approvedPop = false;
  private allowUnload = false;
  private unloadAttached = false;
  private originalPush?: History['pushState'];
  private originalReplace?: History['replaceState'];
  private wrappedPush?: History['pushState'];
  private wrappedReplace?: History['replaceState'];

  constructor(private readonly options: NavigationOptions) {}

  start() {
    const { window: win, document: doc } = this.options;
    const history = win.history;
    this.currentIndex = indexOf(history.state) ?? 0;
    this.currentUrl = win.location.href;
    const push = history.pushState;
    const replace = history.replaceState;
    this.originalPush = push;
    this.originalReplace = replace;
    replace.call(history, stamp(history.state, this.currentIndex), '', this.currentUrl);
    this.wrappedPush = (state: unknown, unused: string, url?: string | URL | null) => {
      const nextIndex = this.currentIndex + 1;
      push.call(history, stamp(state, nextIndex), unused, url);
      this.currentIndex = nextIndex;
      this.currentUrl = win.location.href;
    };
    this.wrappedReplace = (state: unknown, unused: string, url?: string | URL | null) => {
      replace.call(history, stamp(state, this.currentIndex), unused, url);
      this.currentUrl = win.location.href;
    };
    history.pushState = this.wrappedPush;
    history.replaceState = this.wrappedReplace;
    doc.addEventListener('click', this.handleClick, true);
    win.addEventListener('popstate', this.handlePopState, true);
    this.refresh();
  }

  refresh() {
    const needed = this.options.isDirty() || this.options.isBusy();
    if (needed === this.unloadAttached) return;
    this.unloadAttached = needed;
    if (needed) this.options.window.addEventListener('beforeunload', this.handleBeforeUnload);
    else this.options.window.removeEventListener('beforeunload', this.handleBeforeUnload);
  }

  stop() {
    const { window: win, document: doc } = this.options;
    doc.removeEventListener('click', this.handleClick, true);
    win.removeEventListener('popstate', this.handlePopState, true);
    win.removeEventListener('beforeunload', this.handleBeforeUnload);
    if (win.history.pushState === this.wrappedPush && this.originalPush)
      win.history.pushState = this.originalPush;
    if (win.history.replaceState === this.wrappedReplace && this.originalReplace)
      win.history.replaceState = this.originalReplace;
  }

  navigateTo(href: string) {
    const { window: win } = this.options;
    const destination = new URL(href, win.location.href);
    if (!['http:', 'https:'].includes(destination.protocol)) return;
    const action = () => {
      if (this.options.isBusy()) return;
      this.options.onLeave?.();
      if (destination.origin === new URL(win.location.href).origin) {
        this.options.navigate(`${destination.pathname}${destination.search}${destination.hash}`);
      } else {
        this.allowUnload = true;
        win.location.assign(destination.href);
      }
    };
    if (this.options.isBusy()) return;
    if (this.options.isDirty() && !this.samePage(destination.href, win.location.href))
      this.options.onBlocked(action);
    else action();
  }

  private samePage(left: string, right: string) {
    const a = new URL(left);
    const b = new URL(right);
    return a.origin === b.origin && a.pathname === b.pathname && a.search === b.search;
  }

  private handleBeforeUnload = (event: BeforeUnloadEvent) => {
    if (this.allowUnload || (!this.options.isDirty() && !this.options.isBusy())) return;
    event.preventDefault();
    event.returnValue = '';
  };

  private handleClick = (event: MouseEvent) => {
    if (
      (!this.options.isDirty() && !this.options.isBusy()) ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const target = event.target as Element | null;
    const anchor =
      typeof target?.closest === 'function' ? target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!anchor || (anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download'))
      return;
    const destination = new URL(anchor.href, this.options.window.location.href);
    if (
      !['http:', 'https:'].includes(destination.protocol) ||
      this.samePage(destination.href, this.options.window.location.href)
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.navigateTo(destination.href);
  };

  private handlePopState = (event: PopStateEvent) => {
    if (this.restoring) {
      event.stopImmediatePropagation();
      const { action } = this.restoring;
      this.restoring = null;
      if (action) this.options.onBlocked(action);
      return;
    }
    const targetIndex = indexOf(event.state);
    if (this.approvedPop) {
      this.approvedPop = false;
      this.currentIndex = targetIndex ?? this.currentIndex;
      this.currentUrl = this.options.window.location.href;
      return;
    }
    const win = this.options.window;
    if (
      (!this.options.isDirty() && !this.options.isBusy()) ||
      this.samePage(this.currentUrl, win.location.href)
    ) {
      this.currentIndex = targetIndex ?? this.currentIndex;
      this.currentUrl = win.location.href;
      return;
    }
    // Entries from a previous document are protected by native beforeunload.
    if (targetIndex === undefined || targetIndex === this.currentIndex) return;
    const delta = targetIndex - this.currentIndex;
    event.stopImmediatePropagation();
    this.restoring = {
      action: this.options.isBusy()
        ? undefined
        : () => {
            if (this.options.isBusy()) return;
            this.options.onLeave?.();
            this.approvedPop = true;
            win.history.go(delta);
          },
    };
    win.history.go(-delta);
  };
}

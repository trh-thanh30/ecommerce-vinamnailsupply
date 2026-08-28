'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  readProductFeedSession,
  writeProductFeedSession,
  type ProductFeedSessionV1,
} from '@/lib/product-feed-session';

type ProductFeedUiState = Omit<ProductFeedSessionV1, 'version' | 'loadedPageCount' | 'scrollY'>;

type RestoreTarget = Pick<ProductFeedSessionV1, 'loadedPageCount' | 'scrollY'>;

const MAX_SCROLL_RESTORE_FRAMES = 60;

interface UseProductFeedHydrationOptions {
  storageKey: string;
  onRestore: (state: ProductFeedSessionV1) => void;
}

export function useProductFeedHydration({ storageKey, onRestore }: UseProductFeedHydrationOptions) {
  const onRestoreRef = useRef(onRestore);
  const restoredKeyRef = useRef<string | null>(null);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<RestoreTarget>({
    loadedPageCount: 1,
    scrollY: 0,
  });

  onRestoreRef.current = onRestore;

  useEffect(() => {
    if (restoredKeyRef.current === storageKey) return;

    const stored = readProductFeedSession(storageKey);
    if (stored) {
      onRestoreRef.current(stored);
      setRestoreTarget({
        loadedPageCount: stored.loadedPageCount,
        scrollY: stored.scrollY,
      });
    } else {
      setRestoreTarget({ loadedPageCount: 1, scrollY: 0 });
    }

    restoredKeyRef.current = storageKey;
    setHydratedKey(storageKey);
  }, [storageKey]);

  return {
    isHydrated: hydratedKey === storageKey,
    restoreTarget,
  };
}

interface UseProductFeedRestorationOptions {
  storageKey: string;
  state: ProductFeedUiState;
  fetchNextPage: () => Promise<unknown>;
  hasNextPage?: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  loadedPageCount: number;
  renderedItemCount: number;
  restoreTarget: RestoreTarget;
  enabled: boolean;
}

export function useProductFeedRestoration({
  storageKey,
  state,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  loadedPageCount,
  renderedItemCount,
  restoreTarget,
  enabled,
}: UseProductFeedRestorationOptions) {
  const stateRef = useRef(state);
  const loadedPageCountRef = useRef(loadedPageCount);
  const replayRequestRef = useRef(false);
  const replayCancelledRef = useRef(false);
  const [isReplayCancelled, setIsReplayCancelled] = useState(false);
  const scrollRestoreFrameRef = useRef<number | null>(null);
  const scrollRestoredKeyRef = useRef<string | null>(null);
  const previousStateRef = useRef<{ key: string; signature: string } | null>(null);

  stateRef.current = state;
  loadedPageCountRef.current = loadedPageCount;

  const persist = useCallback(
    (pageCount: number, scrollY: number, nextState = stateRef.current) => {
      writeProductFeedSession(storageKey, {
        version: 1,
        ...nextState,
        loadedPageCount: Math.max(1, pageCount),
        scrollY: Math.max(0, scrollY),
      });
    },
    [storageKey],
  );

  const recordLoadedPageCount = useCallback(
    (count: number) => {
      persist(count, typeof window === 'undefined' ? 0 : window.scrollY);
    },
    [persist],
  );

  const resetFeedSession = useCallback(() => {
    replayCancelledRef.current = true;
    setIsReplayCancelled(true);
    replayRequestRef.current = false;
    if (typeof window !== 'undefined' && scrollRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(scrollRestoreFrameRef.current);
      scrollRestoreFrameRef.current = null;
    }
    scrollRestoredKeyRef.current = null;
    persist(1, 0);
  }, [persist]);

  useEffect(() => {
    if (!enabled) return;

    const signature = JSON.stringify(state);
    const previous = previousStateRef.current;
    if (!previous || previous.key !== storageKey) {
      previousStateRef.current = { key: storageKey, signature };
      return;
    }

    if (previous.signature !== signature) {
      previousStateRef.current = { key: storageKey, signature };
      persist(1, 0, state);
    }
  }, [enabled, persist, state, storageKey]);

  useEffect(() => {
    replayRequestRef.current = false;
    replayCancelledRef.current = false;
    setIsReplayCancelled(false);
    if (scrollRestoreFrameRef.current !== null) {
      window.cancelAnimationFrame(scrollRestoreFrameRef.current);
      scrollRestoreFrameRef.current = null;
    }
    scrollRestoredKeyRef.current = null;
  }, [restoreTarget.loadedPageCount, restoreTarget.scrollY, storageKey]);

  useEffect(() => {
    if (
      !enabled ||
      loadedPageCount === 0 ||
      isFetchingNextPage ||
      isFetchNextPageError ||
      replayRequestRef.current
    ) {
      return;
    }

    const targetPageCount = replayCancelledRef.current ? 1 : restoreTarget.loadedPageCount;
    const targetScrollY = replayCancelledRef.current ? 0 : restoreTarget.scrollY;

    if (loadedPageCount < targetPageCount && hasNextPage) {
      replayRequestRef.current = true;
      void fetchNextPage().finally(() => {
        replayRequestRef.current = false;
      });
      return;
    }

    const replayFinished = loadedPageCount >= targetPageCount || hasNextPage === false;
    if (!replayFinished || scrollRestoredKeyRef.current === storageKey) return;

    let attempt = 0;
    const attemptRestoreScroll = () => {
      const canReachStoredScroll =
        targetScrollY === 0 ||
        document.documentElement.scrollHeight >= targetScrollY + window.innerHeight;

      if (canReachStoredScroll) {
        window.scrollTo({ top: targetScrollY, behavior: 'instant' });
        scrollRestoredKeyRef.current = storageKey;
        scrollRestoreFrameRef.current = null;
        return;
      }

      attempt += 1;
      if (attempt >= MAX_SCROLL_RESTORE_FRAMES) {
        scrollRestoredKeyRef.current = storageKey;
        scrollRestoreFrameRef.current = null;
        return;
      }

      scrollRestoreFrameRef.current = window.requestAnimationFrame(attemptRestoreScroll);
    };

    attemptRestoreScroll();

    return () => {
      if (scrollRestoreFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollRestoreFrameRef.current);
        scrollRestoreFrameRef.current = null;
      }
    };
  }, [
    enabled,
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
    loadedPageCount,
    renderedItemCount,
    restoreTarget,
    storageKey,
  ]);

  useEffect(() => {
    if (!enabled) return;

    let frame: number | null = null;
    const persistCurrentPosition = () => {
      persist(loadedPageCountRef.current, window.scrollY);
    };
    const handleScroll = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        persistCurrentPosition();
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pagehide', persistCurrentPosition);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pagehide', persistCurrentPosition);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [enabled, persist]);

  return {
    recordLoadedPageCount,
    resetFeedSession,
    isRestoringFeed:
      enabled &&
      !isReplayCancelled &&
      !isFetchNextPageError &&
      loadedPageCount < restoreTarget.loadedPageCount &&
      hasNextPage === true,
  };
}

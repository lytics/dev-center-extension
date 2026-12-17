/**
 * Internal hook for syncing domain state from storage
 * Handles loading and subscribing to domain state updates
 */

import { useState, useEffect } from 'react';
import domainStateStore, { DomainState } from '@src/shared/storages/tabStateStorage';

interface UseDomainStateSyncReturn {
  state: DomainState | null;
  isLoading: boolean;
}

interface LoadedDomainState {
  domain: string;
  state: DomainState | null;
}

/**
 * Custom hook to load and sync domain state from storage
 * Automatically subscribes to real-time updates
 *
 * The state returned always belongs to `domain`. When the tab moves to another site, the new domain arrives
 * before its state is read, and returning the old site's state in between would pair it with the new page
 * (for example, asking the old site's Lytics account about the new page). Until the new domain's state is
 * read, state is null and isLoading is true.
 *
 * @param domain - Domain name to load state for
 * @returns Domain state and loading status
 */
export const useDomainStateSync = (domain: string): UseDomainStateSyncReturn => {
  const [loaded, setLoaded] = useState<LoadedDomainState | null>(null);

  useEffect(() => {
    // Early return if no domain
    if (!domain) return;

    // A read can finish after the domain has changed again: drop it instead of showing it.
    let isCurrent = true;

    /**
     * Loads domain state from storage
     */
    const loadDomainState = async () => {
      const domainState = await domainStateStore.getDomainState(domain);
      if (isCurrent) {
        setLoaded({ domain, state: domainState });
      }
    };

    // Initial load
    loadDomainState();

    // Subscribe to real-time updates
    const unsubscribe = domainStateStore.subscribe(loadDomainState);

    // Cleanup subscription on unmount or domain change
    return () => {
      isCurrent = false;
      unsubscribe();
    };
  }, [domain]); // Re-run when domain changes

  const isForDomain = loaded !== null && loaded.domain === domain;
  return {
    state: isForDomain ? loaded.state : null,
    isLoading: Boolean(domain) && !isForDomain,
  };
};

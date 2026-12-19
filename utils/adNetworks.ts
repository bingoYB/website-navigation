import type { NetworkCreative } from "./ads";

/**
 * Mounts one network ad unit into its reserved box. Return a cleanup function
 * when the unit has to be torn down on navigation.
 */
export type NetworkLoader = (
  container: HTMLElement,
  unit: NetworkCreative,
) => void | (() => void);

// Entry point for third-party ad networks (kind: "network" creatives). None
// is wired up and no third-party script is loaded: a network creative is
// skipped until its provider has a loader here. Before adding one, publish a
// privacy notice covering the network and its cookies, ask for consent where
// required, honor DNT/GPC, and serve public/ads.txt for the provider.
export const networks: Partial<Record<string, NetworkLoader>> = {};

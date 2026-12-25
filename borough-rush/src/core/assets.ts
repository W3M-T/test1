/** Resolves against the page so that the build works from any sub-path. */
export const assetUrl = (path: string): string => new URL(`assets/${path}`, document.baseURI).href;

/**
 * The configured base path: absolute, the same for every page, '' at a domain
 * root. Code that runs outside a page render (the content parser, whose output
 * is cached and shared by every page) uses this instead of $app/paths.
 */
export const BASE_PATH: string = __BASE_PATH__;

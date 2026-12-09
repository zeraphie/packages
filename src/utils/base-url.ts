/** The site's base path without its trailing slash, for links built as `${BASE_URL}/path/`. */
export const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/u, "");

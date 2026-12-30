export const markdownPath: string;
export const jsonPath: string;
export function parseSiteText(markdown: string): { pages: Record<string, Record<string, string>>; headings: Record<string, string>; problems: string[] };
export function writeSiteText(options?: { quiet?: boolean }): boolean;
export function watchSiteText(): void;

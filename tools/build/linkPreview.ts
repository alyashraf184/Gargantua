import type { HtmlTagDescriptor, Plugin } from 'vite';

/** The picture in the "public" folder. Everything in there is published as it is. */
const PICTURE = { file: 'preview.jpg', width: 1200, height: 630 };
const PICTURE_TEXT = 'An explorer and a small ship on a striped hill, watching a red star rise.';

/**
 * When somebody sends a link to the game to a friend, chat programs show a small card
 * with a title and a picture. These lines tell them what to show.
 *
 * @param siteUrl the web address of the finished game, or '' if there is none yet.
 */
export function linkPreview(siteUrl: string): Plugin {
  return { name: 'link-preview', apply: 'build', transformIndexHtml: () => previewTags(siteUrl) };
}

export function previewTags(siteUrl: string): HtmlTagDescriptor[] {
  // Without a picture, the small kind of card looks better.
  if (!siteUrl) return [name('twitter:card', 'summary')];
  if (!siteUrl.startsWith('https://')) throw new Error('SITE_URL has to start with https://');
  const home = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
  return [
    name('twitter:card', 'summary_large_image'),
    property('og:url', home),
    // The one place where a short address is not enough: the chat program needs all of it.
    property('og:image', new URL(PICTURE.file, home).href),
    property('og:image:width', String(PICTURE.width)),
    property('og:image:height', String(PICTURE.height)),
    property('og:image:alt', PICTURE_TEXT),
  ];
}

const name = (key: string, content: string): HtmlTagDescriptor => meta({ name: key, content });
const property = (key: string, content: string): HtmlTagDescriptor => meta({ property: key, content });
const meta = (attrs: Record<string, string>): HtmlTagDescriptor => ({ tag: 'meta', attrs, injectTo: 'head' });

import { useEffect } from 'react';

export const SITE_URL = 'https://yeamin-chess-bot.netlify.app';

interface PageMeta {
    title: string;
    description?: string;
    /** Path for the canonical URL, e.g. "/play". */
    path?: string;
    noindex?: boolean;
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
    let el = document.head.querySelector<HTMLMetaElement>(selector);
    if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
    }
    el.content = content;
}

/** Keeps <title>, description, canonical, robots and social tags in sync with the current route. */
export function usePageMeta({ title, description, path, noindex }: PageMeta) {
    useEffect(() => {
        document.title = title;
        setMeta('meta[property="og:title"]', 'property', 'og:title', title);
        setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
        if (description) {
            setMeta('meta[name="description"]', 'name', 'description', description);
            setMeta('meta[property="og:description"]', 'property', 'og:description', description);
            setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
        }
        setMeta('meta[name="robots"]', 'name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');

        const url = SITE_URL + (path ?? window.location.pathname);
        setMeta('meta[property="og:url"]', 'property', 'og:url', url);
        let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }
        canonical.href = url;
    }, [title, description, path, noindex]);
}

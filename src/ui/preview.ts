import { StyleSettings } from '../types';

const HOVER_OPACITY_BOOST = 0.15;

function setCustomProperty(el: HTMLElement, name: string, value?: string): void {
    if (value === undefined || value === '') {
        el.style.removeProperty(name);
    } else {
        el.style.setProperty(name, value);
    }
}

export function applyPreviewStyle(el: HTMLElement, style: StyleSettings): void {
    const hasBackground = Boolean(style.backgroundColor);
    el.toggleClass('preview-item--has-background', hasBackground);

    setCustomProperty(el, '--preview-bg-color', style.backgroundColor);
    setCustomProperty(el, '--preview-text-color', style.textColor);
    setCustomProperty(el, '--preview-font-weight', style.isBold ? 'bold' : undefined);
    setCustomProperty(el, '--preview-font-style', style.isItalic ? 'italic' : undefined);

    if (typeof style.opacity === 'number') {
        setCustomProperty(el, '--preview-opacity', String(style.opacity));
        setCustomProperty(
            el,
            '--preview-hover-opacity',
            String(Math.min(1, style.opacity + HOVER_OPACITY_BOOST))
        );
    } else {
        setCustomProperty(el, '--preview-opacity', undefined);
        setCustomProperty(el, '--preview-hover-opacity', undefined);
    }
}

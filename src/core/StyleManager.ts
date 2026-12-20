import { StyleSettings } from '../types';
import { getInheritanceMode, getInheritedStyle } from './inheritance';

const HOVER_AMOUNT = 20;
const HOVER_OPACITY_BOOST = 0.15;

function escapeAttributeValue(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function pathDepth(path: string): number {
    return path.split('/').length;
}

function buildDeclarations(style: StyleSettings): string[] {
    const declarations: string[] = [];

    if (style.backgroundColor) {
        declarations.push(`background-color: ${style.backgroundColor} !important;`);
    }
    if (style.textColor) {
        declarations.push(`color: ${style.textColor} !important;`);
    }
    if (style.isBold) {
        declarations.push('font-weight: bold !important;');
    }
    if (style.isItalic) {
        declarations.push('font-style: italic !important;');
    }
    if (typeof style.opacity === 'number') {
        declarations.push(`opacity: ${style.opacity} !important;`);
    }

    return declarations;
}

function addRule(rules: string[], selector: string, declarations: string[]): void {
    if (declarations.length === 0) return;
    rules.push(`${selector} {\n    ${declarations.join('\n    ')}\n}`);
}

function addStyledSelector(rules: string[], selector: string, style: StyleSettings): void {
    addRule(rules, selector, buildDeclarations(style));

    const hoverDeclarations: string[] = [];
    if (style.textColor) {
        hoverDeclarations.push(`color: ${style.textColor} !important;`);
    }
    if (typeof style.opacity === 'number') {
        const hoverOpacity = Math.min(1, style.opacity + HOVER_OPACITY_BOOST);
        hoverDeclarations.push(`opacity: ${hoverOpacity} !important;`);
    }
    addRule(rules, `${selector}:hover`, hoverDeclarations);

    if (style.backgroundColor) {
        const hoverColor = (mix: string) =>
            `color-mix(in srgb, ${mix} ${HOVER_AMOUNT}%, ${style.backgroundColor})`;

        addRule(rules, `body.theme-light ${selector}:hover`, [
            `background-color: ${hoverColor('white')} !important;`
        ]);
        addRule(rules, `body.theme-dark ${selector}:hover`, [
            `background-color: ${hoverColor('black')} !important;`
        ]);
    }

    // Keep the active/selected item visibly distinct even when a custom
    // background color overrides Obsidian's default selection styling.
    addRule(rules, `${selector}.is-active`, [
        'box-shadow: inset 0 0 0 2px var(--interactive-accent) !important;'
    ]);
    addRule(rules, `${selector}.is-selected`, [
        'box-shadow: inset 0 0 0 2px var(--interactive-accent) !important;'
    ]);
}

const ROW_SELECTOR = '.nav-folder-title[data-path], .nav-file-title[data-path]';

export class StyleManager {
    private readonly styleEl: HTMLStyleElement;
    private readonly depthObserver: MutationObserver;

    constructor() {
        this.styleEl = document.createElement('style');
        document.head.appendChild(this.styleEl);

        this.depthObserver = new MutationObserver(mutations => {
            for (const mutation of mutations) {
                if (mutation.type === 'attributes') {
                    if (mutation.target instanceof HTMLElement) {
                        this.tagDepth(mutation.target);
                    }
                    continue;
                }

                for (const node of Array.from(mutation.addedNodes)) {
                    if (!(node instanceof HTMLElement)) continue;
                    if (node.matches(ROW_SELECTOR)) {
                        this.tagDepth(node);
                    }
                    node.querySelectorAll<HTMLElement>(ROW_SELECTOR).forEach(row => {
                        this.tagDepth(row);
                    });
                }
            }
        });

        this.depthObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['data-path', 'style']
        });

        document.querySelectorAll<HTMLElement>(ROW_SELECTOR).forEach(row => {
            this.tagDepth(row);
        });
    }

    private tagDepth(row: HTMLElement): void {
        const path = row.getAttribute('data-path');
        if (!path) return;

        const depth = String(path.split('/').length);
        if (row.style.getPropertyValue('--cf-depth') !== depth) {
            row.style.setProperty('--cf-depth', depth);
        }
    }

    updateStyles(styles: Record<string, StyleSettings>): void {
        const rules: string[] = [
            `
.nav-folder-title,
.nav-file-title,
.preview-item {
    transition: background-color 0.1s ease, opacity 0.1s ease !important;
}`.trim()
        ];

        // Emit parent styles before nested styles so child rules win when
        // inherited parent selectors and exact child selectors have equal specificity.
        const entries = Object.entries(styles).sort(
            ([pathA], [pathB]) => pathDepth(pathA) - pathDepth(pathB)
        );

        for (const [path, style] of entries) {
            const escapedPath = escapeAttributeValue(path);
            const folderSelector = `.nav-folder-title[data-path="${escapedPath}"]`;
            const fileSelector = `.nav-file-title[data-path="${escapedPath}"]`;
            const previewSelector = `.preview-item[data-path="${escapedPath}"]`;

            addStyledSelector(rules, folderSelector, style);
            addStyledSelector(rules, fileSelector, style);
            addStyledSelector(rules, previewSelector, style);

            const inheritedStyle = getInheritedStyle(style);
            const childSelectors: string[] = [];

            if (style.applyToSubfolders) {
                childSelectors.push(`.nav-folder-title[data-path^="${escapedPath}/"]`);
            }

            if (style.applyToFiles) {
                childSelectors.push(`.nav-file-title[data-path^="${escapedPath}/"]`);
            }

            for (const childSelector of childSelectors) {
                addStyledSelector(rules, childSelector, inheritedStyle);
            }

            if (
                style.backgroundColor &&
                childSelectors.length > 0 &&
                getInheritanceMode(style) === 'full'
            ) {
                if (
                    style.joinChildBackgrounds &&
                    style.applyToSubfolders &&
                    style.applyToFiles
                ) {
                    const wrapperSelector = `.tree-item:has(> .nav-folder-title[data-path="${escapedPath}"])`;
                    addRule(rules, wrapperSelector, [
                        `background-color: ${style.backgroundColor} !important;`,
                        'border-radius: var(--nav-item-radius, 8px) !important;'
                    ]);

                    for (const selector of [folderSelector, fileSelector, ...childSelectors]) {
                        addRule(rules, selector, [
                            'background-color: transparent !important;'
                        ]);
                    }
                }

                if (style.indentNestedBackgrounds) {
                    const parentDepth = pathDepth(path);
                    const indent = `calc((var(--cf-depth, ${parentDepth}) - ${parentDepth}) * 17px)`;
                    for (const childSelector of childSelectors) {
                        addRule(rules, childSelector, [
                            `clip-path: inset(0 0 0 ${indent} round var(--nav-item-radius, 8px)) !important;`
                        ]);
                    }
                }
            }
        }

        this.styleEl.textContent = rules.join('\n\n');
    }

    cleanup(): void {
        this.depthObserver.disconnect();
        this.styleEl.remove();
    }
}

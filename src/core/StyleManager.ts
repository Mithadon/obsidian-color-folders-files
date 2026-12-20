import { StyleSettings } from '../types';
import { getInheritedStyle } from './inheritance';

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

export class StyleManager {
    private readonly styleEl: HTMLStyleElement;

    constructor() {
        this.styleEl = document.createElement('style');
        document.head.appendChild(this.styleEl);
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

            if (style.applyToSubfolders) {
                addStyledSelector(
                    rules,
                    `.nav-folder-title[data-path^="${escapedPath}/"]`,
                    inheritedStyle
                );
            }

            if (style.applyToFiles) {
                addStyledSelector(
                    rules,
                    `.nav-file-title[data-path^="${escapedPath}/"]`,
                    inheritedStyle
                );
            }
        }

        this.styleEl.textContent = rules.join('\n\n');
    }

    cleanup(): void {
        this.styleEl.remove();
    }
}

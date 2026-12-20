import { InheritanceMode, StyleSettings } from '../types';

export function getInheritanceMode(style: StyleSettings): InheritanceMode {
    if (style.inheritanceMode === 'full' || style.inheritanceMode === 'accentText') {
        return style.inheritanceMode;
    }
    return style.useInversionScheme ? 'accentText' : 'full';
}

/**
 * Converts legacy settings from glebm814's fork to the current field.
 * The deprecated flag is removed so it is not written back to disk.
 */
export function normalizeStyle(style: StyleSettings): StyleSettings {
    if (style.useInversionScheme === undefined) {
        return { ...style };
    }

    const normalized = { ...style };
    if (normalized.inheritanceMode === undefined) {
        normalized.inheritanceMode = normalized.useInversionScheme ? 'accentText' : 'full';
    }
    delete normalized.useInversionScheme;
    return normalized;
}

/**
 * Returns the style that nested folders/files receive from a parent style.
 * - "full": inherit the complete appearance.
 * - "accentText": use the parent's background color as text color only.
 */
export function getInheritedStyle(style: StyleSettings): StyleSettings {
    if (getInheritanceMode(style) === 'accentText') {
        return style.backgroundColor ? { textColor: style.backgroundColor } : {};
    }
    return { ...style };
}

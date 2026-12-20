import { ColorFolderSettings } from './types';

export const DEFAULT_BACKGROUND_COLOR = '#ffffff';
export const DEFAULT_TEXT_COLOR = '#000000';

export const DEFAULT_AUTO_COLORS = [
    '#ef4444',
    '#f97316',
    '#eab308',
    '#22c55e',
    '#14b8a6',
    '#3b82f6',
    '#6366f1',
    '#a855f7',
    '#ec4899',
    '#64748b'
];

export const DEFAULT_SETTINGS: ColorFolderSettings = {
    styles: {},
    presets: {},
    presetOrder: [],
    recentColors: [],
    autoAssignNewNotes: false,
    autoColorPalette: [...DEFAULT_AUTO_COLORS]
};

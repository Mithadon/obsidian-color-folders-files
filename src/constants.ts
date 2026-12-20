import { ColorFolderSettings, StyleSettings } from './types';

export const DEFAULT_BACKGROUND_COLOR = '#ffffff';
export const DEFAULT_TEXT_COLOR = '#000000';

export const DEFAULT_STYLE: Required<StyleSettings> = {
    backgroundColor: DEFAULT_BACKGROUND_COLOR,
    textColor: DEFAULT_TEXT_COLOR,
    isBold: false,
    isItalic: false,
    opacity: 1,
    applyToSubfolders: false,
    applyToFiles: false
};

export const DEFAULT_SETTINGS: ColorFolderSettings = {
    styles: {},
    presets: {},
    presetOrder: []
};

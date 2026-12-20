import { ColorComponent, Setting } from 'obsidian';

export interface ColorControl {
    setValue(value?: string): void;
}

export interface ColorSettingOptions {
    clearable?: boolean;
    recentColors?: string[];
}

const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function toPickerColor(value: string | undefined, fallbackColor: string): string {
    const color = value || fallbackColor;
    const hex = color.replace(/^#/, '');
    if (hex.length === 3 || hex.length === 4) {
        return '#' + hex.slice(0, 3).split('').map(c => c + c).join('');
    }
    if (hex.length === 6) {
        return '#' + hex;
    }
    if (hex.length === 8) {
        return '#' + hex.slice(0, 6);
    }
    return fallbackColor;
}

export function addColorSetting(
    containerEl: HTMLElement,
    name: string,
    initialValue: string | undefined,
    fallbackColor: string,
    onChange: (value: string | undefined) => void,
    options: ColorSettingOptions = {}
): ColorControl {
    const setting = new Setting(containerEl).setName(name);
    const colorContainer = setting.controlEl.createDiv('color-container');

    let currentValue = initialValue || '';
    let picker: ColorComponent;
    let hexInput: HTMLInputElement | null = null;
    let updatingPicker = false;

    const syncDisplay = () => {
        updatingPicker = true;
        try {
            picker.setValue(toPickerColor(currentValue || undefined, fallbackColor));
        } finally {
            updatingPicker = false;
        }
        if (hexInput) {
            hexInput.value = currentValue;
            hexInput.placeholder = fallbackColor;
        }
    };

    const applyValue = (value: string | undefined) => {
        currentValue = value || '';
        syncDisplay();
        onChange(value);
    };

    setting.addColorPicker(color => {
        picker = color;
        color.setValue(toPickerColor(currentValue || undefined, fallbackColor))
            .onChange(value => {
                if (updatingPicker) return;
                applyValue(value);
            });
    });

    hexInput = colorContainer.createEl('input', {
        type: 'text',
        cls: 'color-hex-input',
        value: currentValue,
        placeholder: fallbackColor
    });

    hexInput.addEventListener('change', () => {
        const value = hexInput?.value.trim() || '';
        if (value === '') {
            applyValue(undefined);
            return;
        }
        if (HEX_COLOR_PATTERN.test(value)) {
            applyValue(value);
        } else if (hexInput) {
            hexInput.value = currentValue;
        }
    });

    if (options.clearable) {
        colorContainer.createEl('button', {
            type: 'button',
            cls: 'color-clear-button',
            text: 'Clear',
            attr: { 'aria-label': `Clear ${name.toLowerCase()}` }
        }).addEventListener('click', () => applyValue(undefined));
    }

    const recentColors = options.recentColors ?? [];
    if (recentColors.length > 0) {
        setting.settingEl.addClass('has-recent-colors');
        const recentContainer = setting.settingEl.createDiv('recent-colors');
        for (const color of recentColors) {
            const swatch = recentContainer.createEl('button', {
                type: 'button',
                cls: 'recent-color-swatch',
                attr: {
                    'aria-label': `Use color ${color}`,
                    title: color
                }
            });
            swatch.style.setProperty('background-color', color);
            swatch.addEventListener('click', () => applyValue(color));
        }
    }

    return {
        setValue(value?: string) {
            currentValue = value || '';
            syncDisplay();
        }
    };
}

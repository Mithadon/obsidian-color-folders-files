import { ColorComponent, Setting } from 'obsidian';

export interface ColorControl {
    setValue(value?: string): void;
}

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

export function addColorSetting(
    containerEl: HTMLElement,
    name: string,
    initialValue: string | undefined,
    fallbackColor: string,
    onChange: (value: string) => void
): ColorControl {
    const setting = new Setting(containerEl).setName(name);
    const colorContainer = setting.controlEl.createDiv('color-container');

    let currentValue = initialValue || fallbackColor;
    let picker: ColorComponent;
    let hexInput: HTMLInputElement | null = null;

    const setDisplayedValue = (value: string) => {
        currentValue = value;
        picker.setValue(value);
        if (hexInput) {
            hexInput.value = value;
        }
    };

    setting.addColorPicker(color => {
        picker = color;
        color.setValue(currentValue).onChange(value => {
            currentValue = value;
            if (hexInput) {
                hexInput.value = value;
            }
            onChange(value);
        });
    });

    hexInput = colorContainer.createEl('input', {
        type: 'text',
        cls: 'color-hex-input',
        value: currentValue
    });

    hexInput.addEventListener('change', () => {
        const value = hexInput?.value.trim() || '';
        if (HEX_COLOR_PATTERN.test(value)) {
            setDisplayedValue(value);
            onChange(value);
        } else if (hexInput) {
            hexInput.value = currentValue;
        }
    });

    return {
        setValue(value?: string) {
            setDisplayedValue(value || fallbackColor);
        }
    };
}

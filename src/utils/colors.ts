function expandShortHex(hex: string): string {
    return `#${hex
        .slice(1)
        .split('')
        .map(char => char + char)
        .join('')}`.toLowerCase();
}

export function normalizePaletteColor(value: string): string | null {
    const trimmed = value.trim();
    if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
        return expandShortHex(trimmed);
    }
    if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
        return trimmed.toLowerCase();
    }
    return null;
}

export function normalizePaletteColors(value: unknown, fallback: string[]): string[] {
    if (!Array.isArray(value)) {
        return [...fallback];
    }

    const colors: string[] = [];
    for (const entry of value) {
        if (typeof entry !== 'string') continue;
        const normalized = normalizePaletteColor(entry);
        if (!normalized) continue;
        if (!colors.some(existing => existing.toLowerCase() === normalized)) {
            colors.push(normalized);
        }
    }

    return colors.length > 0 ? colors : [...fallback];
}

export function getContrastTextColor(backgroundColor: string): string {
    const normalized = normalizePaletteColor(backgroundColor);
    if (!normalized) {
        return '#ffffff';
    }

    const channels = [1, 3, 5].map(start => parseInt(normalized.slice(start, start + 2), 16));
    const [rs, gs, bs] = channels.map(channel => {
        const value = channel / 255;
        return value <= 0.03928
            ? value / 12.92
            : Math.pow((value + 0.055) / 1.055, 2.4);
    });

    const luminance = 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    const contrastWithBlack = (luminance + 0.05) / 0.05;
    const contrastWithWhite = 1.05 / (luminance + 0.05);

    return contrastWithBlack >= contrastWithWhite ? '#000000' : '#ffffff';
}

export const MAX_RECENT_COLORS = 10;

export function updateRecentColors(
    existing: string[],
    usedColors: Array<string | undefined>
): string[] {
    let next = Array.isArray(existing) ? [...existing] : [];

    for (const rawColor of usedColors) {
        const color = rawColor?.trim();
        if (!color) continue;

        next = next.filter(existingColor => existingColor.toLowerCase() !== color.toLowerCase());
        next.unshift(color);
    }

    return next.slice(0, MAX_RECENT_COLORS);
}

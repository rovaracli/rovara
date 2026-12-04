export function effective(row, stored, constant) {
    if (stored === undefined)
        return constant;
    if (typeof stored === "boolean" && typeof constant === "boolean") {
        // `on` loosens: the stricter value is off. `off` loosens: the stricter value is on.
        if (row.loosens === "on")
            return stored && constant;
        if (row.loosens === "off")
            return stored || constant;
        return stored;
    }
    if (typeof stored === "number" && typeof constant === "number") {
        // `higher` loosens: the stricter value is the lower one. `lower` loosens: the stricter value is the higher one.
        if (row.loosens === "higher")
            return Math.min(stored, constant);
        if (row.loosens === "lower")
            return Math.max(stored, constant);
        return stored;
    }
    throw new Error("effective() takes a stored value and a constant of the same type");
}

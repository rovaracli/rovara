export function settingKeys(rows) {
    return rows.map((row) => row.key);
}
/** The keys that are in both lists, sorted. */
export function keysInBoth(code, cloud) {
    const inCode = new Set(code);
    return [...new Set(cloud.filter((key) => inCode.has(key)))].sort();
}
export function assertNoKeyInBoth(code, cloud) {
    const both = keysInBoth(code, cloud);
    if (both.length > 0)
        throw new Error(`a setting key must be owned by one repository; in both Code's and Cloud's rows: ${both.join(", ")}`);
}

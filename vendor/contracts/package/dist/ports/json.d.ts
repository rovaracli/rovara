export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | {
    [key: string]: JsonValue;
};
export type JsonObject = {
    [key: string]: JsonValue;
};
/** An integer amount of money in millionths of one unit of `currency` (an ISO 4217 code such as `USD`). Never a float. */
export interface Cost {
    micros: number;
    currency: string;
}

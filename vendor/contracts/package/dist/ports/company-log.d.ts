/** A logger bound to a trusted company. Scope fields cannot be supplied by a caller. */
export declare function companyLog(companyId: string, sink: (entry: Record<string, unknown>) => void): (entry: Record<string, unknown>) => void;

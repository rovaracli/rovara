// Owner decision 60 (item R2): a small `secrets` socket. An adapter that needs a secret (a code host's token, a webhook's signing secret, a model key)
// names WHERE to read it and asks this socket; it never writes its own reader. Code's adapter reads the environment and files; Cloud's later adapter
// reads its secret service. A secret is always a `SecretValue`, so it prints as `[secret]` everywhere.
import { z } from "zod";
/** The most characters a reference's value may have. */
export const SECRET_REF_VALUE_MAX = 1_024;
export const SecretRefSchema = z
    .record(z.string().regex(/^[a-z][A-Za-z0-9]{0,31}$/), z.string().min(1).max(SECRET_REF_VALUE_MAX))
    .refine((ref) => Object.keys(ref).length === 1, "exactly one source");

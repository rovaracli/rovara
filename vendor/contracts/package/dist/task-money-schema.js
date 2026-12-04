import { z } from "zod";
import { parseTaskMoneyV1 } from "./task-money.js";
export const TaskMoneyV1Schema = z.custom(value => parseTaskMoneyV1(value) !== undefined);

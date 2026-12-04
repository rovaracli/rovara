import { taskMoneyWords, type TaskMoneyV1 } from "@agentx/contracts/web";
/** All task surfaces use the same uncertainty and sub-cent formatting. */
/** The money words of a task; `words` replaces them where a page has better ones for a figure that is not there yet. */
export function TaskMoney({ money, words }: { money: TaskMoneyV1 | undefined; words?: string }) {
 return <span className="rv-num">{words ?? taskMoneyWords(money)}</span>;
}

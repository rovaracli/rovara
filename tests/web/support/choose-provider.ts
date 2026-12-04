// "AI your app uses (for testing)": the provider chooser is a group of radio cards (nothing chosen for you), one per provider id (gemini, vertex, bedrock, anthropic, openai, openrouter, endpoint).
import { fireEvent, screen } from "@testing-library/react";
export const chooseProvider = async (id: string) => { fireEvent.click(await screen.findByTestId(`choose-${id}`)); };
/** The provider id that is chosen now, or "" when none is. */
export const chosenProvider = async (): Promise<string> => {
  const cards = await screen.findAllByRole("radio");
  const on = cards.find(card => card.getAttribute("aria-checked") === "true" || (card as HTMLInputElement).checked === true);
  return on?.closest("[data-testid]")?.getAttribute("data-testid")?.replace("choose-", "") ?? on?.getAttribute("data-testid")?.replace("choose-", "") ?? "";
};

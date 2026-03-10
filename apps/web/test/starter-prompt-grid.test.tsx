import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { StarterPromptGrid } from "../components/starter-prompt-grid";

describe("StarterPromptGrid", () => {
	it("renders starter prompts and notifies on click", () => {
		const onPromptSelect = vi.fn();
		render(
			<StarterPromptGrid
				onPromptSelect={onPromptSelect}
				prompts={["How is my business doing?", "Show me revenue trend over time."]}
			/>,
		);

		fireEvent.click(screen.getByText("How is my business doing?"));
		expect(onPromptSelect).toHaveBeenCalledWith("How is my business doing?");
	});
});

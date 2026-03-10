import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SessionRail } from "../components/session-rail";

describe("SessionRail", () => {
	it("renders sessions and lets the user switch between them", () => {
		const onSelectSession = vi.fn();
		render(
			<SessionRail
				onCreateSession={() => undefined}
				onSelectSession={onSelectSession}
				selectedSessionId="a"
				sessions={[
					{ id: "a", title: "Overview", messages: [], updatedAt: new Date().toISOString() },
					{ id: "b", title: "Trend", messages: [], updatedAt: new Date().toISOString() },
				]}
			/>,
		);

		fireEvent.click(screen.getByText("Trend"));
		expect(onSelectSession).toHaveBeenCalledWith("b");
	});
});

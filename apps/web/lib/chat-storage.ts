import type { AnalyticsUIMessage } from "./chat-types";

export interface ChatSession {
	id: string;
	title: string;
	messages: AnalyticsUIMessage[];
	updatedAt: string;
}

const STORAGE_KEY = "10analytics.sessions";

export function createEmptySession(): ChatSession {
	const timestamp = Date.now();
	return {
		id: `session-${timestamp}`,
		title: "New analysis",
		messages: [],
		updatedAt: new Date(timestamp).toISOString(),
	};
}

export function loadSessions(): ChatSession[] {
	if (typeof window === "undefined") {
		return [createEmptySession()];
	}

	const storedValue = window.localStorage.getItem(STORAGE_KEY);
	if (!storedValue) {
		return [createEmptySession()];
	}

	try {
		const sessions = JSON.parse(storedValue) as ChatSession[];
		return sessions.length > 0 ? sessions : [createEmptySession()];
	} catch {
		return [createEmptySession()];
	}
}

export function saveSessions(sessions: ChatSession[]): void {
	if (typeof window === "undefined") {
		return;
	}
	window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

export function titleFromMessages(messages: AnalyticsUIMessage[]): string {
	const firstUserMessage = messages.find((message) => message.role === "user");
	const firstText = firstUserMessage?.parts.find((part) => part.type === "text");
	if (firstText && firstText.text.trim().length > 0) {
		return firstText.text.slice(0, 48);
	}
	return "New analysis";
}

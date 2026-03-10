"use client";

import type { ChatSession } from "../lib/chat-storage";

interface SessionRailProps {
	sessions: ChatSession[];
	selectedSessionId: string;
	onCreateSession: () => void;
	onSelectSession: (sessionId: string) => void;
}

export function SessionRail(props: SessionRailProps) {
	return (
		<aside className="sessionRail">
			<div className="railHeader">
				<div>
					<p className="eyebrow">Sessions</p>
					<h2>Analytics Chat</h2>
				</div>
				<button className="secondaryButton" onClick={props.onCreateSession} type="button">
					New chat
				</button>
			</div>
			<ul className="sessionList">
				{props.sessions.map((session) => (
					<li key={session.id}>
						<button
							className={session.id === props.selectedSessionId ? "sessionButton active" : "sessionButton"}
							onClick={() => props.onSelectSession(session.id)}
							type="button"
						>
							<span>{session.title}</span>
							<small>{new Date(session.updatedAt).toLocaleDateString()}</small>
						</button>
					</li>
				))}
			</ul>
		</aside>
	);
}

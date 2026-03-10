"use client";

import type { SemanticCatalog } from "@10analytics/core";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useState } from "react";
import {
	type ChatSession,
	createEmptySession,
	loadSessions,
	saveSessions,
	titleFromMessages,
} from "../lib/chat-storage";
import { type AnalyticsUIMessage, analyticsDataPartSchemas, getAnalyticsData, getMessageText } from "../lib/chat-types";
import { ArtifactCard } from "./artifact-card";
import { SessionRail } from "./session-rail";
import { StarterPromptGrid } from "./starter-prompt-grid";

interface AnalyticsWorkspaceProps {
	initialCatalog: SemanticCatalog;
}

function MessageCard(props: { message: AnalyticsUIMessage }) {
	const artifact = getAnalyticsData(props.message);
	const text = getMessageText(props.message);
	return (
		<article className={props.message.role === "user" ? "message userMessage" : "message assistantMessage"}>
			<div className="messageMeta">{props.message.role === "user" ? "You" : "10analytics"}</div>
			{text ? <p>{text}</p> : null}
			{artifact ? <ArtifactCard artifact={artifact} /> : null}
		</article>
	);
}

interface ChatPanelProps {
	session: ChatSession;
	selectedDatasetId: string;
	starterPrompts: string[];
	onMessagesChange: (sessionId: string, messages: AnalyticsUIMessage[]) => void;
}

function ChatPanel(props: ChatPanelProps) {
	const [input, setInput] = useState("");
	const { messages, sendMessage, status } = useChat<AnalyticsUIMessage>({
		id: props.session.id,
		messages: props.session.messages,
		transport: new DefaultChatTransport({
			api: "/api/chat",
			body: () => ({
				datasetId: props.selectedDatasetId,
			}),
		}),
		dataPartSchemas: analyticsDataPartSchemas,
	});

	useEffect(() => {
		props.onMessagesChange(props.session.id, messages);
	}, [messages, props.onMessagesChange, props.session.id]);

	async function submitPrompt(prompt: string) {
		const trimmed = prompt.trim();
		if (!trimmed) {
			return;
		}
		setInput("");
		await sendMessage({ text: trimmed });
	}

	return (
		<section className="chatPanel">
			<header className="chatHeader">
				<div>
					<p className="eyebrow">Chat</p>
					<h1>Ask questions about your data in plain English</h1>
				</div>
				<div className="statusPill">{status}</div>
			</header>
			<div className="chatTimeline">
				{messages.length === 0 ? (
					<div className="blankState">
						<h2>Start with a guided analytics prompt</h2>
						<p>
							Every answer streams narrative text plus the Tinybird pipe, result preview, and follow-up ideas.
						</p>
						<StarterPromptGrid prompts={props.starterPrompts} onPromptSelect={submitPrompt} />
					</div>
				) : (
					messages.map((message) => <MessageCard key={message.id} message={message} />)
				)}
			</div>
			<form
				className="composer"
				onSubmit={async (event) => {
					event.preventDefault();
					await submitPrompt(input);
				}}
			>
				<textarea
					aria-label="Ask a question"
					onChange={(event) => setInput(event.target.value)}
					placeholder="How is my business doing?"
					rows={3}
					value={input}
				/>
				<button className="primaryButton" type="submit">
					Ask
				</button>
			</form>
		</section>
	);
}

export function AnalyticsWorkspace(props: AnalyticsWorkspaceProps) {
	const [catalog, setCatalog] = useState(props.initialCatalog);
	const [sessions, setSessions] = useState<ChatSession[]>(() => [createEmptySession()]);
	const [selectedSessionId, setSelectedSessionId] = useState<string>("");
	const [selectedDatasetId, setSelectedDatasetId] = useState(props.initialCatalog.datasets[0]?.id ?? "demo-business");
	const [uploading, setUploading] = useState(false);

	useEffect(() => {
		const storedSessions = loadSessions();
		setSessions(storedSessions);
		setSelectedSessionId(storedSessions[0]?.id ?? "");
	}, []);

	useEffect(() => {
		if (sessions.length > 0) {
			saveSessions(sessions);
		}
	}, [sessions]);

	const selectedSession =
		sessions.find((session) => session.id === selectedSessionId) ?? sessions[0] ?? createEmptySession();

	function handleMessagesChange(sessionId: string, messages: AnalyticsUIMessage[]) {
		setSessions((currentSessions) =>
			currentSessions.map((session) =>
				session.id === sessionId
					? {
							...session,
							messages,
							title: titleFromMessages(messages),
							updatedAt: new Date().toISOString(),
						}
					: session,
			),
		);
	}

	function handleCreateSession() {
		const session = createEmptySession();
		setSessions((currentSessions) => [session, ...currentSessions]);
		setSelectedSessionId(session.id);
	}

	async function handleUpload(formData: FormData) {
		setUploading(true);
		try {
			const response = await fetch("/api/import", {
				method: "POST",
				body: formData,
			});
			const payload = (await response.json()) as { catalog: SemanticCatalog };
			setCatalog(payload.catalog);
			setSelectedDatasetId(payload.catalog.datasets.at(-1)?.id ?? selectedDatasetId);
		} finally {
			setUploading(false);
		}
	}

	return (
		<div className="workspace">
			<SessionRail
				onCreateSession={handleCreateSession}
				onSelectSession={setSelectedSessionId}
				selectedSessionId={selectedSession.id}
				sessions={sessions}
			/>
			<div className="controlColumn">
				<section className="controlCard">
					<p className="eyebrow">Dataset</p>
					<select onChange={(event) => setSelectedDatasetId(event.target.value)} value={selectedDatasetId}>
						{catalog.datasets.map((dataset) => (
							<option key={dataset.id} value={dataset.id}>
								{dataset.name}
							</option>
						))}
					</select>
					<p>{catalog.datasets.find((dataset) => dataset.id === selectedDatasetId)?.description}</p>
				</section>
				<section className="controlCard">
					<p className="eyebrow">Upload CSV</p>
					<form
						className="uploadForm"
						onSubmit={async (event) => {
							event.preventDefault();
							const formData = new FormData(event.currentTarget);
							await handleUpload(formData);
							event.currentTarget.reset();
						}}
					>
						<input name="name" placeholder="Dataset name" type="text" />
						<input accept=".csv" name="file" type="file" />
						<button className="secondaryButton" disabled={uploading} type="submit">
							{uploading ? "Uploading..." : "Import CSV"}
						</button>
					</form>
				</section>
				<section className="controlCard">
					<p className="eyebrow">Semantic catalog</p>
					<ul className="catalogList">
						{catalog.metrics.map((metric) => (
							<li key={metric}>{metric}</li>
						))}
					</ul>
				</section>
			</div>
			<ChatPanel
				key={selectedSession.id}
				onMessagesChange={handleMessagesChange}
				selectedDatasetId={selectedDatasetId}
				session={selectedSession}
				starterPrompts={catalog.starterPrompts}
			/>
		</div>
	);
}

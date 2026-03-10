"use client";

interface StarterPromptGridProps {
	prompts: string[];
	onPromptSelect: (prompt: string) => void;
}

export function StarterPromptGrid(props: StarterPromptGridProps) {
	return (
		<div className="starterGrid">
			{props.prompts.map((prompt) => (
				<button className="starterPrompt" key={prompt} onClick={() => props.onPromptSelect(prompt)} type="button">
					{prompt}
				</button>
			))}
		</div>
	);
}

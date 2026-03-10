import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
	title: "10analytics",
	description: "Generative analytics with AI SDK and Tinybird resources.",
};

export default function RootLayout(props: Readonly<{ children: ReactNode }>) {
	return (
		<html lang="en">
			<body>{props.children}</body>
		</html>
	);
}

"use client";

import type { AnalyticsStreamData } from "../lib/chat-types";

interface ArtifactCardProps {
	artifact: AnalyticsStreamData;
}

function Chart(props: { artifact: AnalyticsStreamData }) {
	if (!props.artifact.chart) {
		return null;
	}

	const maxValue = Math.max(...props.artifact.chart.data.map((point) => point.value), 1);
	return (
		<div className="artifactBlock">
			<div className="artifactHeader">
				<h4>{props.artifact.chart.title}</h4>
				<span>{props.artifact.chart.kind}</span>
			</div>
			<div className="chartList">
				{props.artifact.chart.data.map((point) => (
					<div className="chartRow" key={point.label}>
						<span>{point.label}</span>
						<div className="chartBarTrack">
							<div className="chartBarFill" style={{ width: `${(point.value / maxValue) * 100}%` }} />
						</div>
						<strong>{Math.round(point.value).toLocaleString()}</strong>
					</div>
				))}
			</div>
		</div>
	);
}

function ResultTable(props: { artifact: AnalyticsStreamData }) {
	if (!props.artifact.table) {
		return null;
	}

	return (
		<div className="artifactBlock">
			<div className="artifactHeader">
				<h4>{props.artifact.table.title}</h4>
				<span>Preview</span>
			</div>
			<table className="artifactTable">
				<thead>
					<tr>
						{props.artifact.table.columns.map((column) => (
							<th key={column}>{column}</th>
						))}
					</tr>
				</thead>
				<tbody>
					{props.artifact.table.rows.map((row) => {
						const rowKey = row.join("|");
						return (
							<tr key={rowKey}>
								{row.map((value, valueIndex) => (
									<td key={`${rowKey}-${props.artifact.table?.columns[valueIndex]}`}>{value}</td>
								))}
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}

export function ArtifactCard(props: ArtifactCardProps) {
	return (
		<section className="artifactCard">
			<div className="artifactMeta">
				<div>
					<p className="eyebrow">Tinybird Pipe</p>
					<h3>{props.artifact.pipeTitle ?? "Clarification"}</h3>
					<p>{props.artifact.pipeDescription ?? "Prompt needs clarification before querying."}</p>
				</div>
				<div className="artifactMetaPill">{props.artifact.status}</div>
			</div>
			<div className="metricGrid">
				{props.artifact.metrics.map((metric) => (
					<article className="metricCard" key={metric.label}>
						<span>{metric.label}</span>
						<strong>{metric.value}</strong>
						{metric.change ? <small>{metric.change}</small> : null}
					</article>
				))}
			</div>
			{props.artifact.sql ? (
				<div className="artifactBlock">
					<div className="artifactHeader">
						<h4>Query Preview</h4>
					</div>
					<pre>{props.artifact.sql}</pre>
				</div>
			) : null}
			<Chart artifact={props.artifact} />
			<ResultTable artifact={props.artifact} />
			<div className="artifactBlock">
				<div className="artifactHeader">
					<h4>Suggested follow-ups</h4>
				</div>
				<ul className="followUpList">
					{props.artifact.followUps.map((followUp) => (
						<li key={followUp}>{followUp}</li>
					))}
				</ul>
			</div>
		</section>
	);
}

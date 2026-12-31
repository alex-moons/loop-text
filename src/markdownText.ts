import { MarkdownRenderer } from 'obsidian';
import type { App, Component } from 'obsidian';

const BLOCK_ELEMENTS = new Set([
	'ADDRESS',
	'ARTICLE',
	'ASIDE',
	'BLOCKQUOTE',
	'DIV',
	'FIGCAPTION',
	'FIGURE',
	'FOOTER',
	'H1',
	'H2',
	'H3',
	'H4',
	'H5',
	'H6',
	'HEADER',
	'LI',
	'MAIN',
	'NAV',
	'P',
	'PRE',
	'SECTION',
	'UL',
	'OL',
]);

const SKIPPED_ELEMENTS = new Set([
	'AUDIO',
	'CANVAS',
	'IFRAME',
	'IMG',
	'NOSCRIPT',
	'SCRIPT',
	'STYLE',
	'SVG',
	'VIDEO',
]);

function appendSeparator(output: string[], separator: string): void {
	if (output.length > 0 && output[output.length - 1] !== separator) {
		output.push(separator);
	}
}

function extractNode(node: Node, output: string[]): void {
	if (node.nodeType === Node.TEXT_NODE) {
		output.push(node.nodeValue ?? '');
		return;
	}
	if (node.nodeType !== Node.ELEMENT_NODE) {
		return;
	}

	const element = node as HTMLElement;
	if (
		element.classList.contains('internal-embed') ||
		element.classList.contains('file-embed') ||
		SKIPPED_ELEMENTS.has(element.tagName)
	) {
		return;
	}

	if (element.tagName === 'BR') {
		output.push('\n');
		return;
	}
	if (element.tagName === 'HR') {
		appendSeparator(output, '\n');
		return;
	}
	if (element.tagName === 'TD' || element.tagName === 'TH') {
		for (let index = 0; index < element.childNodes.length; index++) {
			extractNode(element.childNodes.item(index), output);
		}
		output.push('\t');
		return;
	}
	if (element.tagName === 'TR') {
		for (let index = 0; index < element.childNodes.length; index++) {
			extractNode(element.childNodes.item(index), output);
		}
		output.push('\n');
		return;
	}
	if (element.tagName === 'TABLE') {
		appendSeparator(output, '\n');
		for (let index = 0; index < element.childNodes.length; index++) {
			extractNode(element.childNodes.item(index), output);
		}
		appendSeparator(output, '\n');
		return;
	}

	if (BLOCK_ELEMENTS.has(element.tagName)) {
		appendSeparator(output, '\n');
	}
	for (let index = 0; index < element.childNodes.length; index++) {
		extractNode(element.childNodes.item(index), output);
	}
	if (BLOCK_ELEMENTS.has(element.tagName)) {
		appendSeparator(output, '\n');
	}
}

function normalizeRenderedText(text: string): string {
	return text
		.replace(/\r\n?/g, '\n')
		.replace(/[ \t]+/g, ' ')
		.replace(/ *\n */g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

export async function renderMarkdownToPlainText(
	app: App,
	markdown: string,
	sourcePath: string,
	component: Component,
): Promise<string> {
	const container = document.body.createDiv({
		cls: 'loop-text-render-container',
		attr: { style: 'display: none' },
	});
	try {
		await MarkdownRenderer.render(
			app,
			markdown,
			container,
			sourcePath,
			component,
		);

		const output: string[] = [];
		for (let index = 0; index < container.childNodes.length; index++) {
			extractNode(container.childNodes.item(index), output);
		}
		return normalizeRenderedText(output.join(''));
	} finally {
		container.remove();
	}
}

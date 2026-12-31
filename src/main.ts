import { MarkdownView, Notice, Plugin } from 'obsidian';
import {
	LoopTextModal,
} from './loopTextModal';
import { renderMarkdownToPlainText } from './markdownText';
import {
	DEFAULT_LOOP_TEXT_SETTINGS,
	LoopTextSettingTab,
	normalizeLoopTextSettings,
} from './settings';
import type { LoopTextSettings } from './settings';

export default class LoopTextPlugin extends Plugin {
	settings: LoopTextSettings = { ...DEFAULT_LOOP_TEXT_SETTINGS };

	async onload(): Promise<void> {
		this.settings = normalizeLoopTextSettings(await this.loadData());
		this.addSettingTab(new LoopTextSettingTab(this.app, this));

		this.addCommand({
			id: 'trigger-text-loop',
			name: 'Start looping text in note',
			callback: async () => {
				const markdownView =
					this.app.workspace.getActiveViewOfType(MarkdownView);
				if (!markdownView) {
					new Notice('Open a Markdown note first.');
					return;
				}

				const selection = markdownView.editor.getSelection();
				if (selection.length > this.settings.maxTextLength) {
					new Notice(
						`Selection is too long. Select no more than ${this.settings.maxTextLength.toLocaleString()} characters.`,
					);
					return;
				}
				if (!selection.trim()) {
					new Notice('Select some text in the note first.');
					return;
				}

				let renderedText: string;
				try {
					renderedText = await renderMarkdownToPlainText(
						this.app,
						selection,
						markdownView.file?.path ?? '',
						this,
					);
				} catch (error: unknown) {
					const detail =
						error instanceof Error ? ` ${error.message}` : '';
					new Notice(
						`Could not render selected Markdown.${detail}`,
					);
					return;
				}

				if (!renderedText) {
					new Notice(
						'No readable text was found in the selection.',
					);
					return;
				}

				new LoopTextModal(
					this.app,
					renderedText,
					this.settings,
				).open();
			},
		});
	}

	async saveSettings(settings: LoopTextSettings = this.settings): Promise<void> {
		await this.saveData(settings);
		this.settings = settings;
	}
}

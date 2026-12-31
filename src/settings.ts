import { App, Notice, PluginSettingTab, Setting } from 'obsidian';
import type { SettingDefinitionItem } from 'obsidian';
import type LoopTextPlugin from './main';

export interface LoopTextSettings {
	maxTextLength: number;
	initialWordsPerMinute: number;
	minWordsPerMinute: number;
	maxWordsPerMinute: number;
	wordsPerMinuteStep: number;
}

export const DEFAULT_LOOP_TEXT_SETTINGS: LoopTextSettings = {
	maxTextLength: 1000,
	initialWordsPerMinute: 50,
	minWordsPerMinute: 10,
	maxWordsPerMinute: 120,
	wordsPerMinuteStep: 10,
};

const HARD_MAX_TEXT_LENGTH = 10000;
const HARD_MAX_WORDS_PER_MINUTE = 1000;

interface NumericSettingDefinition {
	name: string;
	description: string;
	key: keyof LoopTextSettings;
	minimum: number;
	maximum: number;
}

const NUMERIC_SETTING_DEFINITIONS: NumericSettingDefinition[] = [
	{
		name: 'Maximum selected text length',
		description:
			'Reject selections longer than this. Choose between 1 and 10,000 characters.',
		key: 'maxTextLength',
		minimum: 1,
		maximum: HARD_MAX_TEXT_LENGTH,
	},
	{
		name: 'Minimum speed (WPM)',
		description:
			'The Slower control cannot go below this speed or above the initial speed.',
		key: 'minWordsPerMinute',
		minimum: 1,
		maximum: HARD_MAX_WORDS_PER_MINUTE,
	},
	{
		name: 'Initial speed (WPM)',
		description:
			'The starting reading speed; keep it between the minimum and maximum.',
		key: 'initialWordsPerMinute',
		minimum: 1,
		maximum: HARD_MAX_WORDS_PER_MINUTE,
	},
	{
		name: 'Maximum speed (WPM)',
		description:
			'The Faster control cannot go above this speed or below the initial speed.',
		key: 'maxWordsPerMinute',
		minimum: 1,
		maximum: HARD_MAX_WORDS_PER_MINUTE,
	},
	{
		name: 'Speed step (WPM)',
		description: 'The amount added or subtracted by each speed control.',
		key: 'wordsPerMinuteStep',
		minimum: 1,
		maximum: HARD_MAX_WORDS_PER_MINUTE,
	},
];

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readIntegerSetting(
	data: Record<string, unknown>,
	key: keyof LoopTextSettings,
	defaultValue: number,
	minimum: number,
	maximum: number,
	invalidSettings: string[],
): number {
	const value = data[key];
	if (value === undefined) {
		return defaultValue;
	}
	if (
		typeof value === 'number' &&
		Number.isInteger(value) &&
		value >= minimum &&
		value <= maximum
	) {
		return value;
	}

	invalidSettings.push(key);
	return defaultValue;
}

export function normalizeLoopTextSettings(data: unknown): LoopTextSettings {
	if (data === undefined || data === null) {
		return { ...DEFAULT_LOOP_TEXT_SETTINGS };
	}
	if (!isRecord(data)) {
		new Notice('Invalid loop text settings were reset to defaults.');
		return { ...DEFAULT_LOOP_TEXT_SETTINGS };
	}

	const invalidSettings: string[] = [];
	const settings: LoopTextSettings = {
		maxTextLength: readIntegerSetting(
			data,
			'maxTextLength',
			DEFAULT_LOOP_TEXT_SETTINGS.maxTextLength,
			1,
			HARD_MAX_TEXT_LENGTH,
			invalidSettings,
		),
		initialWordsPerMinute: readIntegerSetting(
			data,
			'initialWordsPerMinute',
			DEFAULT_LOOP_TEXT_SETTINGS.initialWordsPerMinute,
			1,
			HARD_MAX_WORDS_PER_MINUTE,
			invalidSettings,
		),
		minWordsPerMinute: readIntegerSetting(
			data,
			'minWordsPerMinute',
			DEFAULT_LOOP_TEXT_SETTINGS.minWordsPerMinute,
			1,
			HARD_MAX_WORDS_PER_MINUTE,
			invalidSettings,
		),
		maxWordsPerMinute: readIntegerSetting(
			data,
			'maxWordsPerMinute',
			DEFAULT_LOOP_TEXT_SETTINGS.maxWordsPerMinute,
			1,
			HARD_MAX_WORDS_PER_MINUTE,
			invalidSettings,
		),
		wordsPerMinuteStep: readIntegerSetting(
			data,
			'wordsPerMinuteStep',
			DEFAULT_LOOP_TEXT_SETTINGS.wordsPerMinuteStep,
			1,
			HARD_MAX_WORDS_PER_MINUTE,
			invalidSettings,
		),
	};

	if (
		settings.minWordsPerMinute > settings.initialWordsPerMinute ||
		settings.initialWordsPerMinute > settings.maxWordsPerMinute
	) {
		settings.initialWordsPerMinute =
			DEFAULT_LOOP_TEXT_SETTINGS.initialWordsPerMinute;
		settings.minWordsPerMinute =
			DEFAULT_LOOP_TEXT_SETTINGS.minWordsPerMinute;
		settings.maxWordsPerMinute =
			DEFAULT_LOOP_TEXT_SETTINGS.maxWordsPerMinute;
		invalidSettings.push('speed range');
	}

	if (invalidSettings.length > 0) {
		new Notice(
			'Some saved loop text settings were invalid and have been reset to defaults.',
		);
	}

	return settings;
}

function validateSpeedRange(settings: LoopTextSettings): string | null {
	if (settings.minWordsPerMinute > settings.initialWordsPerMinute) {
		return 'Minimum speed cannot exceed the initial speed.';
	}
	if (settings.initialWordsPerMinute > settings.maxWordsPerMinute) {
		return 'Maximum speed cannot be less than the initial speed.';
	}
	return null;
}

export class LoopTextSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: LoopTextPlugin,
	) {
		super(app, plugin);
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{
				type: 'group',
				heading: 'Reading',
				items: NUMERIC_SETTING_DEFINITIONS.map(
					({ name, description, key, minimum, maximum }) => ({
						name,
						desc: description,
						control: {
							type: 'number',
							key,
							min: minimum,
							max: maximum,
							step: 1,
							defaultValue: DEFAULT_LOOP_TEXT_SETTINGS[key],
							validate: (value) =>
								this.validateNumberSetting(
									name,
									key,
									value,
									minimum,
									maximum,
								),
						},
					}),
				),
			},
		];
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		new Setting(containerEl).setName('Reading').setHeading();

		for (const definition of NUMERIC_SETTING_DEFINITIONS) {
			this.addNumberSetting(definition);
		}
	}

	private addNumberSetting(definition: NumericSettingDefinition): void {
		const { name, description, key, minimum, maximum } = definition;
		new Setting(this.containerEl)
			.setName(name)
			.setDesc(description)
			.addText((input) => {
				input.inputEl.type = 'number';
				input.inputEl.min = String(minimum);
				input.inputEl.max = String(maximum);
				input.inputEl.step = '1';
				input.inputEl.addClass('loop-text-setting-input');
				input.setValue(String(this.plugin.settings[key]));
				input.inputEl.addEventListener('change', () => {
					const rawValue = input.getValue();
					const value = Number(rawValue);
					const currentValue = this.plugin.settings[key];
					const validationError = this.validateNumberSetting(
						name,
						key,
						value,
						minimum,
						maximum,
					);
					if (rawValue.trim() === '' || validationError) {
						new Notice(
							validationError ??
								`${name} must be an integer from ${minimum} to ${maximum}.`,
						);
						input.setValue(String(currentValue));
						return;
					}

					const updatedSettings = {
						...this.plugin.settings,
						[key]: value,
					};
					void this.plugin.saveSettings(updatedSettings).catch(
						(error: unknown) => {
							input.setValue(String(this.plugin.settings[key]));
							const detail =
								error instanceof Error
									? ` ${error.message}`
									: '';
							new Notice(`Could not save ${name}.${detail}`);
						},
					);
				});
			});
	}

	private validateNumberSetting(
		name: string,
		key: keyof LoopTextSettings,
		value: number,
		minimum: number,
		maximum: number,
	): string | undefined {
		if (!Number.isInteger(value) || value < minimum || value > maximum) {
			return `${name} must be an integer from ${minimum} to ${maximum}.`;
		}

		if (key === 'maxTextLength' || key === 'wordsPerMinuteStep') {
			return undefined;
		}

		const updatedSettings: LoopTextSettings = {
			...this.plugin.settings,
			[key]: value,
		};
		return validateSpeedRange(updatedSettings) ?? undefined;
	}
}

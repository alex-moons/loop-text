import { App, Modal } from 'obsidian';
import type { LoopTextSettings } from './settings';

export class LoopTextModal extends Modal {
	private readonly text: string;
	private readonly settings: LoopTextSettings;
	private readonly wordCount: number;
	private wordsPerMinute: number;
	private copyWidth = 0;
	private averageWordWidth = 0;
	private offset = 0;
	private lastFrameTime: number | null = null;
	private animationFrame: number | null = null;
	private trackEl: HTMLElement | null = null;
	private copyEl: HTMLElement | null = null;
	private speedLabelEl: HTMLElement | null = null;
	private slowerButton: HTMLButtonElement | null = null;
	private fasterButton: HTMLButtonElement | null = null;

	private readonly handleResize = () => this.measureCopyWidth();
	private readonly animate = (time: number) => {
		if (!this.trackEl) {
			return;
		}

		if (this.lastFrameTime !== null && this.copyWidth > 0) {
			const elapsedSeconds = (time - this.lastFrameTime) / 1000;
			const pixelsPerSecond =
				(this.averageWordWidth * this.wordsPerMinute) / 60;
			this.offset =
				(this.offset + pixelsPerSecond * elapsedSeconds) %
				this.copyWidth;
			this.trackEl.style.transform = `translate3d(-${this.offset}px, 0, 0)`;
		}

		this.lastFrameTime = time;
		this.animationFrame = window.requestAnimationFrame(this.animate);
	};

	constructor(app: App, text: string, settings: LoopTextSettings) {
		super(app);
		this.text = text.replace(/\s+/g, ' ').trim();
		this.settings = settings;
		this.wordCount = Math.max(1, this.text.split(' ').length);
		this.wordsPerMinute = settings.initialWordsPerMinute;
		this.containerEl.addClass('loop-text-modal-container');
		this.modalEl.addClass('loop-text-modal');
		this.contentEl.addClass('loop-text-modal-content');
	}

	onOpen(): void {
		const viewport = this.contentEl.createDiv({
			cls: 'loop-text-modal-viewport',
		});

		this.trackEl = viewport.createDiv({
			cls: 'loop-text-modal-track',
		});
		this.copyEl = this.trackEl.createSpan({
			cls: 'loop-text-modal-copy',
		});
		this.copyEl.createSpan({
			cls: 'loop-text-modal-copy-text',
			text: this.text,
		});
		const repeatedCopy = this.trackEl.createSpan({
			cls: 'loop-text-modal-copy',
			attr: { 'aria-hidden': 'true' },
		});
		repeatedCopy.createSpan({
			cls: 'loop-text-modal-copy-text',
			text: this.text,
		});

		const controls = this.contentEl.createDiv({
			cls: 'loop-text-modal-controls',
		});

		this.slowerButton = controls.createEl('button', {
			text: 'Slower',
			cls: 'loop-text-modal-control',
			attr: { type: 'button' },
		});
		this.slowerButton.addEventListener('click', () => {
			this.wordsPerMinute = Math.max(
				this.settings.minWordsPerMinute,
				this.wordsPerMinute - this.settings.wordsPerMinuteStep,
			);
			this.updateSpeedControls();
		});

		this.speedLabelEl = controls.createSpan({
			cls: 'loop-text-modal-speed',
		});

		this.fasterButton = controls.createEl('button', {
			text: 'Faster',
			cls: 'loop-text-modal-control',
			attr: { type: 'button' },
		});
		this.fasterButton.addEventListener('click', () => {
			this.wordsPerMinute = Math.min(
				this.settings.maxWordsPerMinute,
				this.wordsPerMinute + this.settings.wordsPerMinuteStep,
			);
			this.updateSpeedControls();
		});

		const invertButton = controls.createEl('button', {
			text: 'Invert colors',
			cls: 'loop-text-modal-control',
			attr: { type: 'button', 'aria-pressed': 'false' },
		});
		invertButton.addEventListener('click', () => {
			const inverted = this.modalEl.classList.toggle(
				'loop-text-modal-inverted',
			);
			invertButton.setAttribute('aria-pressed', String(inverted));
		});

		const closeButton = controls.createEl('button', {
			text: 'Close',
			cls: 'loop-text-modal-control',
			attr: { type: 'button' },
		});
		closeButton.addEventListener('click', () => this.close());

		this.updateSpeedControls();
		window.addEventListener('resize', this.handleResize);
		window.visualViewport?.addEventListener('resize', this.handleResize);
		this.measureCopyWidth();
		this.animationFrame = window.requestAnimationFrame(this.animate);
	}

	onClose(): void {
		window.removeEventListener('resize', this.handleResize);
		window.visualViewport?.removeEventListener('resize', this.handleResize);
		if (this.animationFrame !== null) {
			window.cancelAnimationFrame(this.animationFrame);
		}
		this.contentEl.empty();
		this.trackEl = null;
		this.copyEl = null;
		this.speedLabelEl = null;
		this.slowerButton = null;
		this.fasterButton = null;
	}

	private measureCopyWidth(): void {
		if (!this.copyEl) {
			return;
		}

		const width = this.copyEl.getBoundingClientRect().width;
		if (width > 0) {
			this.copyWidth = width;
			this.offset %= width;
			this.averageWordWidth = width / this.wordCount;
		}
	}

	private updateSpeedControls(): void {
		if (this.speedLabelEl) {
			this.speedLabelEl.setText(`${this.wordsPerMinute} wpm`);
		}
		if (this.slowerButton) {
			this.slowerButton.disabled =
				this.wordsPerMinute <= this.settings.minWordsPerMinute;
		}
		if (this.fasterButton) {
			this.fasterButton.disabled =
				this.wordsPerMinute >= this.settings.maxWordsPerMinute;
		}
	}
}

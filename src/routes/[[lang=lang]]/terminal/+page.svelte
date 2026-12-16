<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { get } from 'svelte/store';
	import { SITE, SITE_URL } from '#lib/data.ts';
	import { contactEmail } from '#lib/contact.ts';
	import { fill, lang, t } from '#lib/i18n.ts';
	import { lgoto } from '#lib/paths.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import Button from '#lib/components/Button.svelte';
	import { copyText } from '#lib/share.ts';
	import { switchLanguage } from '#lib/stores/pageFlash.ts';
	import { showToast } from '#lib/stores/toast.ts';
	import {
		SNAKE_HEIGHT,
		SNAKE_TICK_MS,
		SNAKE_WIDTH,
		VISIBLE_COMMANDS,
		WORKING_DIRECTORY,
		buildHelp,
		buildManual,
		completeTerminalInput,
		directionFrom,
		entryPath,
		findCommand,
		findEntry,
		listPath,
		moveSnake,
		newSnake,
		nextApple,
		parseCommand,
		promptPath,
		renderSnakeBoard,
		resolveDirectory,
		resolveTarget,
		searchEntries,
		steerSnake,
		usageFor,
		type Point,
		type SnakeDirection,
		type SnakeState
	} from '#lib/terminal.ts';
	import { cycleTheme } from '#lib/tweaks.ts';
	import type { ContentLang } from '#lib/content/types.ts';
	import type { PageData } from './$types';

	import MatrixRain from '#lib/components/MatrixRain.svelte';
	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	type LineKind = 'system' | 'input' | 'output' | 'error' | 'art';

	interface Line {
		id: number;
		kind: LineKind;
		text: string;
	}

	interface GuessGame {
		target: number;
		attempts: number;
	}

	const USER = 'guest@nexenne';
	const SHORT_PROMPT = '~ $';
	/** How many stack entries `stack` and `cat stack.txt` print before stopping. */
	const STACK_LIMIT = 18;
	const HISTORY_LIMIT = 50;
	/** Delay between scan lines, slow enough to read but not to wait through. */
	const SCAN_STEP_MS = 260;
	const QUICK_COMMANDS = ['help', 'ls', 'whoami', 'open', 'scan', 'snake'];
	const ARROW_KEYS: Record<string, SnakeDirection> = {
		ArrowUp: 'up',
		ArrowDown: 'down',
		ArrowLeft: 'left',
		ArrowRight: 'right'
	};

	const quickCommands = VISIBLE_COMMANDS.filter((command) => QUICK_COMMANDS.includes(command.name));

	let input = $state('');
	let inputEl: HTMLInputElement | undefined = $state();
	let logEl: HTMLDivElement | undefined = $state();
	let lineId = 0;
	let history: string[] = [];
	let historyIndex = -1;
	let matrixMode = $state(false);
	let guess = $state<GuessGame | null>(null);
	let snake = $state<SnakeState | null>(null);
	/** The id of the log line the live board redraws into. */
	let boardLineId: number | null = null;
	let snakeTimer: ReturnType<typeof setInterval> | null = null;
	/** The turn the player asked for, applied on the next tick. */
	let steered: SnakeDirection | null = null;
	let scanRunning = $state(false);
	let timers: ReturnType<typeof setTimeout>[] = [];
	let asyncRun = 0;
	let lines: Line[] = $state([]);
	/** Current directory in the virtual tree: '' is the root. */
	let cwd = $state('');

	// The index the filesystem commands read, in the language being browsed.
	let content = $derived({
		work: data.work.map((b) => b.byLang[$lang as ContentLang] ?? Object.values(b.byLang)[0]),
		blog: data.blog.map((b) => b.byLang[$lang as ContentLang] ?? Object.values(b.byLang)[0])
	});
	let prompt = $derived(`${USER}:${promptPath(cwd)}$`);

	let busy = $derived(scanRunning || Boolean(snake) || Boolean(guess));
	let statusText = $derived(
		snake
			? fill($t('terminal.status.snake'), { score: snake.score })
			: guess
				? fill($t('terminal.status.guess'), { attempts: guess.attempts })
				: scanRunning
					? $t('terminal.status.scan')
					: matrixMode
						? $t('terminal.status.matrix')
						: $t('terminal.status.ready')
	);

	function tt(key: string): string {
		return get(t)(key);
	}

	function line(kind: LineKind, text: string): Line {
		lineId += 1;
		return { id: lineId, kind, text };
	}

	function bootLines(): Line[] {
		return [
			line('system', tt('terminal.boot.tty')),
			line('system', fill(tt('terminal.boot.operator'), { owner: SITE.owner.toLowerCase() })),
			line('output', tt('terminal.boot')),
			line('output', tt('terminal.boot.try'))
		];
	}

	function push(kind: LineKind, text: string) {
		lines = [...lines, line(kind, text)];
		void scrollDown();
	}

	async function scrollDown() {
		await tick();
		if (logEl) logEl.scrollTop = logEl.scrollHeight;
	}

	function focusInput() {
		inputEl?.focus({ preventScroll: true });
	}

	function focusInputForFinePointer() {
		if (window.matchMedia('(pointer: fine)').matches) focusInput();
	}

	/** Cancel a running scan only. A snake game is separate and survives this. */
	function stopScan() {
		asyncRun += 1;
		for (const timer of timers) clearTimeout(timer);
		timers = [];
		scanRunning = false;
	}

	/** Stop everything the page has running: used by reset, cancel and unmount. */
	function stopTimers() {
		stopScan();
		stopSnakeTimer();
	}

	function resetTerminal() {
		stopTimers();
		cwd = '';
		guess = null;
		snake = null;
		matrixMode = false;
		historyIndex = -1;
		lines = bootLines();
		void scrollDown();
	}

	function clearScreen() {
		lines = [];
		void scrollDown();
	}

	function cancelActivity() {
		// Read the sources directly rather than the reactive `busy`, so this does
		// not depend on when Svelte last flushed.
		const hadActivity = scanRunning || Boolean(guess) || Boolean(snake);
		stopTimers();
		guess = null;
		snake = null;
		if (hadActivity) {
			push('input', '^C');
			push('system', tt('terminal.cancelled'));
		}
	}

	function startGuess() {
		guess = { target: Math.floor(Math.random() * 9) + 1, attempts: 0 };
		push('output', tt('terminal.guess.start'));
	}

	function playGuess(raw: string): boolean {
		if (!guess) return false;
		const numberText = raw.replace(/^guess\s*/i, '').trim();
		if (numberText === 'stop' || numberText === 'quit') {
			push('output', tt('terminal.guess.stop'));
			guess = null;
			return true;
		}
		if (!/^[1-9]$/.test(numberText)) return false;
		const number = Number(numberText);
		guess.attempts += 1;
		if (number === guess.target) {
			push('output', fill(tt('terminal.guess.hit'), { attempts: guess.attempts }));
			guess = null;
		} else {
			push('output', number < guess.target ? tt('terminal.guess.low') : tt('terminal.guess.high'));
		}
		return true;
	}

	/**
	 * Start a real game: the snake moves on its own from here, and steering only
	 * changes where it is heading. It used to advance one cell per typed command,
	 * which is not a game of snake.
	 */
	function startSnake() {
		stopSnakeTimer();
		snake = newSnake();
		steered = null;
		push('output', tt('terminal.snake.start'));
		boardLineId = pushBoard(snake);
		snakeTimer = setInterval(tickSnake, SNAKE_TICK_MS);
	}

	function stopSnakeTimer() {
		if (snakeTimer) clearInterval(snakeTimer);
		snakeTimer = null;
		boardLineId = null;
	}

	function boardText(state: SnakeState): string {
		const score = fill(tt('terminal.snake.score'), { score: state.score });
		return `${score}\n${renderSnakeBoard(state, SNAKE_WIDTH, SNAKE_HEIGHT)}`;
	}

	/** Append the board and return the line id, so later frames can redraw it. */
	function pushBoard(state: SnakeState): number {
		push('art', boardText(state));
		return lineId;
	}

	/**
	 * Redraw the board in place. Appending a frame per tick would bury the session
	 * under hundreds of boards, so the game owns one line and rewrites it.
	 */
	function drawBoard(state: SnakeState) {
		const text = boardText(state);
		// `clear` can wipe the board out from under a running game; put it back
		// rather than ticking on invisibly.
		if (boardLineId === null || !lines.some((item) => item.id === boardLineId)) {
			boardLineId = pushBoard(state);
			return;
		}
		lines = lines.map((item) => (item.id === boardLineId ? { ...item, text } : item));
	}

	function pickApple(body: Point[], score: number): Point {
		return nextApple(body, score, SNAKE_WIDTH, SNAKE_HEIGHT);
	}

	function endSnake(message: string, kind: LineKind) {
		stopSnakeTimer();
		snake = null;
		steered = null;
		push(kind, message);
	}

	/** One frame of the game. */
	function tickSnake() {
		if (!snake) return;
		const direction = steerSnake(snake.direction, steered);
		steered = null;
		const move = moveSnake(
			{ ...snake, direction },
			direction,
			SNAKE_WIDTH,
			SNAKE_HEIGHT,
			pickApple
		);

		if (move.result === 'wall' || move.result === 'self') {
			endSnake(
				fill(tt('terminal.snake.over'), {
					reason: move.result === 'wall' ? tt('terminal.snake.wall') : tt('terminal.snake.self'),
					x: move.head[0],
					y: move.head[1]
				}),
				'error'
			);
			return;
		}

		snake = move.state;
		drawBoard(move.state);
		if (move.result === 'won') endSnake(tt('terminal.snake.won'), 'output');
	}

	function playSnake(raw: string): boolean {
		if (!snake) return false;
		const command = raw.trim().toLowerCase();
		if (command === 'stop' || command === 'quit') {
			endSnake(fill(tt('terminal.snake.stop'), { score: snake.score }), 'output');
			return true;
		}

		const direction = directionFrom(command);
		if (!direction) return false;
		steered = direction;
		return true;
	}

	/** Steer from the d-pad or the arrow keys: no history entry, no echoed line. */
	function steer(direction: SnakeDirection) {
		if (!snake) return;
		steered = direction;
	}

	function scan() {
		stopScan();
		scanRunning = true;
		const run = asyncRun;
		const steps = tt('terminal.scan.steps').split('|');
		steps.forEach((step, index) => {
			const timer = setTimeout(() => {
				if (run !== asyncRun) return;
				push('output', step);
				if (index === steps.length - 1) {
					scanRunning = false;
					timers = [];
				}
			}, index * SCAN_STEP_MS);
			timers = [...timers, timer];
		});
	}

	async function copyEmail() {
		const email = contactEmail();
		if (await copyText(email)) {
			showToast(tt('toast.email'), { tone: 'success' });
			push('output', fill(tt('terminal.email.copied'), { email }));
			return;
		}
		showToast(tt('toast.copyfail'), { tone: 'error' });
		push('error', fill(tt('terminal.email.fallback'), { email }));
	}

	/**
	 * A neofetch-style system card: the mascot in ASCII beside real build facts.
	 * The revision, commit and date come from the build, so the card reports the
	 * site actually being served rather than a hardcoded blurb.
	 */
	function neofetch(): string {
		const art = ['    /\\_/\\  ', '   ( o.o ) ', '    > ^ <  ', '   /|   |\\ ', '  (_|   |_)'];
		const facts: [string, string][] = [
			[`${SITE.owner.toLowerCase()}@nexenne`, ''],
			['os', 'nexenne-web 1.0'],
			['host', tt('terminal.out.host')],
			['shell', 'browser tty0'],
			['role', SITE.role],
			['where', tt('footer.location')],
			['rev', `${SITE.revision} · ${SITE.commit || 'local'}`],
			['built', SITE.updated || 'dev'],
			['stack', SITE.stack.slice(0, 6).join(' ')],
			[
				'content',
				fill(tt('terminal.out.content'), { w: content.work.length, b: content.blog.length })
			]
		];
		const rows = facts.map(([key, value]) => (value ? `${key.padEnd(9)}${value}` : key));
		const height = Math.max(art.length, rows.length);
		return Array.from({ length: height }, (_, i) => {
			const left = (art[i] ?? '').padEnd(13);
			return `${left}${rows[i] ?? ''}`.trimEnd();
		}).join('\n');
	}

	/** Rebuild the visible session as plain text, prompts included. */
	function transcript(): string {
		return lines
			.map((item) => (item.kind === 'input' ? `${prompt} ${item.text}` : item.text))
			.join('\n');
	}

	async function copyTranscript() {
		const copied = await copyText(transcript());
		showToast(copied ? tt('terminal.transcript.copied') : tt('toast.copyfail'), {
			tone: copied ? 'success' : 'error'
		});
		focusInputForFinePointer();
	}

	function openPage(target: string): boolean {
		const path = resolveTarget(target);
		if (!path) return false;
		push('output', fill(tt('terminal.opening'), { target }));
		lgoto(path);
		return true;
	}

	function runRaw(raw: string) {
		const commandText = raw.trim();
		if (!commandText) return;
		// A steer is not a command: echoing it would fight the live board for space.
		if (snake && directionFrom(commandText)) {
			playSnake(commandText);
			return;
		}
		push('input', commandText);
		if (playSnake(commandText)) return;
		if (playGuess(commandText)) return;

		const parsed = parseCommand(commandText);
		if (parsed.error) {
			push('error', tt('terminal.error.quote'));
			return;
		}

		const [rawName = '', ...args] = parsed.args;
		const command = findCommand(rawName);
		if (!command) {
			push('error', fill(tt('terminal.error.command'), { command: commandText }));
			return;
		}

		switch (command.name) {
			case 'help':
				push('output', buildHelp(tt));
				break;
			case 'pwd':
				push('output', cwd ? `${WORKING_DIRECTORY}/${cwd}` : WORKING_DIRECTORY);
				break;
			case 'ls': {
				const listing = listPath(cwd, content, args[0]);
				if (listing === null) {
					push('error', fill(tt('terminal.ls.missing'), { dir: args[0] }));
				} else {
					push('output', listing || tt('terminal.ls.empty'));
				}
				break;
			}
			case 'cd': {
				const next = resolveDirectory(cwd, args[0]);
				if (next === null) {
					push('error', fill(tt('terminal.cd.missing'), { dir: args[0] }));
				} else {
					cwd = next;
				}
				break;
			}
			case 'find': {
				const term = args.join(' ').trim();
				if (!term) {
					push('error', tt('terminal.find.usage'));
					break;
				}
				const matches = searchEntries(term, content);
				if (!matches.length) {
					push('output', fill(tt('terminal.find.none'), { term }));
					break;
				}
				const width = Math.max(...matches.map((m) => m.entry.slug.length)) + 2;
				push(
					'output',
					matches.map((m) => `${m.dir}/${m.entry.slug.padEnd(width)}${m.entry.title}`).join('\n')
				);
				push('system', fill(tt('terminal.find.count'), { count: matches.length }));
				break;
			}
			case 'man': {
				const manual = args[0] ? buildManual(args[0], tt) : null;
				if (manual) push('output', manual);
				else push('error', fill(tt('terminal.man.missing'), { command: args[0] ?? '' }));
				break;
			}
			case 'neofetch':
				push('art', neofetch());
				break;
			case 'whoami':
				push(
					'output',
					`${SITE.owner}\n${SITE.role}\n${tt('terminal.out.focus')}\n${tt('footer.location')}`
				);
				break;
			case 'stack':
				push('output', SITE.stack.slice(0, STACK_LIMIT).join(' · '));
				break;
			case 'cat': {
				const file = args[0]?.toLowerCase();
				if (!file) {
					push('error', usageFor('cat', tt));
				} else if (file === 'about.txt') {
					push('output', `${SITE.owner}\n${SITE.role}\n${tt('terminal.out.focus')}`);
				} else if (file === 'contact.txt') {
					push('output', `${contactEmail()}\n${tt('footer.location')}\n${SITE_URL}`);
				} else if (file === 'stack.txt') {
					push('output', SITE.stack.slice(0, STACK_LIMIT).join('\n'));
				} else {
					const match = findEntry(file, content, cwd);
					if (match) {
						push(
							'output',
							`${match.entry.title}\n${match.entry.meta}\n\n${match.entry.summary}\n\n${entryPath(match)}`
						);
					} else {
						push('error', fill(tt('terminal.cat.missing'), { file }));
					}
				}
				break;
			}
			case 'open':
				if (!args[0]) {
					push('error', usageFor('open', tt));
				} else if (!openPage(args[0])) {
					const match = findEntry(args[0], content, cwd);
					if (match) {
						push('output', fill(tt('terminal.opening'), { target: match.entry.slug }));
						lgoto(entryPath(match));
					} else {
						push('error', fill(tt('terminal.open.missing'), { target: args[0] }));
					}
				}
				break;
			case 'email':
				void copyEmail();
				break;
			case 'date':
				push(
					'output',
					new Intl.DateTimeFormat(get(lang) === 'it' ? 'it-IT' : 'en-US', {
						dateStyle: 'full',
						timeStyle: 'medium'
					}).format(new Date())
				);
				break;
			case 'uname':
				push('output', 'nexenne-web 1.0 static-site sveltekit');
				break;
			case 'echo':
				push('output', args.join(' '));
				break;
			case 'history':
				push(
					'output',
					history
						.slice()
						.reverse()
						.map((entry, index) => `${String(index + 1).padStart(3, ' ')}  ${entry}`)
						.join('\n') || tt('terminal.history.empty')
				);
				break;
			case 'scan':
				scan();
				break;
			case 'fortune': {
				const fortunes = tt('terminal.fortunes').split('|');
				push('output', fortunes[Math.floor(Math.random() * fortunes.length)]);
				break;
			}
			case 'matrix':
				matrixMode = !matrixMode;
				push('output', matrixMode ? tt('terminal.matrix.on') : tt('terminal.matrix.off'));
				break;
			case 'theme':
				cycleTheme();
				push('output', tt('terminal.theme.changed'));
				break;
			case 'lang':
				push('output', tt('terminal.lang.changed'));
				switchLanguage();
				break;
			case 'guess':
				startGuess();
				if (args[0]) playGuess(args[0]);
				break;
			case 'snake':
				startSnake();
				break;
			case 'clear':
				clearScreen();
				break;
			case 'reset':
				resetTerminal();
				break;
			case 'coffee':
				push('output', tt('terminal.easter.coffee'));
				break;
			case 'sudo':
				push('error', tt('terminal.easter.sudo'));
				break;
			case 'rm':
				if (args.join(' ') === '-rf /') {
					push('output', tt('terminal.easter.rm'));
				} else {
					push('error', fill(tt('terminal.error.command'), { command: commandText }));
				}
				break;
			case 'xyzzy':
				push('art', tt('terminal.easter.xyzzy'));
				break;
			case 'opengl':
				push('output', tt('terminal.easter.opengl'));
				break;
		}
	}

	function submit() {
		const command = input.trim();
		input = '';
		if (!command) return;
		if (!(snake && directionFrom(command))) {
			history = [command, ...history.filter((entry) => entry !== command)].slice(0, HISTORY_LIMIT);
			historyIndex = -1;
		}
		runRaw(command);
	}

	function runShortcut(command: string) {
		input = command;
		submit();
		void tick().then(focusInputForFinePointer);
	}

	function completeInput() {
		const completion = completeTerminalInput(input);
		input = completion.value;
		if (completion.candidates.length > 1) push('output', completion.candidates.join('  '));
		void tick().then(focusInput);
	}

	function recallHistory(step: number) {
		if (!history.length) return;
		const next = Math.min(Math.max(historyIndex + step, -1), history.length - 1);
		historyIndex = next;
		input = next >= 0 ? history[next] : '';
	}

	function onInputKeydown(event: KeyboardEvent) {
		if (event.ctrlKey && event.key.toLowerCase() === 'l') {
			event.preventDefault();
			clearScreen();
			return;
		}

		// Only hijack Ctrl+C as "cancel" when there is nothing selected to copy,
		// so the browser's own copy still works inside the prompt.
		if (event.ctrlKey && event.key.toLowerCase() === 'c') {
			const hasSelection = inputEl && inputEl.selectionStart !== inputEl.selectionEnd;
			if (hasSelection) return;
			event.preventDefault();
			cancelActivity();
			input = '';
			return;
		}

		// While a game runs the arrow keys steer it; otherwise they walk history.
		if (snake && ARROW_KEYS[event.key]) {
			event.preventDefault();
			steer(ARROW_KEYS[event.key]);
			return;
		}

		if (event.key === 'ArrowUp') {
			event.preventDefault();
			recallHistory(1);
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			recallHistory(-1);
		} else if (event.key === 'Tab') {
			event.preventDefault();
			completeInput();
		}
	}

	/**
	 * Steer from wherever the focus happens to be.
	 *
	 * The prompt's own handler only sees keys typed into it, so after clicking the
	 * d-pad or a quick command the arrows went to the page and scrolled it instead
	 * of turning the snake. A running game owns the arrow keys.
	 *
	 * Letters are only taken when the prompt is not focused, otherwise typing
	 * `stop` would steer on the s and never reach the input.
	 */
	function onWindowKeydown(event: KeyboardEvent) {
		if (!snake || event.ctrlKey || event.metaKey || event.altKey) return;
		// Events from the prompt are already handled there; don't steer twice.
		if (event.target === inputEl) return;

		const direction = ARROW_KEYS[event.key] ?? directionFrom(event.key);
		if (!direction) return;
		event.preventDefault();
		steer(direction);
	}

	/** The d-pad steers and hands the prompt back, so `stop` stays one word away. */
	function steerFromPad(direction: SnakeDirection) {
		steer(direction);
		void tick().then(focusInputForFinePointer);
	}

	/**
	 * Clicking dead space in the shell focuses the prompt, the way a real terminal
	 * does. This is attached imperatively and stays out of the accessibility tree
	 * on purpose: it is pure pointer convenience, and every control in the shell
	 * is already reachable with Tab. Clicks on controls, and clicks that finish a
	 * text selection, are left alone.
	 */
	function clickToFocus(node: HTMLElement) {
		function onMouseUp(event: MouseEvent) {
			const target = event.target as HTMLElement | null;
			if (target?.closest('button, a, input, textarea')) return;
			if (window.getSelection()?.toString()) return;
			focusInput();
		}

		node.addEventListener('mouseup', onMouseUp);
		return { destroy: () => node.removeEventListener('mouseup', onMouseUp) };
	}

	onMount(() => {
		resetTerminal();
		void tick().then(focusInputForFinePointer);
	});

	onDestroy(stopTimers);
</script>

<svelte:window onkeydown={onWindowKeydown} />

<div class="page-anim">
	<PageHeader
		meta={$t('terminal.meta')}
		title={$t('terminal.title')}
		lede={$t('terminal.lede')}
		variant="terminal"
	/>

	<section class="section terminal-section">
		<div class="terminal-grid">
			<div
				class="terminal-shell"
				class:is-matrix={matrixMode}
				role="region"
				aria-label={$t('terminal.shell.label')}
				use:clickToFocus
			>
				<MatrixRain active={matrixMode} />

				<div class="terminal-bar">
					<span class="terminal-session">nexenne://terminal</span>
					<div class="terminal-bar-actions">
						<button
							type="button"
							onclick={(e) => {
								e.stopPropagation();
								void copyTranscript();
							}}
							aria-label={$t('terminal.action.copy')}
							title={$t('terminal.action.copy')}
						>
							⧉
						</button>
						<button
							type="button"
							onclick={(e) => {
								e.stopPropagation();
								resetTerminal();
							}}
							aria-label={$t('terminal.action.reset')}
							title={$t('terminal.action.reset')}
						>
							↻
						</button>
					</div>
				</div>

				<div bind:this={logEl} class="terminal-log" role="log" aria-live="polite">
					{#each lines as item (item.id)}
						{#if item.kind === 'input'}
							<pre class="terminal-line is-in"><span class="terminal-line-prompt">{prompt}</span
								>{item.text}</pre>
						{:else}
							<pre
								class="terminal-line"
								data-kind={item.kind}
								aria-hidden={item.kind === 'art' ? 'true' : undefined}>{item.text}</pre>
						{/if}
					{/each}
				</div>

				<form
					class="terminal-form"
					onsubmit={(e) => {
						e.preventDefault();
						submit();
					}}
				>
					<label class="sr-only" for="terminal-input">{$t('terminal.input')}</label>
					<span class="terminal-prompt" aria-hidden="true">
						<span class="terminal-prompt-full">{prompt}</span>
						<span class="terminal-prompt-short">{SHORT_PROMPT}</span>
					</span>
					<input
						id="terminal-input"
						bind:this={inputEl}
						bind:value={input}
						onkeydown={onInputKeydown}
						autocomplete="off"
						autocapitalize="none"
						enterkeyhint="send"
						spellcheck="false"
						placeholder="help"
					/>
					<button
						class="terminal-submit"
						type="submit"
						aria-label={$t('terminal.action.run')}
						title={$t('terminal.action.run')}
					>
						↵
					</button>
				</form>

				<div class="terminal-statusbar">
					<span class="terminal-status" class:is-live={busy} role="status">
						<span class="terminal-status-dot" aria-hidden="true"></span>{statusText}
					</span>
					<span class="terminal-status-meta">
						{lines.length}
						{$t('terminal.lines')} · Ctrl+L {$t('terminal.key.clear')} · Ctrl+C
						{$t('terminal.key.cancel')}
					</span>
				</div>
			</div>

			<aside class="terminal-side">
				{#if snake}
					<div class="terminal-box terminal-controller">
						<div class="terminal-box-head">
							<h2>{$t('terminal.controller')}</h2>
							<span>{fill($t('terminal.snake.score'), { score: snake.score })}</span>
						</div>
						<div class="terminal-dpad">
							<button
								type="button"
								class="is-up"
								onclick={() => steerFromPad('up')}
								aria-label={$t('terminal.direction.up')}
							>
								↑
							</button>
							<button
								type="button"
								class="is-left"
								onclick={() => steerFromPad('left')}
								aria-label={$t('terminal.direction.left')}
							>
								←
							</button>
							<button
								type="button"
								class="is-down"
								onclick={() => steerFromPad('down')}
								aria-label={$t('terminal.direction.down')}
							>
								↓
							</button>
							<button
								type="button"
								class="is-right"
								onclick={() => steerFromPad('right')}
								aria-label={$t('terminal.direction.right')}
							>
								→
							</button>
						</div>
						<Button size="sm" onclick={() => runShortcut('stop')}>
							{$t('terminal.controller.stop')}
						</Button>
					</div>
				{/if}

				<div class="terminal-box">
					<div class="terminal-box-head">
						<h2>{$t('terminal.commands')}</h2>
						<span>{$t('terminal.commands.hint')}</span>
					</div>
					<ul class="terminal-shortcuts">
						{#each quickCommands as command (command.name)}
							<li>
								<button type="button" onclick={() => runShortcut(command.name)} data-hover>
									<span class="terminal-shortcut-name">
										{command.name}{#if command.arg}&nbsp;{command.arg}{/if}
									</span>
									<span class="terminal-shortcut-desc">{$t(command.descriptionKey)}</span>
								</button>
							</li>
						{/each}
					</ul>
				</div>

				<div class="terminal-box">
					<div class="terminal-box-head">
						<h2>{$t('terminal.notes')}</h2>
					</div>
					<p class="terminal-note">{$t('terminal.notes.body')}</p>
					<ul class="terminal-keys">
						<li><kbd>↑ ↓</kbd> <span>{$t('terminal.key.history')}</span></li>
						<li><kbd>Tab</kbd> <span>{$t('terminal.key.complete')}</span></li>
						<li><kbd>Ctrl+L</kbd> <span>{$t('terminal.key.clear')}</span></li>
						<li><kbd>Ctrl+C</kbd> <span>{$t('terminal.key.cancel')}</span></li>
					</ul>
				</div>
			</aside>
		</div>
	</section>
</div>

<style>
	.terminal-section {
		padding-top: var(--sp-6);
	}
	.terminal-grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(260px, 310px);
		gap: var(--sp-5);
		align-items: start;
	}
	/* The shell is the whole panel: chrome, log, prompt and status live in one
	   bordered box so the page has a single frame instead of a box inside a box. */
	.terminal-shell {
		position: relative;
		min-width: 0;
		height: clamp(460px, 66svh, 680px);
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto auto;
		border: 1px solid var(--line);
		border-radius: var(--r-md);
		background: color-mix(in oklab, var(--bg), black 6%);
		box-shadow: var(--shadow);
		font-family: var(--font-mono);
		overflow: hidden;
	}
	.terminal-shell:focus-within {
		border-color: color-mix(in oklab, var(--accent), var(--line) 45%);
	}
	/* A single soft wash from the top-left corner, kept behind every row. */
	.terminal-shell::before {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: radial-gradient(
			circle at 18% -10%,
			color-mix(in oklab, var(--accent), transparent 88%),
			transparent 42%
		);
	}
	.terminal-shell > * {
		position: relative;
		z-index: 1;
	}
	.terminal-bar {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		padding: 10px 12px 10px 16px;
		border-bottom: 1px solid var(--line);
		background: color-mix(in oklab, var(--bg-elev), transparent 12%);
	}
	.terminal-session {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		color: var(--muted);
		font-size: 11px;
		letter-spacing: 0.08em;
	}
	.terminal-session::before {
		content: '';
		width: 7px;
		height: 7px;
		border-radius: 2px;
		background: var(--accent);
	}
	.terminal-bar-actions {
		display: flex;
		gap: 4px;
		margin-left: auto;
	}
	.terminal-bar-actions button,
	.terminal-submit {
		display: grid;
		place-items: center;
		border: 1px solid transparent;
		border-radius: var(--r-xs);
		background: transparent;
		color: var(--muted);
		font-family: var(--font-mono);
		cursor: pointer;
		transition:
			color var(--t-fast) var(--ease),
			border-color var(--t-fast) var(--ease),
			background var(--t-fast) var(--ease);
	}
	.terminal-bar-actions button {
		width: 27px;
		height: 25px;
		font-size: 14px;
	}
	.terminal-bar-actions button:hover,
	.terminal-bar-actions button:focus-visible,
	.terminal-submit:hover,
	.terminal-submit:focus-visible {
		color: var(--ink);
		border-color: var(--line-2);
		background: var(--bg);
		outline: 0;
	}
	.terminal-log {
		min-height: 0;
		overflow: auto;
		padding: 16px 18px;
		overscroll-behavior: contain;
		scrollbar-gutter: stable;
		cursor: text;
	}
	.terminal-line {
		margin: 0 0 8px 0;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		font-family: var(--font-mono);
		font-size: clamp(12px, 1.8vw, 13px);
		line-height: 1.6;
		color: var(--ink-2);
	}
	.terminal-line[data-kind='system'] {
		color: var(--muted);
	}
	.terminal-line[data-kind='error'] {
		color: var(--term-error);
	}
	.terminal-line[data-kind='art'] {
		margin-bottom: 12px;
		color: var(--ink);
		line-height: 1.35;
	}
	/* Echoed commands: the prompt stays muted so the typed text reads first. */
	.terminal-line.is-in {
		margin-top: 14px;
		color: var(--accent);
	}
	.terminal-line.is-in:first-child {
		margin-top: 0;
	}
	.terminal-line-prompt {
		margin-right: 0.6ch;
		color: var(--muted);
		user-select: none;
	}
	.terminal-form {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 10px;
		align-items: center;
		padding: 12px 12px 12px 16px;
		border-top: 1px solid var(--line);
		background: color-mix(in oklab, var(--bg-elev), transparent 12%);
		color: var(--accent);
		font-family: var(--font-mono);
		font-size: 13px;
	}
	.terminal-prompt {
		white-space: nowrap;
	}
	.terminal-prompt-short {
		display: none;
	}
	.terminal-form input {
		min-width: 0;
		border: 0;
		background: transparent;
		color: var(--ink);
		font: inherit;
		caret-color: var(--accent);
	}
	.terminal-form input::placeholder {
		color: var(--muted);
	}
	.terminal-submit {
		width: 30px;
		height: 28px;
		color: var(--accent);
		font-size: 16px;
	}
	.terminal-statusbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-3);
		padding: 7px 14px;
		border-top: 1px solid var(--line);
		background: var(--bg);
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 10px;
		letter-spacing: 0.04em;
	}
	.terminal-status {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		white-space: nowrap;
	}
	.terminal-status.is-live {
		color: var(--accent);
	}
	.terminal-status-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentcolor;
	}
	/* Only a running task pulses, so the dot means something rather than decorating. */
	.terminal-status.is-live .terminal-status-dot {
		animation: terminal-pulse 1.6s var(--ease) infinite;
	}
	.terminal-status-meta {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	/* matrix: real falling glyphs on a canvas (MatrixRain.svelte), plus a green cast
	   on the log so the whole panel reads as the mode. */
	.terminal-shell.is-matrix .terminal-line,
	.terminal-shell.is-matrix .terminal-form input {
		color: var(--term-matrix);
	}
	.terminal-shell.is-matrix .terminal-line[data-kind='error'] {
		color: var(--term-error);
	}
	.terminal-side {
		display: grid;
		gap: var(--sp-4);
	}
	.terminal-box {
		border: 1px solid var(--line);
		border-radius: var(--r-md);
		padding: var(--sp-4) var(--sp-5) var(--sp-5);
		background: var(--bg-elev);
	}
	.terminal-box-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 10px;
		margin-bottom: 14px;
	}
	.terminal-box-head h2 {
		margin: 0;
		font-size: var(--fs-md);
	}
	.terminal-box-head > span {
		color: var(--muted);
		font-family: var(--font-mono);
		font-size: 9.5px;
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
	/* One row per command, read like a short man page rather than a button grid. */
	.terminal-shortcuts {
		display: grid;
		gap: 2px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.terminal-shortcuts button {
		width: 100%;
		display: grid;
		grid-template-columns: minmax(0, auto) minmax(0, 1fr);
		align-items: baseline;
		gap: 10px;
		padding: 7px 10px;
		border: 1px solid transparent;
		border-radius: var(--r-sm);
		background: transparent;
		text-align: left;
		cursor: pointer;
		transition:
			border-color var(--t-fast) var(--ease),
			background var(--t-fast) var(--ease);
	}
	.terminal-shortcuts button:hover,
	.terminal-shortcuts button:focus-visible {
		border-color: var(--line-2);
		background: var(--bg);
		outline: 0;
	}
	.terminal-shortcut-name {
		font-family: var(--font-mono);
		font-size: 12px;
		color: var(--accent);
		white-space: nowrap;
	}
	.terminal-shortcut-desc {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--muted);
		font-size: 11.5px;
	}
	.terminal-shortcuts button:hover .terminal-shortcut-desc,
	.terminal-shortcuts button:focus-visible .terminal-shortcut-desc {
		color: var(--ink-2);
	}
	.terminal-note {
		margin: 0 0 14px;
		color: var(--ink-2);
		font-size: 13px;
		line-height: 1.55;
	}
	.terminal-keys {
		display: grid;
		gap: 7px;
		margin: 0;
		padding: 14px 0 0;
		border-top: 1px dashed var(--line);
		list-style: none;
	}
	.terminal-keys li {
		display: flex;
		align-items: center;
		gap: 10px;
		color: var(--muted);
		font-size: 11.5px;
	}
	.terminal-keys kbd {
		flex: none;
		min-width: 56px;
		padding: 3px 7px;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: var(--bg);
		color: var(--ink-2);
		font-family: var(--font-mono);
		font-size: 10.5px;
		text-align: center;
	}
	.terminal-controller {
		display: grid;
		gap: 14px;
		border-color: color-mix(in oklab, var(--accent), var(--line) 55%);
	}
	.terminal-dpad {
		display: grid;
		grid-template-columns: repeat(3, 42px);
		grid-template-rows: repeat(2, 42px);
		justify-content: center;
		gap: 5px;
	}
	.terminal-dpad button {
		display: grid;
		place-items: center;
		border: 1px solid var(--line-2);
		border-radius: 7px;
		background: var(--bg);
		color: var(--ink);
		font-size: 18px;
		cursor: pointer;
		box-shadow: 0 3px 0 var(--line);
	}
	.terminal-dpad button:active {
		transform: translateY(2px);
		box-shadow: 0 1px 0 var(--line);
	}
	.terminal-dpad button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.terminal-dpad .is-up {
		grid-column: 2;
	}
	.terminal-dpad .is-left {
		grid-column: 1;
		grid-row: 2;
	}
	.terminal-dpad .is-down {
		grid-column: 2;
		grid-row: 2;
	}
	.terminal-dpad .is-right {
		grid-column: 3;
		grid-row: 2;
	}
	@keyframes terminal-pulse {
		0%,
		100% {
			opacity: 1;
		}
		50% {
			opacity: 0.25;
		}
	}
	:global(.motion-off) .terminal-status.is-live .terminal-status-dot {
		animation: none;
	}
	@media (max-width: 900px) {
		.terminal-grid {
			grid-template-columns: 1fr;
		}
		.terminal-shell {
			height: clamp(440px, 68svh, 640px);
		}
		.terminal-side {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			align-items: start;
		}
		.terminal-controller {
			grid-column: span 2;
		}
	}
	@media (max-width: 560px) {
		.terminal-log {
			padding: 14px;
		}
		.terminal-form {
			gap: 8px;
			padding-left: 14px;
			font-size: 12px;
		}
		.terminal-prompt-full {
			display: none;
		}
		.terminal-prompt-short {
			display: inline;
		}
		.terminal-statusbar {
			padding: 7px 12px;
		}
		.terminal-status-meta {
			display: none;
		}
		.terminal-side {
			grid-template-columns: 1fr;
		}
		.terminal-controller {
			grid-column: auto;
		}
	}
</style>

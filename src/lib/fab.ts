/** What the settings button's scroll rule remembers between two scroll events. */
export interface FabScroll {
	/** Whether the button is away. */
	hidden: boolean;
	/** The scroll position of the last event, within the scrollable range. */
	lastY: number;
	/** The deepest position since the button went away. */
	peakY: number;
}

/** What the page tells the rule at a scroll event. */
export interface FabInput {
	y: number;
	maxY: number;
	open: boolean;
	focused: boolean;
	/** A pointer rests on one of the stack's buttons. */
	held: boolean;
}

export const FAB_TOP_ZONE = 120;
export const FAB_UP_MIN = 24;

/**
 * The next state of the settings button's scroll rule: it goes away
 * while the page scrolls down and comes back once the page has gone up by
 * FAB_UP_MIN from its deepest point; it stays within the first FAB_TOP_ZONE
 * pixels, while its panel is open and while it has keyboard focus. While a
 * pointer rests on the stack it neither leaves nor comes back, so no button
 * moves under the pointer; the positions are still tracked for the release.
 *
 * @param state The state after the previous event.
 * @param input The page at this event.
 * @return The new state.
 */
export function nextFab(state: FabScroll, input: FabInput): FabScroll {
	// Past the ends the page bounces (iOS): read positions within the range.
	const y = Math.min(Math.max(input.y, 0), Math.max(input.maxY, 0));
	if (input.open || input.focused) return { hidden: false, lastY: y, peakY: y };
	if (input.held) {
		return { hidden: state.hidden, lastY: y, peakY: state.hidden ? Math.max(state.peakY, y) : y };
	}
	if (y < FAB_TOP_ZONE) return { hidden: false, lastY: y, peakY: y };
	if (!state.hidden) {
		return y > state.lastY
			? { hidden: true, lastY: y, peakY: y }
			: { hidden: false, lastY: y, peakY: y };
	}
	const peakY = Math.max(state.peakY, y);
	return { hidden: peakY - y < FAB_UP_MIN, lastY: y, peakY };
}

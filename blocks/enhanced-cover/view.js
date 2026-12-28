/**
 * Pause/play behavior for RAN Enhanced Cover on the public page.
 *
 * Loads only when a block has a video. Expects the markup from `render.php`:
 * `.wp-block-ran-enhanced-cover`, `.ran-enhanced-cover__media`, and an optional
 * `.ran-enhanced-cover__toggle`. Video starts paused, and plays by itself only when
 * the visitor has not asked for reduced motion or paused it before. The button plays
 * it either way. Pause stops every block, here and in other open tabs, and is kept in
 * local storage for the visitor's next page. Play starts only the video beside it. The
 * saved pause is forgotten once no other video on the page is waiting to play. Turning
 * on reduced motion pauses video that is already playing, without saving that as the
 * visitor's choice.
 */
(function () {
	const STORAGE_KEY = 'ranEnhancedCoverPaused';

	/**
	 * Read whether the visitor has paused video on this site.
	 *
	 * @return {boolean} Whether video is paused. False when storage is unavailable.
	 */
	function getStoredPausePreference() {
		try {
			return 'true' === window.localStorage.getItem(STORAGE_KEY);
		} catch {
			// Storage can be unavailable in private or locked-down contexts.
			return false;
		}
	}

	/**
	 * Remember or forget that the visitor has paused video.
	 *
	 * @param {boolean} isPaused Whether video is paused.
	 */
	function setStoredPausePreference(isPaused) {
		try {
			// Other tabs only hear about a change, so clear an earlier pause first.
			window.localStorage.removeItem(STORAGE_KEY);

			if (isPaused) {
				window.localStorage.setItem(STORAGE_KEY, 'true');
			}
		} catch {
			// The control continues to work for the current page without storage.
		}
	}

	/**
	 * Update the label and state of the pause/play button.
	 *
	 * @param {HTMLElement} root     Block wrapper.
	 * @param {boolean}     isPaused Whether the video is paused.
	 */
	function setButtonState(root, isPaused) {
		const button = findPart(root, '.ran-enhanced-cover__toggle');

		if (!button) {
			return;
		}

		const label = button.querySelector('.ran-enhanced-cover__toggle-label');
		const playLabel = button.getAttribute('data-play-label') || 'Play';
		const pauseLabel = button.getAttribute('data-pause-label') || 'Pause';
		const nextLabel = isPaused ? playLabel : pauseLabel;

		button.setAttribute('aria-label', nextLabel);
		button.setAttribute('data-state', isPaused ? 'paused' : 'playing');

		if (label) {
			label.textContent = nextLabel;
		}
	}

	/**
	 * Pause one video.
	 *
	 * @param {HTMLElement}      root  Block wrapper.
	 * @param {HTMLVideoElement} video Video to pause.
	 * @param {boolean}          reset Whether to return to the first frame.
	 */
	function pauseVideo(root, video, reset) {
		video.pause();

		// Rewinding a video that hasn't started would replace its poster image.
		if (reset && video.currentTime > 0) {
			try {
				video.currentTime = 0;
			} catch {
				// A media stream without seekable metadata cannot be reset.
			}
		}

		root.classList.add('is-paused');
		setButtonState(root, true);
	}

	/**
	 * Play one video, returning to paused if the browser blocks playback.
	 *
	 * @param {HTMLElement}      root  Block wrapper.
	 * @param {HTMLVideoElement} video Video to play.
	 */
	function playVideo(root, video) {
		const playAttempt = video.play();

		root.classList.remove('is-paused');
		setButtonState(root, false);

		if (playAttempt && playAttempt.catch) {
			playAttempt.catch(function () {
				pauseVideo(root, video, false);
			});
		}
	}

	/**
	 * Find part of a block, ignoring any other cover nested in its content.
	 *
	 * @param {HTMLElement} root     Block wrapper.
	 * @param {string}      selector Selector for a direct child of the wrapper.
	 * @return {HTMLElement|null} Matching child, if any.
	 */
	function findPart(root, selector) {
		return root.querySelector(':scope > ' + selector);
	}

	/**
	 * Pause every block on the page.
	 */
	function pauseAll() {
		document
			.querySelectorAll('.wp-block-ran-enhanced-cover')
			.forEach(function (root) {
				const video = findPart(root, 'video.ran-enhanced-cover__media');

				if (video) {
					pauseVideo(root, video, true);
				}
			});
	}

	/**
	 * Pause every block, or play only the one whose button the visitor used.
	 *
	 * @param {MouseEvent} event Click event.
	 */
	function toggleCover(event) {
		const root = event.currentTarget.closest(
			'.wp-block-ran-enhanced-cover'
		);

		if (!root.classList.contains('is-paused')) {
			setStoredPausePreference(true);
			pauseAll();
			return;
		}

		playVideo(root, findPart(root, 'video.ran-enhanced-cover__media'));

		// Playing one of several videos isn't a wish for the rest to start again.
		if (
			!document.querySelector(
				'.wp-block-ran-enhanced-cover.is-paused > .ran-enhanced-cover__toggle'
			)
		) {
			setStoredPausePreference(false);
		}
	}

	/**
	 * Set up one block once, even if the script runs again.
	 *
	 * @param {HTMLElement} root     Block wrapper.
	 * @param {boolean}     isPaused Whether the video should start paused.
	 */
	function initCover(root, isPaused) {
		if (root.dataset.ranEnhancedCoverReady) {
			return;
		}

		root.dataset.ranEnhancedCoverReady = 'true';

		const video = findPart(root, 'video.ran-enhanced-cover__media');

		if (!video) {
			return;
		}

		const button = findPart(root, '.ran-enhanced-cover__toggle');

		if (isPaused) {
			pauseVideo(root, video, true);
		} else {
			playVideo(root, video);
		}

		if (button) {
			button.addEventListener('click', toggleCover);
			button.hidden = false;
		}
	}

	/**
	 * Set up every block, then follow a pause in other tabs and the motion setting.
	 */
	function init() {
		const mediaQuery =
			window.matchMedia &&
			window.matchMedia('(prefers-reduced-motion: reduce)');
		const prefersReducedMotion = !!(mediaQuery && mediaQuery.matches);
		const isPaused = prefersReducedMotion || getStoredPausePreference();
		const covers = document.querySelectorAll(
			'.wp-block-ran-enhanced-cover'
		);

		for (let index = 0; index < covers.length; index++) {
			initCover(covers[index], isPaused);
		}

		window.addEventListener('storage', function (event) {
			if (STORAGE_KEY === event.key && getStoredPausePreference()) {
				pauseAll();
			}
		});

		if (mediaQuery) {
			mediaQuery.addEventListener('change', function (event) {
				if (event.matches) {
					pauseAll();
				}
			});
		}
	}

	if ('loading' === document.readyState) {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();

/**
 * Pause/play behavior for RAN Enhanced Cover on the public page.
 *
 * Loads only when a block has a video. Expects the markup from `render.php`:
 * `.wp-block-ran-enhanced-cover`, `.ran-video-cover__media`, and an optional
 * `.ran-video-cover__toggle`. Video starts paused, and plays by itself only when
 * the visitor has not asked for reduced motion or paused it before. The button plays
 * it either way. The choice is kept in local storage, and open tabs follow it
 * through the `storage` event, except that play never starts video in another tab
 * where the visitor has asked for reduced motion. Turning on reduced motion pauses
 * video that is already playing, without saving that as the visitor's choice.
 */
(function () {
	const STORAGE_KEY = 'ranVideoCoverPaused';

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
			if (isPaused) {
				window.localStorage.setItem(STORAGE_KEY, 'true');
			} else {
				window.localStorage.removeItem(STORAGE_KEY);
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
		const button = root.querySelector('.ran-video-cover__toggle');

		if (!button) {
			return;
		}

		const label = button.querySelector('.ran-video-cover__toggle-label');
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
	 * Pause or play every block on the page.
	 *
	 * @param {boolean} isPaused Whether to pause.
	 * @param {boolean} persist  Whether to remember the choice for this site.
	 */
	function setSiteMotionState(isPaused, persist) {
		const banners = document.querySelectorAll(
			'.wp-block-ran-enhanced-cover'
		);

		if (persist) {
			setStoredPausePreference(isPaused);
		}

		for (let index = 0; index < banners.length; index++) {
			const root = banners[index];
			const video = root.querySelector('.ran-video-cover__media');

			if (!video || 'VIDEO' !== video.tagName) {
				continue;
			}

			if (isPaused) {
				pauseVideo(root, video, true);
			} else {
				playVideo(root, video);
			}
		}
	}

	/**
	 * Switch every block when the visitor uses one pause/play button.
	 *
	 * @param {MouseEvent} event Click event.
	 */
	function toggleBanner(event) {
		const button = event.currentTarget;
		const root = button.closest('.wp-block-ran-enhanced-cover');

		if (!root) {
			return;
		}

		setSiteMotionState(!root.classList.contains('is-paused'), true);
	}

	/**
	 * Set up one block once, even if the script runs again.
	 *
	 * @param {HTMLElement} root     Block wrapper.
	 * @param {boolean}     isPaused Whether the video should start paused.
	 */
	function initBanner(root, isPaused) {
		if (root.dataset.ranVideoCoverReady) {
			return;
		}

		root.dataset.ranVideoCoverReady = 'true';

		const video = root.querySelector('.ran-video-cover__media');

		if (!video || 'VIDEO' !== video.tagName) {
			return;
		}

		const button = root.querySelector('.ran-video-cover__toggle');

		if (isPaused) {
			pauseVideo(root, video, true);
		} else {
			playVideo(root, video);
		}

		if (button) {
			button.addEventListener('click', toggleBanner);
			button.hidden = false;
		}
	}

	/**
	 * Set up every block, then follow choices in other tabs and the motion setting.
	 */
	function init() {
		const mediaQuery =
			window.matchMedia &&
			window.matchMedia('(prefers-reduced-motion: reduce)');
		const prefersReducedMotion = !!(mediaQuery && mediaQuery.matches);
		const isPaused = prefersReducedMotion || getStoredPausePreference();
		const banners = document.querySelectorAll(
			'.wp-block-ran-enhanced-cover'
		);

		for (let index = 0; index < banners.length; index++) {
			initBanner(banners[index], isPaused);
		}

		window.addEventListener('storage', function (event) {
			if (STORAGE_KEY !== event.key) {
				return;
			}

			const isPausedElsewhere = getStoredPausePreference();

			if (!isPausedElsewhere && mediaQuery && mediaQuery.matches) {
				return;
			}

			setSiteMotionState(isPausedElsewhere, false);
		});

		if (mediaQuery) {
			mediaQuery.addEventListener('change', function (event) {
				if (event.matches) {
					setSiteMotionState(true, false);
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

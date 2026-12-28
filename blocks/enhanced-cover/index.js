/**
 * Editor script for the RAN Enhanced Cover block.
 *
 * Registers `ran/enhanced-cover` and owns its toolbar, settings, and preview.
 * Settings are saved as block attributes, and only the inner blocks as HTML.
 * `render.php` builds the public page, so changes to classes or CSS variables here
 * need the same change there and in `style.css`.
 */
import {
	BlockControls,
	ContrastChecker,
	InnerBlocks,
	InspectorControls,
	MediaUpload,
	MediaUploadCheck,
	MediaReplaceFlow,
	store as blockEditorStore,
	useBlockProps,
	useSettings,
	__experimentalBlockAlignmentMatrixControl as BlockAlignmentMatrixControl,
	__experimentalBlockFullHeightAligmentControl as BlockFullHeightAlignmentControl,
	__experimentalColorGradientSettingsDropdown as ColorGradientSettingsDropdown,
	__experimentalUnitControl as BlockEditorUnitControl,
} from '@wordpress/block-editor';
import { registerBlockType } from '@wordpress/blocks';
import {
	BaseControl,
	Button,
	Dropdown,
	FocalPointPicker,
	Notice,
	PanelBody,
	RangeControl,
	SelectControl,
	ToolbarButton,
	ToggleControl,
	__experimentalToolsPanelItem as ToolsPanelItem,
	__experimentalUnitControl as ComponentsUnitControl,
} from '@wordpress/components';
import {
	createElement as el,
	useEffect,
	useRef,
	useState,
} from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import { __ } from '@wordpress/i18n';

import './editor.css';
import './style.css';

/**
 * Block attributes, as declared in `block.json`.
 *
 * @typedef {Object<string, any>} BlockAttributes
 */

/**
 * One spacing preset available to this site.
 *
 * @typedef {{name: string, slug: string, size: string}} SpacingSize
 */

/**
 * One palette color available to this site.
 *
 * @typedef {{name: string, slug: string, color: string}} PaletteColor
 */

/**
 * One background video file.
 *
 * @typedef {{id: number, url: string}} VideoSource
 */

const ICON = el(
	'svg',
	{
		'aria-hidden': true,
		focusable: false,
		viewBox: '0 0 24 24',
		xmlns: 'http://www.w3.org/2000/svg',
	},
	el('path', {
		d: 'M3.8 4.5H20.2L22 6.3V17.7L20.2 19.5H3.8L2 17.7V6.3ZM8.5 8.1H11V15.9H8.5ZM13 8.1H15.5V15.9H13Z',
		fill: 'currentColor',
		fillRule: 'evenodd',
	})
);

const TEMPLATE = [
	[
		'core/heading',
		{
			level: 2,
			placeholder: __('Banner heading', 'ran-enhanced-cover'),
		},
	],
	[
		'core/paragraph',
		{
			placeholder: __('Optional hook text', 'ran-enhanced-cover'),
		},
	],
];

const CONTROL_POSITIONS = [
	'top left',
	'top center',
	'top right',
	'bottom left',
	'bottom center',
	'bottom right',
];

const UnitControl = BlockEditorUnitControl || ComponentsUnitControl;

const INSET_UNITS = [
	{ value: 'px', label: 'px', default: 16 },
	{ value: 'rem', label: 'rem', default: 1 },
	{ value: 'em', label: 'em', default: 1 },
	{ value: '%', label: '%', default: 5 },
	{ value: 'vw', label: 'vw', default: 5 },
	{ value: 'vh', label: 'vh', default: 5 },
];

const MIN_HEIGHT_UNITS = [
	{ value: 'px', label: 'px', default: 430 },
	{ value: '%', label: '%', default: 20 },
	{ value: 'em', label: 'em', default: 20 },
	{ value: 'rem', label: 'rem', default: 20 },
	{ value: 'vw', label: 'vw', default: 20 },
	{ value: 'vh', label: 'vh', default: 50 },
];

/**
 * Build the class name for a content position.
 *
 * @param {string} [contentPosition] Position such as `center left`.
 * @return {string} Position class name.
 */
function positionClass(contentPosition) {
	return (
		'is-position-' +
		String(contentPosition || 'center left').replace(/\s+/g, '-')
	);
}

/**
 * Get the CSS color for the wash over the media.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @return {string} CSS color.
 */
function overlayValue(attributes) {
	if (attributes.customOverlayColor) {
		return attributes.customOverlayColor;
	}

	if (attributes.overlayColor) {
		return 'var(--wp--preset--color--' + attributes.overlayColor + ')';
	}

	return '#121212';
}

/**
 * Get the CSS color behind the media.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @return {string} CSS color, or `transparent` when none is set.
 */
function backgroundValue(attributes) {
	if (attributes.customBackgroundColor) {
		return attributes.customBackgroundColor;
	}

	if (attributes.backgroundColor) {
		return (
			'var(--wp--preset--color--' +
			attributes.backgroundColor +
			', transparent)'
		);
	}

	return 'transparent';
}

/**
 * Fall back to the default corner when a saved button position is not allowed.
 *
 * @param {string} value Saved position.
 * @return {string} One of `CONTROL_POSITIONS`.
 */
function controlPosition(value) {
	return CONTROL_POSITIONS.includes(value) ? value : 'bottom right';
}

/**
 * Join the saved minimum height and unit, using 80vh when none is saved.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @return {string} CSS length such as `80vh`.
 */
function minHeightValue(attributes) {
	const value = Number.isFinite(Number(attributes.minHeight))
		? attributes.minHeight
		: 80;
	const unit = MIN_HEIGHT_UNITS.some(function (item) {
		return item.value === attributes.minHeightUnit;
	})
		? attributes.minHeightUnit
		: 'vh';

	return value + unit;
}

/**
 * Split a CSS length into its number and unit.
 *
 * @param {string} [value] CSS length.
 * @return {{value: number, unit: string}|null} Parts, or null when the length is not supported.
 */
function minHeightParts(value) {
	const match = String(value || '')
		.trim()
		.match(/^([-+]?(?:\d+|\d*\.\d+))(px|%|em|rem|vw|vh)$/);

	if (!match) {
		return null;
	}

	return { value: Number(match[1]), unit: match[2] };
}

/**
 * Check whether the block fills the screen height.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @return {boolean} Whether it is 100vh with no aspect ratio overriding it.
 */
function isFullHeight(attributes) {
	return (
		'100vh' === minHeightValue(attributes) &&
		!(
			attributes.style &&
			attributes.style.dimensions &&
			attributes.style.dimensions.aspectRatio
		)
	);
}

/**
 * Copy a block style without its aspect ratio, which would override a minimum height.
 *
 * @param {Object} [style] Block style attribute.
 * @return {Object|undefined} Style without an aspect ratio.
 */
function styleWithoutAspectRatio(style) {
	if (!style || !style.dimensions || !style.dimensions.aspectRatio) {
		return style;
	}

	const dimensions = { ...style.dimensions };
	delete dimensions.aspectRatio;

	return {
		...style,
		dimensions,
	};
}

/**
 * Read the preset slug from a saved spacing value.
 *
 * @param {string} [value] Preset token, CSS variable, or CSS length.
 * @return {string} Preset slug, or an empty string when the value is not a preset.
 */
function spacingPresetSlug(value) {
	const presetToken = String(value || '').match(
		/^var:preset\|spacing\|([a-z0-9-]+)$/
	);

	if (presetToken) {
		return presetToken[1];
	}

	const match = String(value || '').match(
		/^var\(--wp--preset--spacing--([a-z0-9-]+)\)$/
	);

	return match ? match[1] : '';
}

/**
 * Split a button inset into its number and unit, resolving a preset to its size.
 *
 * @param {string}        [value]        Preset token, CSS variable, or CSS length.
 * @param {SpacingSize[]} [spacingSizes] Spacing presets available to this site.
 * @return {{value: string, unit: string}} Parts, or `1rem` when the value is not supported.
 */
function insetParts(value, spacingSizes) {
	const preset = spacingPresetSlug(value);

	if (preset) {
		const matchingPreset = (
			Array.isArray(spacingSizes) ? spacingSizes : []
		).find(function (size) {
			return size && size.slug === preset && size.size;
		});

		if (matchingPreset) {
			return insetParts(matchingPreset.size);
		}
	}

	const match = String(value || '').match(
		/^([-+]?(?:\d+|\d*\.\d+))(px|rem|em|%|vw|vh)$/
	);

	if (match) {
		return { value: match[1], unit: match[2] };
	}

	if ('0' === String(value)) {
		return { value: '0', unit: 'rem' };
	}

	return { value: '1', unit: 'rem' };
}

/**
 * Get the CSS value for a button inset in the editor preview.
 *
 * @param {string}        [value]        Preset token, CSS variable, or CSS length.
 * @param {SpacingSize[]} [spacingSizes] Spacing presets available to this site.
 * @return {string} CSS length or preset variable.
 */
function insetValue(value, spacingSizes) {
	const preset = spacingPresetSlug(value);

	if (preset) {
		const hasPreset = (
			Array.isArray(spacingSizes) ? spacingSizes : []
		).some(function (size) {
			return size && size.slug === preset && size.size;
		});

		return hasPreset
			? 'var(--wp--preset--spacing--' + preset + ')'
			: '1rem';
	}

	const parts = insetParts(value);

	return parts.value + parts.unit;
}

/**
 * Get slider limits that suit a unit.
 *
 * @param {string} unit CSS unit.
 * @return {{max: number, step: number}} Slider limits.
 */
function insetRangeConfig(unit) {
	if ('rem' === unit || 'em' === unit) {
		return { max: 8, step: 0.1 };
	}

	if ('%' === unit || 'vw' === unit || 'vh' === unit) {
		return { max: 100, step: 1 };
	}

	return { max: 128, step: 1 };
}

/**
 * Control for one button inset: a spacing preset or a custom length.
 *
 * @param {Object}                          props               Component props.
 * @param {string}                          props.attribute     Name of the attribute to save.
 * @param {string}                          props.label         Visible label.
 * @param {function(BlockAttributes): void} props.setAttributes Saves changed attributes.
 * @param {SpacingSize[]}                   props.spacingSizes  Spacing presets available to this site.
 * @param {string}                          props.value         Saved inset.
 * @return {Element} Inset control.
 */
function InsetControl({
	attribute,
	label,
	setAttributes,
	spacingSizes,
	value,
}) {
	const requestedPreset = spacingPresetSlug(value);
	const preset = (Array.isArray(spacingSizes) ? spacingSizes : []).some(
		function (size) {
			return size && size.slug === requestedPreset && size.size;
		}
	)
		? requestedPreset
		: '';
	const parts = insetParts(value, spacingSizes);
	const rangeConfig = insetRangeConfig(parts.unit);
	const presetOptions = [
		{
			label: __('Custom numeric value', 'ran-enhanced-cover'),
			value: '',
		},
	].concat(
		(Array.isArray(spacingSizes) ? spacingSizes : [])
			.filter(function (size) {
				return size && size.slug && size.name;
			})
			.map(function (size) {
				return { label: size.name, value: size.slug };
			})
	);

	return el(
		'div',
		{ className: 'ran-enhanced-cover-inset-control' },
		el('p', { className: 'components-base-control__label' }, label),
		el(SelectControl, {
			label: __('Spacing preset', 'ran-enhanced-cover') + ': ' + label,
			value: preset,
			options: presetOptions,
			onChange(slug) {
				setAttributes({
					[attribute]: slug
						? 'var:preset|spacing|' + slug
						: parts.value + parts.unit,
				});
			},
		}),
		!preset &&
			el(
				'div',
				{ className: 'ran-enhanced-cover-inset-control__inputs' },
				el(UnitControl, {
					__next40pxDefaultSize: true,
					__unstableInputWidth: '88px',
					hideLabelFromVision: true,
					label,
					min: 0,
					units: INSET_UNITS,
					value: parts.value + parts.unit,
					onChange(nextValue) {
						setAttributes({
							[attribute]: nextValue || '',
						});
					},
				}),
				el(RangeControl, {
					__next40pxDefaultSize: true,
					hideLabelFromVision: true,
					label,
					max: rangeConfig.max,
					min: 0,
					step: rangeConfig.step,
					value: Number(parts.value),
					withInputField: false,
					onChange(nextValue) {
						setAttributes({
							[attribute]:
								nextValue === undefined
									? ''
									: nextValue + parts.unit,
						});
					},
				})
			)
	);
}

/**
 * Get the focal point, defaulting to the center.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @return {{x: number, y: number}} Focal point, from 0 to 1 on each axis.
 */
function focalPoint(attributes) {
	return attributes.focalPoint || { x: 0.5, y: 0.5 };
}

/**
 * Build the inline style that keeps the focal point in view.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @return {{objectPosition: string}} Inline style.
 */
function mediaPositionStyle(attributes) {
	const point = focalPoint(attributes);

	return {
		objectPosition: point.x * 100 + '% ' + point.y * 100 + '%',
	};
}

/**
 * Build the CSS variables for the editor preview.
 *
 * `render.php` sets the same variables for the public page, with stricter checks.
 *
 * @param {BlockAttributes} attributes     Block attributes.
 * @param {SpacingSize[]}   [spacingSizes] Spacing presets available to this site.
 * @return {Object<string, string|number|undefined>} Inline CSS variables.
 */
function wrapperStyle(attributes, spacingSizes) {
	const point = focalPoint(attributes);
	const blockInset = insetValue(
		attributes.pauseControlInsetBlock,
		spacingSizes
	);
	const inlineInset = insetValue(
		attributes.pauseControlInsetInline,
		spacingSizes
	);
	const togglePosition = controlPosition(attributes.pauseControlPosition);
	const hasAspectRatio = !!(
		attributes.style &&
		attributes.style.dimensions &&
		attributes.style.dimensions.aspectRatio
	);
	const style = {
		'--ran-enhanced-cover-min-height': hasAspectRatio
			? undefined
			: minHeightValue(attributes),
		'--ran-enhanced-cover-focal-x': point.x * 100 + '%',
		'--ran-enhanced-cover-focal-y': point.y * 100 + '%',
		'--ran-enhanced-cover-background': backgroundValue(attributes),
		'--ran-enhanced-cover-wash': overlayValue(attributes),
		'--ran-enhanced-cover-wash-opacity':
			(attributes.overlayOpacity || 0) / 100,
		'--ran-enhanced-cover-toggle-block-start': 'auto',
		'--ran-enhanced-cover-toggle-block-end': 'auto',
		'--ran-enhanced-cover-toggle-inline-start': 'auto',
		'--ran-enhanced-cover-toggle-inline-end': 'auto',
		'--ran-enhanced-cover-toggle-transform': 'none',
	};

	if (togglePosition.indexOf('top') !== -1) {
		style['--ran-enhanced-cover-toggle-block-start'] = blockInset;
	} else {
		style['--ran-enhanced-cover-toggle-block-end'] = blockInset;
	}

	if (togglePosition.indexOf('left') !== -1) {
		style['--ran-enhanced-cover-toggle-inline-start'] = inlineInset;
	} else if (togglePosition.indexOf('center') !== -1) {
		style['--ran-enhanced-cover-toggle-inline-start'] = '50%';
		style['--ran-enhanced-cover-toggle-transform'] = 'translateX(-50%)';
	} else {
		style['--ran-enhanced-cover-toggle-inline-end'] = inlineInset;
	}

	return style;
}

/**
 * Build the class names for the block wrapper.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @param {boolean}         hasToggle  Whether the block shows a pause/play button.
 * @return {string} Space-separated class names.
 */
function wrapperClassName(attributes, hasToggle) {
	return [
		'ran-enhanced-cover',
		'has-custom-content-position',
		positionClass(attributes.contentPosition),
		hasToggle &&
			'has-toggle-' +
				controlPosition(attributes.pauseControlPosition).replace(
					' ',
					'-'
				),
	]
		.filter(Boolean)
		.join(' ');
}

/**
 * Find the palette color that matches a CSS color.
 *
 * @param {PaletteColor[]} palette Colors available to this site.
 * @param {string}         [color] CSS color.
 * @return {PaletteColor|undefined} Matching color, if any.
 */
function matchingPaletteColor(palette, color) {
	return palette.find(function (paletteColor) {
		return paletteColor.color === color;
	});
}

/**
 * Get the CSS color to show as selected in a color control.
 *
 * @param {PaletteColor[]} palette       Colors available to this site.
 * @param {string}         [colorSlug]   Saved palette color slug.
 * @param {string}         [customColor] Saved custom color, which takes priority.
 * @return {string} CSS color, or an empty string when none is selected.
 */
function selectedColor(palette, colorSlug, customColor) {
	if (customColor) {
		return customColor;
	}

	const match = palette.find(function (paletteColor) {
		return paletteColor.slug === colorSlug;
	});

	return match ? match.color : '';
}

/**
 * Get the text and heading colors to compare with the wash.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @param {PaletteColor[]}  palette    Colors available to this site.
 * @return {string[]} CSS colors, without repeats.
 */
function textColorsOnWash(attributes, palette) {
	const style = attributes.style || {};
	const text =
		selectedColor(
			palette,
			attributes.textColor,
			style.color && style.color.text
		) || '#ffffff';
	const headings = ['heading', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map(
		function (name) {
			const color = String(style.elements?.[name]?.color?.text || '');
			const preset = color.match(/^var:preset\|color\|(.+)$/);

			return preset ? selectedColor(palette, preset[1]) : color;
		}
	);

	return [...new Set([text, ...headings.filter(Boolean)])];
}

/**
 * Get a readable file name from a media URL.
 *
 * @param {string} [url] Media URL.
 * @return {string} File name, or an empty string when the URL has none.
 */
function fileNameFromUrl(url) {
	if (!url) {
		return '';
	}

	const path = String(url).split('?')[0].split('#')[0];
	const fileName = path.split('/').filter(Boolean).pop();

	if (!fileName) {
		return '';
	}

	try {
		return decodeURIComponent(fileName);
	} catch {
		return fileName;
	}
}

/**
 * Keep only the ID and URL of a media library item.
 *
 * @param {Object|null} media Media library item.
 * @return {VideoSource} Video source to save.
 */
function sourceFromMedia(media) {
	return {
		id: media && media.id ? media.id : 0,
		url: media && media.url ? media.url : '',
	};
}

/**
 * Clean up a saved video source.
 *
 * @param {Object} [source] Saved source.
 * @return {VideoSource|null} Video source, or null when its URL is empty or isn't text.
 */
function normaliseVideoSource(source) {
	if (!source?.url || typeof source.url !== 'string') {
		return null;
	}

	return {
		id: source.id || 0,
		url: source.url,
	};
}

/**
 * Get the ordered video sources, including the single video saved by older blocks.
 *
 * @param {BlockAttributes} attributes Block attributes.
 * @return {VideoSource[]} Video sources, in the order browsers try them.
 */
function videoSources(attributes) {
	const sources = Array.isArray(attributes.videoSources)
		? attributes.videoSources.map(normaliseVideoSource).filter(Boolean)
		: [];

	if (sources.length) {
		return sources;
	}

	return attributes.videoUrl
		? [
				{
					id: attributes.videoId || 0,
					url: attributes.videoUrl,
				},
			]
		: [];
}

/**
 * Popover for adding, replacing, reordering, and removing video sources.
 *
 * @param {Object}                         props           Component props.
 * @param {function(Object): void}         props.onAdd     Adds a media library item.
 * @param {function(): void}               props.onClose   Closes the popover.
 * @param {function(number, number): void} props.onMove    Moves the source at an index up (-1) or down (1).
 * @param {function(number): void}         props.onRemove  Removes the source at an index.
 * @param {function(number, Object): void} props.onReplace Replaces the source at an index with a media library item.
 * @param {VideoSource[]}                  props.sources   Video sources, in order.
 * @return {Element} Popover content.
 */
function VideoSourcesPanel({
	onAdd,
	onClose,
	onMove,
	onRemove,
	onReplace,
	sources,
}) {
	const panelRef = useRef();
	const nextFocus = useRef(null);

	// Moving or removing a source redraws its buttons, which would lose keyboard focus.
	useEffect(
		function () {
			const selectors = nextFocus.current;

			nextFocus.current = null;

			(selectors || []).some(function (selector) {
				const button = panelRef.current.querySelector(selector);

				if (button) {
					button.focus();
				}

				return !!button;
			});
		},
		[sources]
	);

	/**
	 * Close the popover before opening the media library, so the two do not overlap.
	 *
	 * @param {{open: function(): void}} mediaUpload Media library opener.
	 */
	function openMediaLibrary(mediaUpload) {
		onClose();

		window.requestAnimationFrame(function () {
			mediaUpload.open();
		});
	}

	return el(
		'div',
		{
			className: 'ran-enhanced-cover-video-sources-popover',
			ref: panelRef,
		},
		el('h2', null, __('Video sources', 'ran-enhanced-cover')),
		el(
			'p',
			null,
			__(
				'Browsers try these files from top to bottom.',
				'ran-enhanced-cover'
			)
		),
		sources.map(function (source, index) {
			return el(
				'div',
				{
					className: 'ran-enhanced-cover-video-source',
					'data-source': index,
					key: source.url + index,
				},
				el(
					'p',
					{ className: 'ran-enhanced-cover-video-source__name' },
					fileNameFromUrl(source.url)
				),
				el(
					'div',
					{ className: 'ran-enhanced-cover-video-source__actions' },
					el(
						'div',
						{
							className:
								'ran-enhanced-cover-video-source__order-actions',
						},
						el(Button, {
							className: 'is-move-up',
							disabled: 0 === index,
							icon: 'arrow-up-alt2',
							label: __('Move up', 'ran-enhanced-cover'),
							onClick() {
								nextFocus.current = [
									`[data-source="${index - 1}"] .is-move-up:not(:disabled)`,
									`[data-source="${index - 1}"] .is-move-down`,
								];
								onMove(index, -1);
							},
							showTooltip: true,
							size: 'compact',
							variant: 'tertiary',
						}),
						el(Button, {
							className: 'is-move-down',
							disabled: index === sources.length - 1,
							icon: 'arrow-down-alt2',
							label: __('Move down', 'ran-enhanced-cover'),
							onClick() {
								nextFocus.current = [
									`[data-source="${index + 1}"] .is-move-down:not(:disabled)`,
									`[data-source="${index + 1}"] .is-move-up`,
								];
								onMove(index, 1);
							},
							showTooltip: true,
							size: 'compact',
							variant: 'tertiary',
						})
					),
					el(
						'div',
						{
							className:
								'ran-enhanced-cover-video-source__file-actions',
						},
						el(
							MediaUploadCheck,
							null,
							el(MediaUpload, {
								allowedTypes: ['video'],
								onSelect(media) {
									onReplace(index, media);
									onClose();
								},
								value: source.id,
								render(mediaUpload) {
									return el(Button, {
										icon: 'update',
										label: __(
											'Replace video',
											'ran-enhanced-cover'
										),
										onClick() {
											openMediaLibrary(mediaUpload);
										},
										showTooltip: true,
										size: 'compact',
										variant: 'secondary',
									});
								},
							})
						),
						el(Button, {
							className: 'is-remove',
							icon: 'trash',
							isDestructive: true,
							label: __('Remove video', 'ran-enhanced-cover'),
							onClick() {
								nextFocus.current = [
									`[data-source="${index}"] .is-remove`,
									`[data-source="${index - 1}"] .is-remove`,
									'.ran-enhanced-cover-video-sources-popover__add',
								];
								onRemove(index);
							},
							showTooltip: true,
							size: 'compact',
							variant: 'tertiary',
						})
					)
				)
			);
		}),
		el(
			MediaUploadCheck,
			null,
			el(MediaUpload, {
				allowedTypes: ['video'],
				onSelect(media) {
					onAdd(media);
					onClose();
				},
				render(mediaUpload) {
					return el(
						Button,
						{
							className:
								'ran-enhanced-cover-video-sources-popover__add',
							icon: 'plus-alt2',
							onClick() {
								openMediaLibrary(mediaUpload);
							},
							variant: 'primary',
						},
						__('Add sources', 'ran-enhanced-cover')
					);
				},
			})
		)
	);
}

/**
 * Control for choosing or clearing one media file.
 *
 * @param {Object}                 props              Component props.
 * @param {string[]}               props.allowedTypes Media types to offer.
 * @param {string}                 props.buttonLabel  Label for the select button.
 * @param {string}                 props.clearLabel   Label for the clear button.
 * @param {string}                 props.label        Visible label.
 * @param {function(): void}       props.onClear      Clears the file.
 * @param {function(Object): void} props.onSelect     Saves a media library item.
 * @param {string}                 [props.url]        Current file URL.
 * @param {number}                 [props.value]      Current media ID.
 * @return {Element} Media control.
 */
function MediaSelector({
	allowedTypes,
	buttonLabel,
	clearLabel,
	label,
	onClear,
	onSelect,
	url,
	value,
}) {
	return el(
		BaseControl,
		{ className: 'ran-enhanced-cover-media-control', label },
		el(
			'div',
			{ className: 'ran-enhanced-cover-media-control__body' },
			el(
				'div',
				{ className: 'ran-enhanced-cover-media-control__filename' },
				url
					? fileNameFromUrl(url)
					: __('No file selected', 'ran-enhanced-cover')
			),
			el(
				'div',
				{ className: 'ran-enhanced-cover-media-control__actions' },
				el(
					MediaUploadCheck,
					null,
					el(MediaUpload, {
						allowedTypes,
						onSelect,
						value,
						render(mediaUpload) {
							return el(
								Button,
								{
									variant: 'secondary',
									onClick: mediaUpload.open,
								},
								buttonLabel
							);
						},
					})
				),
				url &&
					el(
						Button,
						{
							isDestructive: true,
							onClick: onClear,
							variant: 'tertiary',
						},
						clearLabel
					)
			)
		)
	);
}

/**
 * Warning beside a setting that can make the block harder to use.
 *
 * @param {Object} props          Component props.
 * @param {string} props.children Warning text.
 * @return {Element} Warning, which screen readers also announce.
 */
function EditorWarning({ children }) {
	return el(
		Notice,
		{
			className: 'ran-enhanced-cover-notice',
			isDismissible: false,
			status: 'warning',
		},
		children
	);
}

/**
 * Editor view of the block: its toolbar, settings, and preview.
 *
 * @param {Object}                          props               Block edit props from WordPress.
 * @param {BlockAttributes}                 props.attributes    Block attributes.
 * @param {string}                          props.clientId      Editor ID of this block.
 * @param {boolean}                         props.isSelected    Whether this block is selected.
 * @param {function(BlockAttributes): void} props.setAttributes Saves changed attributes.
 * @return {Element} Editor view.
 */
function EnhancedCoverEdit(props) {
	const attributes = props.attributes;
	const setAttributes = props.setAttributes;
	const videoRef = useRef();
	const editorPausedState = useState(true);
	const isEditorPaused = editorPausedState[0];
	const setIsEditorPaused = editorPausedState[1];
	const settings = useSettings('color.palette');
	const colors = settings[0] || [];
	const spacingSettings = useSettings('spacing.spacingSizes');
	const spacingSizes = spacingSettings[0] || [];
	const previousHeightState = useState(minHeightValue(attributes));
	const previousHeight = previousHeightState[0];
	const setPreviousHeight = previousHeightState[1];
	const hasInnerBlocks = useSelect(
		function (select) {
			const block = select(blockEditorStore).getBlock(props.clientId);

			return !!(block && block.innerBlocks.length);
		},
		[props.clientId]
	);
	const sources = videoSources(attributes);
	const primaryVideo = sources[0] || null;
	const hasVideo = !!primaryVideo;
	const hasMedia = !!(hasVideo || attributes.posterUrl);
	const showGenericPreview = !hasMedia && !props.isSelected;
	const hasToggle = !!(hasVideo && attributes.pauseControl);
	const blockProps = useBlockProps({
		className: wrapperClassName(attributes, hasToggle),
		style: wrapperStyle(attributes, spacingSizes),
	});
	const allColors = useSettings(
		'color.palette.custom',
		'color.palette.theme',
		'color.palette.default'
	)
		.filter(Boolean)
		.flat();
	const washColor = selectedColor(
		allColors,
		attributes.overlayColor,
		attributes.customOverlayColor
	);
	const textColors = textColorsOnWash(attributes, allColors);

	/**
	 * Save the video sources, and copy the first to the older single-video attributes.
	 *
	 * @param {VideoSource[]} nextSources Video sources, in order.
	 */
	function setVideoSources(nextSources) {
		const firstSource = nextSources[0] || null;

		setAttributes({
			videoId: firstSource ? firstSource.id : 0,
			videoSources: nextSources,
			videoUrl: firstSource ? firstSource.url : '',
		});
	}

	/**
	 * Replace every video source with one file, or remove them all.
	 *
	 * @param {Object|null} media Media library item.
	 */
	function setVideo(media) {
		setVideoSources(media ? [sourceFromMedia(media)] : []);
	}

	/**
	 * Add a video source to the end of the list.
	 *
	 * @param {Object} [media] Media library item.
	 */
	function addVideoSource(media) {
		if (media) {
			setVideoSources(sources.concat(sourceFromMedia(media)));
		}
	}

	/**
	 * Replace one video source.
	 *
	 * @param {number} index   Position in the list.
	 * @param {Object} [media] Media library item.
	 */
	function replaceVideoSource(index, media) {
		if (!media) {
			return;
		}

		const nextSources = sources.slice();
		nextSources[index] = sourceFromMedia(media);
		setVideoSources(nextSources);
	}

	/**
	 * Remove one video source.
	 *
	 * @param {number} index Position in the list.
	 */
	function removeVideoSource(index) {
		setVideoSources(
			sources.filter(function (source, sourceIndex) {
				return sourceIndex !== index;
			})
		);
	}

	/**
	 * Swap a video source with its neighbor.
	 *
	 * @param {number} index     Position in the list.
	 * @param {number} direction -1 to move up, or 1 to move down.
	 */
	function moveVideoSource(index, direction) {
		const nextIndex = index + direction;

		if (nextIndex < 0 || nextIndex >= sources.length) {
			return;
		}

		const nextSources = sources.slice();
		const current = nextSources[index];
		nextSources[index] = nextSources[nextIndex];
		nextSources[nextIndex] = current;
		setVideoSources(nextSources);
	}

	/**
	 * Save or clear the poster image.
	 *
	 * @param {Object|null} media Media library item.
	 */
	function setPoster(media) {
		setAttributes({
			posterId: media && media.id ? media.id : 0,
			posterUrl: media && media.url ? media.url : '',
		});
	}

	/**
	 * Save the minimum height, ignoring unsupported lengths.
	 *
	 * @param {string} [value] CSS length.
	 */
	function setMinimumHeight(value) {
		const parts = minHeightParts(value);

		if (!parts) {
			return;
		}

		setAttributes({
			minHeight: parts.value,
			minHeightUnit: parts.unit,
			style: styleWithoutAspectRatio(attributes.style),
		});
	}

	/**
	 * Switch between full height and the previous minimum height.
	 *
	 * A block saved at full height has no other height to return to, so it gets 80vh.
	 */
	function toggleFullHeight() {
		if (isFullHeight(attributes)) {
			setMinimumHeight(
				'100vh' === previousHeight ? '80vh' : previousHeight
			);
			return;
		}

		setPreviousHeight(minHeightValue(attributes));
		setAttributes({
			minHeight: 100,
			minHeightUnit: 'vh',
			style: styleWithoutAspectRatio(attributes.style),
		});
	}

	/**
	 * Save the wash as a palette color when it matches one, or as a custom color.
	 *
	 * @param {string} [color] CSS color.
	 */
	function setOverlayColor(color) {
		const match = matchingPaletteColor(colors, color);

		if (match) {
			setAttributes({
				overlayColor: match.slug,
				customOverlayColor: '',
			});
			return;
		}

		setAttributes({
			overlayColor: '',
			customOverlayColor: color || '',
		});
	}

	/**
	 * Save the background as a palette color when it matches one, or as a custom color.
	 *
	 * @param {string} [color] CSS color.
	 */
	function setBackgroundColor(color) {
		const match = matchingPaletteColor(colors, color);

		if (match) {
			setAttributes({
				backgroundColor: match.slug,
				customBackgroundColor: '',
			});
			return;
		}

		setAttributes({
			backgroundColor: '',
			customBackgroundColor: color || '',
		});
	}

	/**
	 * Play or pause the preview without changing the saved block.
	 *
	 * @param {Event} event Click event.
	 */
	function toggleEditorVideo(event) {
		event.preventDefault();
		event.stopPropagation();

		const video = videoRef.current;

		if (!video) {
			return;
		}

		if (isEditorPaused) {
			const playAttempt = video.play();

			setIsEditorPaused(false);

			if (playAttempt && playAttempt.catch) {
				playAttempt.catch(function () {
					setIsEditorPaused(true);
				});
			}
		} else {
			video.pause();
			setIsEditorPaused(true);
		}
	}

	return el(
		'section',
		blockProps,
		el(
			BlockControls,
			{ group: 'block' },
			el(BlockAlignmentMatrixControl, {
				label: __('Change content position', 'ran-enhanced-cover'),
				value: attributes.contentPosition,
				onChange(value) {
					setAttributes({ contentPosition: value });
				},
				isDisabled: !hasInnerBlocks,
			}),
			el(BlockFullHeightAlignmentControl, {
				isActive: isFullHeight(attributes),
				onToggle: toggleFullHeight,
				isDisabled: !hasInnerBlocks,
			})
		),
		el(
			BlockControls,
			{ group: 'other' },
			el(MediaReplaceFlow, {
				allowedTypes: ['video'],
				mediaId: primaryVideo ? primaryVideo.id : 0,
				mediaURL: primaryVideo ? primaryVideo.url : '',
				name: hasVideo
					? __('Replace video', 'ran-enhanced-cover')
					: __('Add video', 'ran-enhanced-cover'),
				onReset() {
					setVideo(null);
				},
				onSelect: setVideo,
				variant: 'toolbar',
			}),
			// Shown without a video too, so removing the last one keeps keyboard focus here.
			el(Dropdown, {
				renderToggle({ isOpen, onToggle }) {
					return el(ToolbarButton, {
						'aria-expanded': isOpen,
						icon: 'format-video',
						label: __('Video sources', 'ran-enhanced-cover'),
						onClick: onToggle,
					});
				},
				renderContent({ onClose }) {
					return el(VideoSourcesPanel, {
						onAdd: addVideoSource,
						onClose,
						onMove: moveVideoSource,
						onRemove: removeVideoSource,
						onReplace: replaceVideoSource,
						sources,
					});
				},
			})
		),
		el(
			InspectorControls,
			{ group: 'settings' },
			el(
				PanelBody,
				{
					title: __('Media', 'ran-enhanced-cover'),
					initialOpen: true,
				},
				el(MediaSelector, {
					allowedTypes: ['image'],
					buttonLabel: attributes.posterUrl
						? __('Replace', 'ran-enhanced-cover')
						: __('Select', 'ran-enhanced-cover'),
					clearLabel: __('Clear', 'ran-enhanced-cover'),
					label: __('Poster image', 'ran-enhanced-cover'),
					onClear() {
						setPoster(null);
					},
					onSelect: setPoster,
					url: attributes.posterUrl,
					value: attributes.posterId,
				}),
				/\.gif$/i.test(fileNameFromUrl(attributes.posterUrl)) &&
					el(
						EditorWarning,
						null,
						__(
							'If this GIF is animated, visitors have no way to pause it. Use a still image instead.',
							'ran-enhanced-cover'
						)
					),
				hasMedia &&
					el(FocalPointPicker, {
						autoPlay: false,
						label: __('Focal point', 'ran-enhanced-cover'),
						url:
							attributes.posterUrl ||
							(primaryVideo && primaryVideo.url),
						value: focalPoint(attributes),
						onChange(value) {
							setAttributes({ focalPoint: value });
						},
					})
			),
			el(
				PanelBody,
				{
					title: __('Pause/play control', 'ran-enhanced-cover'),
					initialOpen: false,
				},
				el(ToggleControl, {
					label: __('Show pause/play control', 'ran-enhanced-cover'),
					checked: attributes.pauseControl,
					onChange(value) {
						setAttributes({ pauseControl: value });
					},
				}),
				hasVideo &&
					!attributes.pauseControl &&
					el(
						EditorWarning,
						null,
						__(
							'Visitors will have no way to stop this video.',
							'ran-enhanced-cover'
						)
					),
				attributes.pauseControl &&
					el(SelectControl, {
						label: __('Control position', 'ran-enhanced-cover'),
						value: attributes.pauseControlPosition,
						options: [
							{
								label: __('Bottom right', 'ran-enhanced-cover'),
								value: 'bottom right',
							},
							{
								label: __('Bottom left', 'ran-enhanced-cover'),
								value: 'bottom left',
							},
							{
								label: __('Top right', 'ran-enhanced-cover'),
								value: 'top right',
							},
							{
								label: __('Top left', 'ran-enhanced-cover'),
								value: 'top left',
							},
							{
								label: __(
									'Bottom center',
									'ran-enhanced-cover'
								),
								value: 'bottom center',
							},
							{
								label: __('Top center', 'ran-enhanced-cover'),
								value: 'top center',
							},
						],
						onChange(value) {
							setAttributes({ pauseControlPosition: value });
						},
					}),
				attributes.pauseControl &&
					el(InsetControl, {
						attribute: 'pauseControlInsetBlock',
						label: __('Block-axis inset', 'ran-enhanced-cover'),
						setAttributes,
						spacingSizes,
						value: attributes.pauseControlInsetBlock,
					}),
				attributes.pauseControl &&
					el(InsetControl, {
						attribute: 'pauseControlInsetInline',
						label: __('Inline-axis inset', 'ran-enhanced-cover'),
						setAttributes,
						spacingSizes,
						value: attributes.pauseControlInsetInline,
					})
			)
		),
		el(
			InspectorControls,
			{ group: 'dimensions' },
			el(
				ToolsPanelItem,
				{
					className: 'single-column',
					hasValue() {
						return (
							80 !== attributes.minHeight ||
							'vh' !== attributes.minHeightUnit
						);
					},
					label: __('Minimum height', 'ran-enhanced-cover'),
					onDeselect() {
						setAttributes({
							minHeight: undefined,
							minHeightUnit: undefined,
						});
					},
					resetAllFilter() {
						return {
							minHeight: undefined,
							minHeightUnit: undefined,
						};
					},
					isShownByDefault: true,
					panelId: props.clientId,
				},
				el(UnitControl, {
					__next40pxDefaultSize: true,
					label: __('Minimum height', 'ran-enhanced-cover'),
					min: 0,
					units: MIN_HEIGHT_UNITS,
					value: minHeightValue(attributes),
					onChange: setMinimumHeight,
				})
			)
		),
		el(
			InspectorControls,
			{ group: 'color' },
			el(ColorGradientSettingsDropdown, {
				__experimentalIsRenderedInSidebar: true,
				colors,
				gradients: [],
				disableCustomGradients: true,
				panelId: props.clientId,
				settings: [
					{
						colorValue: selectedColor(
							colors,
							attributes.backgroundColor,
							attributes.customBackgroundColor
						),
						onColorChange: setBackgroundColor,
						label: __('Background color', 'ran-enhanced-cover'),
						isShownByDefault: true,
						resetAllFilter() {
							return {
								backgroundColor: undefined,
								customBackgroundColor: undefined,
							};
						},
						clearable: true,
					},
					{
						colorValue: selectedColor(
							colors,
							attributes.overlayColor,
							attributes.customOverlayColor
						),
						onColorChange: setOverlayColor,
						label: __('Color wash', 'ran-enhanced-cover'),
						isShownByDefault: true,
						resetAllFilter() {
							return {
								overlayColor: undefined,
								customOverlayColor: undefined,
							};
						},
						clearable: true,
					},
				],
			}),
			el(
				ToolsPanelItem,
				{
					className: 'single-column',
					hasValue() {
						return 70 !== attributes.overlayOpacity;
					},
					label: __('Wash opacity', 'ran-enhanced-cover'),
					onDeselect() {
						setAttributes({ overlayOpacity: 70 });
					},
					resetAllFilter() {
						return { overlayOpacity: 70 };
					},
					isShownByDefault: true,
					panelId: props.clientId,
				},
				el(RangeControl, {
					label: __('Wash opacity', 'ran-enhanced-cover'),
					value: attributes.overlayOpacity,
					onChange(value) {
						setAttributes({ overlayOpacity: value || 0 });
					},
					min: 0,
					max: 100,
				})
			),
			// The default colors stay readable over any media from 60%.
			hasMedia &&
				attributes.overlayOpacity < 60 &&
				el(
					EditorWarning,
					null,
					__(
						'With a thin wash, the words may be hard to read over parts of the video or image.',
						'ran-enhanced-cover'
					)
				),
			attributes.overlayOpacity >= 60 &&
				textColors.map(function (textColor) {
					return el(ContrastChecker, {
						backgroundColor: washColor || '#121212',
						key: textColor,
						textColor,
					});
				})
		),
		hasVideo &&
			el(
				'video',
				{
					className: 'ran-enhanced-cover__media',
					autoPlay: false,
					muted: true,
					loop: true,
					playsInline: true,
					ref: videoRef,
					poster: attributes.posterUrl,
					style: mediaPositionStyle(attributes),
				},
				sources.map(function (source, index) {
					return el('source', {
						key: source.url + index,
						src: source.url,
					});
				})
			),
		!hasVideo &&
			attributes.posterUrl &&
			el('img', {
				className: 'ran-enhanced-cover__media',
				src: attributes.posterUrl,
				alt: '',
				style: mediaPositionStyle(attributes),
			}),
		!hasMedia &&
			el(
				'div',
				{
					className: showGenericPreview
						? 'ran-enhanced-cover__placeholder is-preview'
						: 'ran-enhanced-cover__placeholder',
				},
				showGenericPreview
					? el('span', { 'aria-hidden': true })
					: __(
							'Select a video and poster image.',
							'ran-enhanced-cover'
						)
			),
		el('span', {
			className: 'ran-enhanced-cover__wash',
			'aria-hidden': true,
		}),
		el(
			'div',
			{ className: 'ran-enhanced-cover__content' },
			el(InnerBlocks, { template: TEMPLATE })
		),
		hasToggle &&
			el(
				'button',
				{
					className: 'ran-enhanced-cover__toggle',
					type: 'button',
					onClick: toggleEditorVideo,
				},
				isEditorPaused
					? __('Play', 'ran-enhanced-cover')
					: __('Pause', 'ran-enhanced-cover')
			)
	);
}

registerBlockType('ran/enhanced-cover', {
	edit: EnhancedCoverEdit,
	icon: ICON,

	save() {
		return el(InnerBlocks.Content);
	},
});

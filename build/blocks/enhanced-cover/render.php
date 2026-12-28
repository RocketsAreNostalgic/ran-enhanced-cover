<?php
/**
 * Render the public markup for the ran/enhanced-cover block.
 *
 * `view.js` finds the block by the class names used here, and `style.css` reads the
 * CSS variables. The editor preview in `index.js` sets the same variables, so keep
 * them in step. Saved values are validated or sanitized before they reach the
 * page, because the block markup can be edited by hand.
 *
 * @package RAN_Enhanced_Cover
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Values that WordPress supplies to this file.
 *
 * @var array<string, mixed> $attributes Block attributes.
 * @var string               $content    Rendered inner blocks.
 */

$defaults   = array(
	'videoUrl'                => '',
	'videoSources'            => array(),
	'posterUrl'               => '',
	'focalPoint'              => array(
		'x' => 0.5,
		'y' => 0.5,
	),
	'minHeight'               => 80,
	'minHeightUnit'           => 'vh',
	'contentPosition'         => 'center left',
	'backgroundColor'         => '',
	'customBackgroundColor'   => '',
	'overlayColor'            => '',
	'customOverlayColor'      => '',
	'overlayOpacity'          => 70,
	'pauseControl'            => true,
	'pauseControlPosition'    => 'bottom right',
	'pauseControlInsetBlock'  => '1rem',
	'pauseControlInsetInline' => '1rem',
);
$attributes = wp_parse_args( $attributes, $defaults );

$spacing_size_groups = wp_get_global_settings( array( 'spacing', 'spacingSizes' ) );
$spacing_size_slugs  = array();

if ( is_array( $spacing_size_groups ) ) {
	foreach ( $spacing_size_groups as $spacing_sizes ) {
		if ( ! is_array( $spacing_sizes ) ) {
			continue;
		}

		foreach ( $spacing_sizes as $spacing_size ) {
			if ( is_array( $spacing_size ) && ! empty( $spacing_size['slug'] ) && ! empty( $spacing_size['size'] ) ) {
				$spacing_size_slugs[ $spacing_size['slug'] ] = true;
			}
		}
	}
}

/**
 * Keep generated CSS custom-property values to a small, intentional grammar.
 *
 * This accepts persisted block values from the unit-aware editor controls plus
 * WordPress spacing-preset variables. All other values use the safe default.
 *
 * @param mixed $value Candidate inset value.
 * @return string
 */
$sanitize_inset = static function ( mixed $value ) use ( $spacing_size_slugs ): string {
	if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
		return '1rem';
	}

	$value = strtolower( trim( (string) $value ) );

	// Keep a unit, because `style.css` adds to this value with calc().
	if ( '0' === $value ) {
		return '0px';
	}

	if ( preg_match( '/^var:preset\|spacing\|([a-z0-9-]+)$/', $value, $matches ) ) {
		return isset( $spacing_size_slugs[ $matches[1] ] )
			? 'var(--wp--preset--spacing--' . $matches[1] . ')'
			: '1rem';
	}

	if ( preg_match( '/^var\(--wp--preset--spacing--([a-z0-9-]+)\)$/', $value, $matches ) ) {
		return isset( $spacing_size_slugs[ $matches[1] ] )
			? 'var(--wp--preset--spacing--' . $matches[1] . ')'
			: '1rem';
	}

	if ( preg_match( '/^[-+]?(?:\d+|\d*\.\d+)(?:px|rem|em|%|vw|vh)$/', $value ) ) {
		return $value;
	}

	return '1rem';
};

$allowed_content_positions = array(
	'top left',
	'top center',
	'top right',
	'center left',
	'center center',
	'center right',
	'bottom left',
	'bottom center',
	'bottom right',
);
$content_position          = in_array( $attributes['contentPosition'], $allowed_content_positions, true ) ? $attributes['contentPosition'] : 'center left';
$position_class            = 'is-position-' . preg_replace( '/\s+/', '-', $content_position );

$focal_point = is_array( $attributes['focalPoint'] ) ? $attributes['focalPoint'] : $defaults['focalPoint'];
$focal_x     = isset( $focal_point['x'] ) ? (float) $focal_point['x'] : 0.5;
$focal_y     = isset( $focal_point['y'] ) ? (float) $focal_point['y'] : 0.5;
$focal_x     = min( 1, max( 0, $focal_x ) );
$focal_y     = min( 1, max( 0, $focal_y ) );

$min_height       = isset( $attributes['minHeight'] ) ? (float) $attributes['minHeight'] : 80;
$min_height_units = array( 'px', '%', 'em', 'rem', 'vw', 'vh' );
$min_height_unit  = in_array( $attributes['minHeightUnit'], $min_height_units, true ) ? $attributes['minHeightUnit'] : 'vh';
$has_aspect_ratio = ! empty( $attributes['style']['dimensions']['aspectRatio'] );

$overlay_opacity = isset( $attributes['overlayOpacity'] ) ? (int) $attributes['overlayOpacity'] : 70;
$overlay_opacity = min( 100, max( 0, $overlay_opacity ) );

$background_value = ! empty( $attributes['customBackgroundColor'] ) ? sanitize_hex_color( $attributes['customBackgroundColor'] ) : '';

if ( ! $background_value && ! empty( $attributes['backgroundColor'] ) ) {
	$background_slug  = sanitize_title( $attributes['backgroundColor'] );
	$background_value = $background_slug ? 'var(--wp--preset--color--' . $background_slug . ', transparent)' : '';
}

if ( ! $background_value ) {
	$background_value = 'transparent';
}

if ( ! empty( $attributes['customOverlayColor'] ) ) {
	$overlay_value = sanitize_hex_color( $attributes['customOverlayColor'] );
} elseif ( ! empty( $attributes['overlayColor'] ) ) {
	$overlay_slug  = sanitize_title( $attributes['overlayColor'] );
	$overlay_value = 'var(--wp--preset--color--' . $overlay_slug . ', #121212)';
} else {
	$overlay_value = '#121212';
}

if ( empty( $overlay_value ) ) {
	$overlay_value = '#121212';
}

$block_inset       = $sanitize_inset( $attributes['pauseControlInsetBlock'] ?? '1rem' );
$inline_inset      = $sanitize_inset( $attributes['pauseControlInsetInline'] ?? '1rem' );
$control_positions = array(
	'top left',
	'top center',
	'top right',
	'bottom left',
	'bottom center',
	'bottom right',
);
$control_position  = in_array( $attributes['pauseControlPosition'], $control_positions, true ) ? $attributes['pauseControlPosition'] : 'bottom right';

$toggle_block_start  = 'auto';
$toggle_block_end    = 'auto';
$toggle_inline_start = 'auto';
$toggle_inline_end   = 'auto';
$toggle_transform    = 'none';

if ( str_contains( $control_position, 'top' ) ) {
	$toggle_block_start = $block_inset;
} else {
	$toggle_block_end = $block_inset;
}

if ( str_contains( $control_position, 'left' ) ) {
	$toggle_inline_start = $inline_inset;
} elseif ( str_contains( $control_position, 'center' ) ) {
	$toggle_inline_start = '50%';
	$toggle_transform    = 'translateX(-50%)';
} else {
	$toggle_inline_end = $inline_inset;
}

$style_parts = array(
	'--ran-enhanced-cover-focal-x:' . esc_attr( (string) ( $focal_x * 100 ) ) . '%;',
	'--ran-enhanced-cover-focal-y:' . esc_attr( (string) ( $focal_y * 100 ) ) . '%;',
	'--ran-enhanced-cover-wash:' . esc_attr( $overlay_value ) . ';',
	'--ran-enhanced-cover-wash-opacity:' . esc_attr( (string) ( $overlay_opacity / 100 ) ) . ';',
	'--ran-enhanced-cover-toggle-block-start:' . esc_attr( $toggle_block_start ) . ';',
	'--ran-enhanced-cover-toggle-block-end:' . esc_attr( $toggle_block_end ) . ';',
	'--ran-enhanced-cover-toggle-inline-start:' . esc_attr( $toggle_inline_start ) . ';',
	'--ran-enhanced-cover-toggle-inline-end:' . esc_attr( $toggle_inline_end ) . ';',
	'--ran-enhanced-cover-toggle-transform:' . esc_attr( $toggle_transform ) . ';',
	'--ran-enhanced-cover-background:' . esc_attr( $background_value ) . ';',
);

if ( ! $has_aspect_ratio ) {
	array_unshift(
		$style_parts,
		'--ran-enhanced-cover-min-height:' . esc_attr( (string) $min_height ) . esc_attr( $min_height_unit ) . ';'
	);
}

$style = implode( '', $style_parts );

$video_url       = ! empty( $attributes['videoUrl'] ) ? esc_url( $attributes['videoUrl'] ) : '';
$poster_url      = ! empty( $attributes['posterUrl'] ) ? esc_url( $attributes['posterUrl'] ) : '';
$object_position = esc_attr( ( $focal_x * 100 ) . '% ' . ( $focal_y * 100 ) . '%' );
$video_sources   = array();

if ( ! empty( $attributes['videoSources'] ) && is_array( $attributes['videoSources'] ) ) {
	foreach ( $attributes['videoSources'] as $source ) {
		// WordPress checks that this attribute is a list, but not what's in it.
		if ( ! is_array( $source ) || empty( $source['url'] ) || ! is_string( $source['url'] ) ) {
			continue;
		}

		$source_url = esc_url( $source['url'] );

		if ( ! $source_url ) {
			continue;
		}

		$file_type   = wp_check_filetype( $source_url, wp_get_mime_types() );
		$source_type = ! empty( $file_type['type'] ) && str_starts_with( $file_type['type'], 'video/' )
			? $file_type['type']
			: 'video/mp4';

		$video_sources[] = array(
			'url'  => $source_url,
			'type' => $source_type,
		);
	}
}

if ( ! $video_sources && $video_url ) {
	$file_type       = wp_check_filetype( $video_url, wp_get_mime_types() );
	$video_sources[] = array(
		'url'  => $video_url,
		'type' => ! empty( $file_type['type'] ) && str_starts_with( $file_type['type'], 'video/' )
			? $file_type['type']
			: 'video/mp4',
	);
}

$has_video  = ! empty( $video_sources );
$has_toggle = $has_video && ! empty( $attributes['pauseControl'] );

$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class' => implode(
			' ',
			array_filter(
				array(
					'ran-enhanced-cover',
					'has-custom-content-position',
					'is-paused',
					$position_class,
					$has_toggle ? 'has-toggle-' . str_replace( ' ', '-', $control_position ) : '',
				)
			)
		),
		'style' => $style,
	)
);

if ( $has_video ) {
	wp_enqueue_script( \RAN\EnhancedCover\Blocks::VIEW_SCRIPT_HANDLE );
}

echo '<section ' . $wrapper_attributes . '>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Generated by WordPress plus escaped local values.

if ( $has_video ) {
	echo '<video class="ran-enhanced-cover__media" tabindex="-1" muted loop playsinline preload="metadata" aria-hidden="true"' . ( $poster_url ? ' poster="' . esc_url( $poster_url ) . '"' : '' ) . ' style="object-position:' . esc_attr( $object_position ) . '">'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Local escaped values only.

	foreach ( $video_sources as $source ) {
		printf(
			'<source src="%1$s" type="%2$s">',
			esc_url( $source['url'] ),
			esc_attr( $source['type'] )
		);
	}

	echo '</video>';
} elseif ( $poster_url ) {
	printf(
		'<img class="ran-enhanced-cover__media" src="%1$s" alt="" style="object-position:%2$s">',
		esc_url( $poster_url ),
		esc_attr( $object_position )
	);
}

echo '<span class="ran-enhanced-cover__wash" aria-hidden="true"></span>';
echo '<div class="ran-enhanced-cover__content">' . $content . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Inner block content is rendered by WordPress blocks.

if ( $has_toggle ) {
	// Hidden until view.js runs, because the button does nothing without it.
	printf(
		'<button class="ran-enhanced-cover__toggle" type="button" hidden aria-label="%1$s" data-play-label="%1$s" data-pause-label="%2$s"><span class="ran-enhanced-cover__toggle-label">%1$s</span></button>',
		esc_attr__( 'Play', 'ran-enhanced-cover' ),
		esc_attr__( 'Pause', 'ran-enhanced-cover' )
	);
}

echo '</section>';

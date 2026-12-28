<?php
/**
 * Block registration for RAN Enhanced Cover.
 *
 * @package RAN_Enhanced_Cover
 */

namespace RAN\EnhancedCover;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the committed compiled block metadata.
 */
final class Blocks {
	/**
	 * Handle for the frontend video player runtime.
	 *
	 * The dynamic renderer enqueues this only for blocks with a selected video.
	 *
	 * @var string
	 */
	public const VIEW_SCRIPT_HANDLE = 'ran-enhanced-cover-view';

	/**
	 * Register all block metadata directories.
	 *
	 * @return void
	 */
	public static function register(): void {
		if ( ! function_exists( 'register_block_type' ) ) {
			return;
		}

		self::register_view_script();

		if ( \WP_Block_Type_Registry::get_instance()->is_registered( 'ran/enhanced-cover' ) ) {
			return;
		}

		register_block_type( self::block_directory() );
	}

	/**
	 * Register the compiled video player runtime without enqueueing it.
	 *
	 * Dynamic block rendering chooses whether the script is needed once it knows
	 * whether a video URL has been selected. Keep the generated asset manifest as
	 * the source of truth for dependencies and cache-busting version.
	 *
	 * @return void
	 */
	private static function register_view_script(): void {
		$asset = require self::block_directory() . '/view.asset.php';

		wp_register_script(
			self::VIEW_SCRIPT_HANDLE,
			RAN_ENHANCED_COVER_PLUGIN_URL . 'build/blocks/enhanced-cover/view.js',
			isset( $asset['dependencies'] ) && is_array( $asset['dependencies'] ) ? $asset['dependencies'] : array(),
			isset( $asset['version'] ) ? $asset['version'] : RAN_ENHANCED_COVER_VERSION,
			true
		);
	}

	/**
	 * Return the only runtime block directory.
	 *
	 * @return string
	 */
	private static function block_directory(): string {
		return RAN_ENHANCED_COVER_PLUGIN_DIR . 'build/blocks/enhanced-cover';
	}
}

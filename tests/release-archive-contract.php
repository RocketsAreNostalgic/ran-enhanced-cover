<?php
/**
 * Check that files WordPress never uses stay out of the release archive.
 *
 * @package RAN_Video_Cover
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput -- Standalone CLI test; it runs without WordPress and writes only a temporary archive and terminal text.

require_once dirname( __DIR__ ) . '/scripts/build-release.php';

$root    = dirname( __DIR__ );
$files   = ran_enhanced_cover_release_files( $root, ran_enhanced_cover_release_allowlist( $root ) );
$version = ran_enhanced_cover_release_plugin_version( $root );
$unused  = array(
	'README.md',
	'blocks/media/video-cover/render.php',
	'blocks/media/video-cover/index.asset.php',
	'blocks/media/video-cover/view.asset.php',
);
$needed  = array(
	'blocks/media/video-cover/index.js',
	'blocks/media/video-cover/view.js',
	'build/blocks/media/video-cover/render.php',
	'build/blocks/media/video-cover/index.asset.php',
	'build/blocks/media/video-cover/view.asset.php',
);

if ( array() !== array_intersect( $unused, $files ) || array() !== array_diff( $needed, $files ) ) {
	fwrite( STDERR, "The release file list has a file WordPress never uses, or is missing one it needs.\n" );
	exit( 1 );
}

$archive_path = (string) tempnam( sys_get_temp_dir(), 'ran-archive-' );

try {
	foreach ( $unused as $file ) {
		$archive = new ZipArchive();
		$archive->open( $archive_path, ZipArchive::CREATE | ZipArchive::OVERWRITE );
		$archive->addFromString( RAN_ENHANCED_COVER_RELEASE_SLUG . '/' . $file, 'unused' );
		$archive->close();

		$message = '';

		try {
			ran_enhanced_cover_release_validate_archive( $archive_path, array( $file ), $version );
		} catch ( RuntimeException $exception ) {
			$message = $exception->getMessage();
		}

		if ( ! str_contains( $message, 'WordPress never uses this file' ) ) {
			fwrite( STDERR, 'The archive check accepted ' . $file . ".\n" );
			exit( 1 );
		}
	}
} finally {
	unlink( $archive_path );
}

echo "Release archive contract passed.\n";

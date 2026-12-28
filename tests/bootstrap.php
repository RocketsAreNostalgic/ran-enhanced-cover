<?php
/**
 * Bootstrap the WordPress integration test suite.
 *
 * @package RAN_Enhanced_Cover
 */

$ran_enhanced_cover_tests_dir = getenv( 'WP_TESTS_DIR' );
$ran_enhanced_cover_autoload  = dirname( __DIR__ ) . '/vendor/autoload.php';

if ( ! $ran_enhanced_cover_tests_dir ) {
	$ran_enhanced_cover_tests_dir = '/tmp/wordpress-tests-lib';
}

if ( ! file_exists( $ran_enhanced_cover_tests_dir . '/includes/functions.php' ) ) {
	echo 'Missing WordPress test library. Set WP_TESTS_DIR before running composer test:integration.' . PHP_EOL;
	exit( 1 );
}

if ( file_exists( $ran_enhanced_cover_autoload ) ) {
	require_once $ran_enhanced_cover_autoload;
}

if ( ! defined( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH' ) ) {
	// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- WordPress's test suite reads this constant.
	define( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH', dirname( __DIR__ ) . '/vendor/yoast/phpunit-polyfills' );
}

require_once $ran_enhanced_cover_tests_dir . '/includes/functions.php';

tests_add_filter(
	'muplugins_loaded',
	static function (): void {
		require dirname( __DIR__ ) . '/ran-enhanced-cover.php';
	}
);

require $ran_enhanced_cover_tests_dir . '/includes/bootstrap.php';

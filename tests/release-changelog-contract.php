<?php
/**
 * Check that Release Please changelog entries become clean directory text.
 *
 * @package RAN_Video_Cover
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput -- Standalone CLI test; it runs without WordPress and writes only a temporary fixture and terminal text.

require_once dirname( __DIR__ ) . '/scripts/build-release.php';

$url      = 'https://github.com/example/example';
$fixture  = "# Changelog\n\n## [2.0.0]({$url}/compare/v1.1.0...v2.0.0) (2026-01-02)\n\n\n";
$fixture .= "### ⚠ BREAKING CHANGES\n\n* **block:** drop old markup\n\n";
$fixture .= "### Bug Fixes\n\n* **release:** prepare metadata ([#9]({$url}/issues/9)) ([abcdef1]({$url}/commit/abcdef1)), refs [#7]({$url}/issues/7) [#8]({$url}/issues/8), closes [#6]({$url}/issues/6)\n";
$fixture .= "* repeat ([abcdef2]({$url}/commit/abcdef2))\n* repeat ([abcdef3]({$url}/commit/abcdef3))\n\n";
$fixture .= "### Miscellaneous Chores\n\n* **deps:** internal update\n\n";
$fixture .= "## 1.1.0 (2026-01-01)\n\n### Miscellaneous Chores\n\n* internal only\n";
$expected = "= 2.0.0 - 2026-01-02 =\n* Breaking: block: drop old markup\n* release: prepare metadata\n* repeat";

$directory = sys_get_temp_dir() . '/ran-changelog-' . bin2hex( random_bytes( 8 ) );
mkdir( $directory );
file_put_contents( $directory . '/CHANGELOG.md', $fixture );

try {
	$actual = ran_enhanced_cover_release_changelog_from_markdown( $directory );
} finally {
	unlink( $directory . '/CHANGELOG.md' );
	rmdir( $directory );
}

if ( $expected !== $actual ) {
	fwrite( STDERR, "Unexpected directory changelog:\n" . $actual . "\n" );
	exit( 1 );
}

echo "Release changelog contract passed.\n";

#!/usr/bin/env bash
#
# Turn a disposable WordPress install into a network, then check that the
# plugin works when it is active on one site and on every site.
#
# Usage: bash scripts/check-multisite-install.sh <wordpress-path>
# The install must already contain the plugin from a release ZIP. This changes
# the install permanently, so never point it at a site you want to keep.

set -euo pipefail

wp_path="${1:?Usage: check-multisite-install.sh <disposable-wordpress-path>}"
plugin='ran-enhanced-cover'

site() {
	local url="$1"
	shift
	wp "$@" --path="$wp_path" --url="$url"
}

fail() {
	echo "$1" >&2
	exit 1
}

# Render a video block and confirm that the player script was requested.
assert_renders() {
	# These are PHP variables, not shell variables.
	# shellcheck disable=SC2016
	site "$1" eval '
		$html = do_blocks( "<!-- wp:ran/enhanced-cover {\"videoUrl\":\"https://example.com/video.mp4\"} --><p>Network content</p><!-- /wp:ran/enhanced-cover -->" );
		$ok   = str_contains( $html, "is-paused" ) && str_contains( $html, "https://example.com/video.mp4" ) && wp_script_is( "ran-enhanced-cover-view", "enqueued" );
		exit( $ok ? 0 : 1 );
	' || fail "The block did not render on $1."
}

main_url="$(wp option get siteurl --path="$wp_path")"
second_url="${main_url%/}/second"

wp plugin deactivate "$plugin" --path="$wp_path"
wp core multisite-convert --path="$wp_path"
site "$main_url" site create --slug=second

site "$second_url" plugin activate "$plugin"
assert_renders "$second_url"
main_status="$(site "$main_url" plugin get "$plugin" --field=status)"
[ "$main_status" = 'inactive' ] || fail "Expected the plugin to be inactive on the main site, but it is ${main_status}."

site "$second_url" plugin deactivate "$plugin"
site "$main_url" plugin activate "$plugin" --network
assert_renders "$main_url"
assert_renders "$second_url"

echo 'Multisite install check passed.'

/**
 * Build settings for the block scripts.
 *
 * Extends the WordPress defaults with the public page script, which `block.json`
 * does not list because `render.php` loads it only when a block has a video.
 */
const path = require('path');
const defaultConfig = require('./tools/wordpress-build/node_modules/@wordpress/scripts/config/webpack.config');

/**
 * Add the public page script to a webpack configuration, and turn off source maps.
 *
 * @param {Object} config WordPress webpack configuration.
 * @return {Object} Configuration that also builds `view.js`.
 */
const addViewScriptEntry = (config) => ({
	...config,
	// Release assets are committed without source maps, matching the existing build.
	devtool: false,
	entry: async () => ({
		...(await config.entry()),
		'media/video-cover/view': path.resolve(
			__dirname,
			'blocks/media/video-cover/view.js'
		),
	}),
});

module.exports = Array.isArray(defaultConfig)
	? [addViewScriptEntry(defaultConfig[0]), ...defaultConfig.slice(1)]
	: addViewScriptEntry(defaultConfig);

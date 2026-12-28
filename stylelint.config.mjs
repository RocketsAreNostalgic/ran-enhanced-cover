export default {
	extends: ['@rocketsarenostalgic/quality-config/stylelint/wordpress'],
	ignoreFiles: ['build/**/*', 'node_modules/**/*', 'vendor/**/*'],
	rules: {
		// The shared rule allows only kebab-case, but the block's class names use
		// `block__element`.
		'selector-class-pattern':
			'^[a-z][a-z0-9]*(?:-[a-z0-9]+)*(?:__[a-z0-9]+(?:-[a-z0-9]+)*)?$',
	},
};

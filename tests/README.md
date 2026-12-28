# Integration and browser tests

**RAN Enhanced Cover technical documentation** · Rockets Are Nostalgic

---

The PHP tests use the official WordPress PHPUnit library rather than a mocked renderer. Install a matching WordPress test environment, then point `WP_TESTS_DIR` at its test library:

```sh
export WP_TESTS_DIR=/tmp/wordpress-tests-lib
composer install --no-interaction
composer test:integration
```

To run the same tests on a multisite network, set `WP_MULTISITE=1`.

The test library must contain `includes/functions.php` and a WordPress test database configured by the standard WordPress test bootstrap.

The GitHub Actions Quality workflow provisions the database and test library for WordPress 6.5 on PHP 8.0 and WordPress 7.2 on PHP 8.5, and installs and activates the canonical release ZIP in a fresh WordPress instance for each lane. It then turns that instance into a multisite network, and checks the block with the plugin active on one site and on the whole network. Release Please candidate pull requests run the WordPress 7.2 / PHP 8.5 lane; ordinary pull requests and `main` pushes run both endpoints. PHP 8.1–8.4 remain within the declared support range but are not individually tested in CI.

## Browser fixtures

The Playwright checks are opt-in because this standalone plugin does not own a published WordPress fixture. Supply these URLs when running `pnpm test:browser`:

```sh
export RAN_ENHANCED_COVER_E2E_URL=https://example.test/enhanced-cover-video/
export RAN_ENHANCED_COVER_STATIC_E2E_URL=https://example.test/enhanced-cover-poster-only/
export RAN_ENHANCED_COVER_SURFACE_E2E_URL=https://example.test/enhanced-cover-transparent-surface/
export RAN_ENHANCED_COVER_NESTED_E2E_URL=https://example.test/enhanced-cover-nested/
pnpm test:browser
```

- The video fixture must contain a RAN Enhanced Cover block with a selected video.
- The static fixture must contain an empty or poster-only RAN Enhanced Cover block.
- The surface fixture must contain a RAN Enhanced Cover block with `backgroundColor` set to `brand-purple`, verifying that the configured surface remains beneath the media and wash.
- The nested fixture must contain one RAN Enhanced Cover block inside another, each with a video.

Each fixture test is skipped unless its corresponding URL is provided.

## Where next

- [Quality checks](../QUALITY.md): all local source, generated-asset, and archive checks.
- [Release process](../RELEASE.md): how tested archives are released, and what to check before submitting to WordPress.org.
- [Browser and accessibility tests](browser/README.md): what the browser tests check, and which themes to run them in.

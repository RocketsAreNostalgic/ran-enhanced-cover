![RAN Enhanced Cover. The Cover block you know, optimized for video.](https://raw.githubusercontent.com/RocketsAreNostalgic/ran-enhanced-cover/main/wordpress-org/assets/banner-1544x500.png)

# RAN Enhanced Cover

**Overview** · Rockets Are Nostalgic

---

RAN Enhanced Cover is a standalone Cover-style WordPress block (`ran/enhanced-cover`) for background video, poster fallbacks, and visitor-controlled motion. It starts without autoplay in its HTML and only begins playback when JavaScript confirms the visitor has not requested reduced motion. It sets no cookies and sends no data to third-party services.

Visitors can pause every RAN Enhanced Cover block on a site with one native pause/play button. That non-identifying preference is stored in browser local storage (`ranEnhancedCoverPaused`) when available. Play starts only the video beside the button. If other videos on the page are still paused, the preference stays.

The block stacks four layers in order:

```text
1. Background color (visible through transparent video or poster pixels)
2. Background video sources (ordered fallback list) or poster image
3. Independent color wash
4. Nested WordPress blocks + native pause/play control
```

## What you need

- WordPress 6.5 or newer.
- PHP 8.0 or newer.

## Install

1. Download `ran-enhanced-cover-<version>.zip` and its `.zip.sha256` file from [Releases](https://github.com/RocketsAreNostalgic/ran-enhanced-cover/releases). Do not use GitHub's **Source code** archives, because they omit the packaged release layout.
2. Verify the download checksum. On macOS or Linux, run:

    ```sh
    shasum -a 256 -c ran-enhanced-cover-*.zip.sha256
    ```

    On Windows, run `Get-FileHash ran-enhanced-cover-*.zip` in PowerShell and confirm the hash matches the `.zip.sha256` file.

3. In WordPress, open **Plugins → Add Plugin → Upload Plugin**, upload the ZIP, and activate **RAN Enhanced Cover**.

Until this plugin is listed in the WordPress.org Plugin Directory, updates arrive by downloading and uploading the newer release ZIP from GitHub Releases.

## Use

1. Insert **RAN Enhanced Cover** from the **Media** block category.
2. Add one or more ordered background video sources, a poster image, or both. Browsers try video sources from top to bottom.
3. Configure focal point, minimum height, content placement, **Background color**, **Color wash**, and pause/play control placement and insets.
4. Add headings, paragraphs, buttons, or other nested WordPress blocks inside the cover.

## Style the block

Add your own CSS to these names. They keep the same meaning on the public page and in the editor.

| Class                          | What it's on                                                                                       |
| ------------------------------ | -------------------------------------------------------------------------------------------------- |
| `.wp-block-ran-enhanced-cover` | The whole block. WordPress adds this one, and it's the best place to start.                        |
| `.ran-enhanced-cover__media`   | The video or poster image.                                                                         |
| `.ran-enhanced-cover__wash`    | The color wash over the media.                                                                     |
| `.ran-enhanced-cover__content` | The blocks inside the cover.                                                                       |
| `.ran-enhanced-cover__toggle`  | The pause/play button.                                                                             |
| `.is-paused`                   | The whole block, on the public page, until its video plays. Covers without a video always have it. |

The block's settings fill in these CSS variables on each cover, so change them in the editor and read them in your CSS.

| Variable                                                                                | What it holds                                                                |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `--ran-enhanced-cover-min-height`                                                       | Minimum height. Not set with an aspect ratio.                                |
| `--ran-enhanced-cover-focal-x`, `-focal-y`                                              | Focal point, as percentages.                                                 |
| `--ran-enhanced-cover-background`                                                       | Background color.                                                            |
| `--ran-enhanced-cover-wash`, `-wash-opacity`                                            | Color wash, and how strong it is from 0 to 1.                                |
| `--ran-enhanced-cover-toggle-block-start`, `-block-end`, `-inline-start`, `-inline-end` | Space between the button and each edge, `auto`, or `50%` when it's centered. |

## Limits worth knowing first

- **On multisite:** You can activate the plugin for one site or the whole network. If the sites share a domain, such as `example.com/a` and `example.com/b`, a visitor who pauses video on one pauses it on all of them.
- **Not a `core/cover` migration adapter:** RAN Enhanced Cover owns its own registration, assets, editor UI, styles, and `.ran-enhanced-cover*` / `--ran-enhanced-cover-*` markup and CSS variables. It does not convert serialized `core/cover` blocks.
- **Provide a poster image:** When JavaScript is unavailable, fails to load, or reduced motion is requested, the video stays paused and visitors see the poster image or the first available video frame. Without JavaScript, the pause/play button is hidden, because it wouldn't work.
- **Video-only script loading:** Empty and poster-only blocks load shared styles only; the frontend playback script and pause/play button load only when a video is selected.
- **Privacy and storage:** The plugin does not set or read cookies and makes no external service requests. When a visitor pauses a video, it optionally writes the non-identifying value `ranEnhancedCoverPaused` to browser local storage.
- **Media permissions:** Use only media URLs suitable for public delivery. The block keeps the background video out of the accessibility tree and preserves WordPress media-library permissions.

## Where next

Support for this standalone GPLv2 plugin is best effort and provided as-is, with no service-level agreement. Report security vulnerabilities privately through the organization security policy rather than opening a public issue.

- [Quality checks](https://github.com/RocketsAreNostalgic/ran-enhanced-cover/blob/main/QUALITY.md): local source checks, generated-asset checks, and archive verification commands.
- [Release process](https://github.com/RocketsAreNostalgic/ran-enhanced-cover/blob/main/RELEASE.md): how versions, release archives, and WordPress.org handoffs work.
- [Support](https://github.com/RocketsAreNostalgic/.github/blob/main/SUPPORT.md): what to include in a question or bug report, and what to leave out.
- [Contributing](https://github.com/RocketsAreNostalgic/.github/blob/main/CONTRIBUTING.md): how to report issues and suggest changes.
- [Security](https://github.com/RocketsAreNostalgic/.github/blob/main/SECURITY.md): how to report security vulnerabilities privately.

## License

Licensed under [GPL-2.0-or-later](LICENSE), including the images. Rockets Are Nostalgic™ and our logos are our trademarks, and the license doesn't give permission to use them as your own brand. This project is independent, and isn't affiliated with or endorsed by WordPress.

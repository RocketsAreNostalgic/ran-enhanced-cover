# Browser and accessibility tests

**RAN Enhanced Cover technical documentation** · Rockets Are Nostalgic

---

These tests check the public page, not the editor. Publish a page containing a RAN Enhanced Cover block with a playable MP4 and a poster image, then run:

```sh
RAN_ENHANCED_COVER_E2E_URL=https://example.test/enhanced-cover-video/ pnpm test:browser
```

Run them once with a block theme and once with a classic theme. They confirm that the page:

- has no `autoplay` in its HTML;
- stays paused for visitors who prefer reduced motion;
- stays paused when JavaScript is off, and hides the button, which wouldn't work;
- pauses a playing video when the visitor turns on reduced motion;
- pauses when the visitor pauses in another tab, but doesn't play when they press play there;
- gives nested covers a button each, and plays only the chosen one;
- shows text and links in white instead of the theme's colors, with light text on the button, and keeps the button clear of long text;
- has a native pause/play button with the correct accessible name, which can take keyboard focus.

## Where next

- [Integration and browser tests](../README.md): how to set up the PHP tests and the other browser fixtures.
- [Quality checks](../../QUALITY.md): all local source, generated-asset, and archive checks.

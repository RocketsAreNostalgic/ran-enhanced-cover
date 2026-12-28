=== RAN Enhanced Cover ===
Contributors: rocketsarenostalgic
Tags: cover block, background video, video, accessibility, reduced motion
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 8.0
<!-- x-release-please-start-version -->
Stable tag: 1.4.0
<!-- x-release-please-end -->
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A Cover-style block for background video, with a pause button for every visitor and care for anyone sensitive to motion.

== Description ==

RAN Enhanced Cover puts a video or an image behind your words, and gives every visitor a button to pause the video.

If you've used the WordPress Cover block, it will feel familiar. You add your media, choose a focal point, lay a color over it, and put headings, text and buttons on top. We built this one for video, because movement that sets the mood for one person can distract another, or make them feel ill.

= For your visitors =

Suppose your home page opens with a slow film of a theater filling up. Someone who finds it hard to read over can press **Pause**. It stays paused as they move around your site, and every other RAN Enhanced Cover video stops too. If they press **Play**, only that video starts, and any others on the page stay paused.

If someone has asked their device for less motion, the video doesn't start by itself. They see your poster image, if you've added one, and can still choose to play the video.

The WordPress Cover block can show a video too, and since version 7.2 it also stops for people who have asked for less motion. It doesn't have a pause button, so it can't help the people who don't know that setting is there.

= For your design =

This suits the opening banner of a theater, festival, hotel or portfolio site, or any section where you want video behind the words. You can:

* add the same video in more than one format, and browsers use the first one they can play.
* choose a poster image, which shows before the video plays and whenever it can't.
* set a background color to show through a transparent video, and a separate color wash to keep your words readable.
* put the pause button in the corner that suits your layout, or at the top or bottom center.

Height, alignment, spacing, borders, shadows and duotone work much as they do in the Cover block.

= Speed =

The block's script only loads on pages where it has a video. With only an image, there's no script and no button.

= Privacy =

The plugin sets no cookies and contacts no other service. If a visitor pauses a video, that choice is saved in their own browser.

This plugin is made by [Rockets Are Nostalgic](https://rocketsarenostalgic.com/). We also make [other WordPress plugins](https://wordpress.org/plugins/author/rocketsarenostalgic/).

== Installation ==

1. In **Plugins → Add Plugin**, search for "RAN Enhanced Cover", then install and activate it.
2. In the block editor, add the **RAN Enhanced Cover** block from the Media section.
3. Choose **Add video**, then add a poster image in the block's settings. Without one, visitors who don't play the video see its first frame, which may be blank. Use still images, because visitors can't pause an animated one.

== Frequently Asked Questions ==

= Can I use a YouTube or Vimeo video? =

No. It plays video files from your media library. The WordPress Cover block can use YouTube and Vimeo.

= Does the video have sound? =

No. It's always muted and it loops.

= Can I hide the pause button? =

Yes, but we'd leave it on. Without it, visitors can't stop the video, and the accessibility guidelines (WCAG 2.2.2) ask for a way to pause movement that starts by itself and lasts more than five seconds.

= Will it change my existing Cover blocks? =

No. It's a separate block, so both can be on the same page. It doesn't convert a Cover block for you.

= What happens if JavaScript is off? =

The video stays paused, and visitors see the poster image or the first frame. The pause button is hidden, because it wouldn't work.

= Does it work with my theme? =

It should. It works in the block editor, where you can choose from your theme's colors and spacing. Until you choose, the words are white on a dark color wash, so they don't depend on your theme's colors.

= Does it work on multisite? =

Yes, on one site or the whole network. If your sites share a domain, such as `example.com/a` and `example.com/b`, pausing a video on one pauses it on the others.

== Source code ==

The block's scripts are minified. Their readable source is in the plugin's `blocks` folder, and the build command is [on GitHub](https://github.com/RocketsAreNostalgic/ran-enhanced-cover/blob/main/QUALITY.md).

== Screenshots ==

1. A theater's opening banner, with the pause button in the corner.
2. The same banner for someone who has asked for less motion, showing the poster image and a play button.
3. The block in the editor, with its poster image and focal point settings.

== Changelog ==

= 1.4.1 =
* The editor now ignores saved video sources without a valid address.
* The plugin no longer checks its own files each time a page loads.
* The block's CSS class names and variables now start with `ran-enhanced-cover`. If you've styled the block with your own CSS, change the names there too.

= 1.4.0 =
* The words and links in a cover are now white, and the pause button is dark, whatever your theme's colors are. Colors you choose still win.
* The pause button no longer covers your words. A short cover may grow a little to make room for it.
* Pressing **Play** starts only the video beside the button. **Pause** still stops them all, in every open tab.
* If you put one cover inside another, each has its own button.
* If a visitor turns on their device's setting for less motion while a video is playing, it pauses.
* Visitors who have asked for less motion, or paused a video before, now see your poster image even on a slow page. Before, they sometimes saw the video's first frame.
* If JavaScript is off, visitors no longer see a **Play** button that can't work.
* The editor warns you if your words are hard to read on the color wash, if you turn off the pause button, or if you choose a GIF, because visitors can't pause one.
* The preview for choosing a focal point no longer plays by itself.
* Turning off full height now works on a cover that was saved at full height.
* A minimum height of 0 now looks the same in the editor as on your page.
* New covers start with a level 2 heading, because most themes already show the page title as level 1.
* Video sources without a valid address are skipped, and the others still show.
* The block has a new icon.
* Tested with WordPress 7.2.

= 1.1.1 to 1.3.4 =
* These versions changed how we build and release the plugin. The block works as it did in 1.1.0.

= 1.1.0 =
* The block and the plugin are now called Enhanced Cover.
* You can add the same video in more than one format, and choose the order browsers try them in.
* You can set a background color to show through a transparent video.
* The block's settings are now closer to those of the WordPress Cover block.
* The space around the pause button is now right.

= 1.0.0 =
* The first version: a cover with a background video, a poster image and a pause button. Videos don't start by themselves for visitors who have asked for less motion.

See the [full history on GitHub](https://github.com/RocketsAreNostalgic/ran-enhanced-cover/blob/main/CHANGELOG.md).

== Upgrade Notice ==

= 1.4.1 =
Since 1.4.0, words in a cover are white unless you choose a color. If a cover has a light color wash, check that you can still read them.

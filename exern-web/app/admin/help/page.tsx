import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Admin help",
  robots: { index: false, follow: false },
};

export default function AdminHelpPage() {
  return (
    <article className="admin-help">
      <p>
        <Link href="/admin">Back to admin</Link>
      </p>
      <h1>Admin help</h1>
      <p>Sign in at /admin. There is no public sign-up.</p>

      <h2>Saving and feedback</h2>
      <ul>
        <li>Each block shows Saved, Unsaved changes, Saving..., or Failed to save.</li>
        <li>A message appears at the top after a save. On a phone it is centred; on a wide screen it is top-right. Errors stay until you close them.</li>
        <li>If you have unsaved text, a Save changes bar appears at the bottom. Discard throws those edits away.</li>
        <li>Delete and Reset ask you to confirm the name of the item. Some deletes offer Undo for about 10 seconds.</li>
        <li>Recent activity in the sidebar lists the last 10 changes on this browser.</li>
      </ul>

      <h2>Instructions (See It in Action)</h2>
      <p>
        The See It in Action tab on the homepage shows instruction sets. A set is a title, optional subtitle, media
        (photos and videos), and a list of steps.
      </p>
      <p>
        Published sets appear one under another in a single column, in list order. The column only grows as tall as
        its content when there are one or two sets. With three or more sets it stays about 75vh tall (about 70vh on a
        phone) and scrolls inside itself. The rest of the page still scrolls when you reach the end of that column.
      </p>

      <h3>Create a set</h3>
      <ol>
        <li>Open Instructions (See It in Action) in the sidebar.</li>
        <li>
          Click Add instruction set. New sets start Published so they can appear on the site as soon as you add a
          title, media or steps.
        </li>
        <li>Type a title (and a short subtitle if you want).</li>
        <li>Choose Numbered or Bullets. The public page shows 1, 2, 3… or dots, to match this choice.</li>
        <li>
          Leave Published ticked when the set is ready to appear. Untick it (or click Hide on the list) to keep a
          draft off the live tab.
        </li>
        <li>Click Save. You will see a time stamp, a View on site link, and a Live on the website check.</li>
      </ol>

      <h3>Add images</h3>
      <ul>
        <li>Click Add image. Use JPG, PNG or WebP, up to 10 MB.</li>
        <li>Fill in alt text so the photo has a description.</li>
        <li>Use Move up / Move down to change order. Remove deletes that item only.</li>
      </ul>

      <h3>Add videos</h3>
      <ul>
        <li>
          Add video file: MP4 or WebM, up to 50 MB (the storage limit). A progress bar shows while it uploads. A
          thumbnail is taken from the first frame when possible. You can also choose your own thumbnail under Video
          thumbnail.
        </li>
        <li>
          Add video link: paste a YouTube or Vimeo address. The site embeds the privacy-friendly player
          (youtube-nocookie or player.vimeo.com).
        </li>
        <li>Set a thumbnail for file videos and links so the slide has a still image before play.</li>
      </ul>

      <h3>Write steps</h3>
      <ul>
        <li>Each box is one instruction. Add instruction makes a new box.</li>
        <li>Move up, Move down and Delete apply to that step.</li>
        <li>Paste steps: put one instruction per line, then Add pasted steps. Leading numbers or dashes are stripped.</li>
        <li>The number or bullet next to each box matches the public page.</li>
      </ul>

      <h3>Switch numbered and bullets</h3>
      <p>
        Change List style in the set editor and Save. Numbered uses brand-colour badges. Bullets uses small dots. The
        glass cards stay the same.
      </p>

      <h3>Reorder, hide, or delete</h3>
      <ul>
        <li>On the list, use Move up and Move down. Order on the list is the order on the live tab, top to bottom.</li>
        <li>Hide keeps the set but removes it from the public tab. Show puts it back.</li>
        <li>Delete on a step, then Save, removes that instruction. Delete all instructions in this set clears the list without deleting the set.</li>
        <li>
          Delete whole set asks you to confirm by name. It removes the set, its media files, and its steps. This cannot
          be undone.
        </li>
      </ul>

      <h3>Tips for video</h3>
      <ul>
        <li>Prefer a short MP4 (H.264) under 50 MB.</li>
        <li>Add a thumbnail so the slide does not look empty before play.</li>
        <li>Only one video plays at a time. Changing slide or set pauses the current video.</li>
        <li>If you have several media items, the public tab shows a carousel (arrows, dots, swipe). One item shows on its own.</li>
      </ul>
      <p>After every Save, the public pages refresh so the live tab updates straight away.</p>

      <h3>My change is not showing</h3>
      <ol>
        <li>
          Check the green “Live on the website” badge after Save. Amber means “Saved, but not showing on the website
          yet” — the message names the likely reason (usually Hidden / not published).
        </li>
        <li>Hard-refresh the homepage (Ctrl+F5), then open the See It in Action tab.</li>
        <li>Confirm the set is Published (or click Show on the list). Hidden sets never appear on the public tab.</li>
        <li>
          Confirm the set has a title and some media or steps. Empty drafts still list by title, but there is nothing
          to watch or follow until you add content.
        </li>
      </ol>

      <h2>Gallery & Reviews</h2>
      <p>
        The Gallery & Reviews section sits on the homepage between Events and the footer. It only appears if at least
        one image is visible. Desktop and mobile each have their own set of up to 6 images.
      </p>
      <h3>Add images</h3>
      <ol>
        <li>Open Gallery & Reviews in the sidebar.</li>
        <li>Use the Desktop / Mobile toggle. The banner tells you which set you are editing.</li>
        <li>
          Use Add image or drop JPG, PNG or WebP files (max 10MB) onto the panel. Several files at once fill free
          slots.
        </li>
        <li>
          Recommended size for both versions: 1050 × 1350 pixels (portrait). Smaller files show a warning. Landscape
          photos are cropped unless Image fit is “Show whole image”.
        </li>
        <li>You cannot add a seventh image. Remove one first.</li>
      </ol>
      <h3>Replace, reorder, hide, remove</h3>
      <ul>
        <li>Replace keeps the slot and swaps the file.</li>
        <li>Move earlier / Move later changes the order on the live carousel.</li>
        <li>Hide keeps the file but removes it from the public gallery. Show puts it back.</li>
        <li>Remove deletes the image after you confirm. Undo is available in the message for about 10 seconds.</li>
      </ul>
      <h3>Copy a set</h3>
      <p>
        Copy desktop images to mobile (or the reverse) replaces the other set. Confirm first. Undo is offered for about
        10 seconds.
      </p>
      <h3>Labels and heading</h3>
      <ul>
        <li>Alt text describes the image for people who cannot see it.</li>
        <li>Label under the image is optional and limited to 40 characters.</li>
        <li>
          Section title and subtitle are editable. Defaults: “Gallery & Reviews” and “Moments and kind words from our
          customers.”
        </li>
      </ul>
      <h3>Image fit</h3>
      <ul>
        <li>Fill (crop) fills the portrait card and crops overflow. This is the default.</li>
        <li>Show whole image keeps the full photo inside the card with a light letterbox.</li>
      </ul>
      <p>
        After every save, the public homepage refreshes so the gallery updates straight away. Preview shows the live
        section in a desktop or phone frame matching the toggle.
      </p>
    </article>
  );
}

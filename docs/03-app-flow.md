# Johnson & Co App Flow Document

Visitors move from the storefront to a collection, a shoe, or a comparison. Sign-in is available independently and returns the visitor to the page they were viewing. These routes and state transitions define the expected navigation on desktop and mobile.

## Screen map

| Route | Entry and main action | Alternate state and exit |
| --- | --- | --- |
| `/` | Featured Alder Court, Browse all, and category tiles | Global links for Compare and Sign in or Account |
| `/shoes` | Browse all published shoes, search, filter by size, sort | Clear filters, retry catalog load, open shoe or category |
| `/category/casuals`, `/category/sneakers`, `/category/formal` | Browse a preselected category using search, size, and sort | Unknown category gives 404. Zero results offers Clear filters or Browse all. |
| `/shoes/[slug]` | Inspect imagery, specs, sizes, and care. Toggle Compare. | Unknown or unpublished slug gives 404 with a Browse all link. Sold-out shoe stays viewable. |
| `/compare?shoes=slug-a,slug-b` | Compare an ordered selection. Remove items, clear all, or copy link. | Zero or one shoe gets guidance to add shoes. A removed catalog item gets a notice and the screen still works. |
| `/sign-in?returnTo=…` | Enter phone, then enter SMS code | Edit phone, resend, retry, or return to browsing. Already signed in redirects to the validated destination or Account. |
| `/account` | Verify current session and display masked mobile number | Signed-out visits redirect to Sign in with `returnTo=/account`. Sign-out returns to Home. |
| `/privacy` | Read why the phone number is used and how to contact the operator | Reachable from footer and sign-in. Opens in the same tab. |

## Browse and inspect a shoe

1. Select Browse all or choose a category from the homepage, desktop header, or mobile menu. Category changes reset the search, size, sort, and page values.
2. Apply search, size, or sort. Search updates on Enter or Search. Size and sort update immediately. Any filter/sort edit resets the page to 1. Clear filters keeps the current route and restores Featured, any size, and an empty search. Back and forward restore URL state.
3. Open a shoe by its name or photo. Compare is a separate button and stays on the current screen. Back from the shoe should restore the previous collection URL and scroll position. A direct visitor can use the breadcrumb to reach the shoe’s category.
4. On the product page, the first gallery image is selected by default. Click another thumbnail to view it. Selecting an in-stock size updates its visual and accessible selection state. Unavailable sizes remain labeled and excluded from selection. A stock label remains visible when every size has sold out.
5. For catalog or product load failures, keep navigation available. Show “We couldn’t load the shoes.” with a Retry button for recoverable data errors. Unpublished or unknown product routes show “We couldn’t find that shoe.” and Browse all.
6. While a page or filter update is loading, keep the header and filter controls usable. Use a skeleton with stable card or gallery dimensions and mark the results region busy. Replace the skeleton with the results or the relevant empty or error state.

## Build and share a comparison

1. Add shoes from cards or detail pages. The first successful add opens the tray inline above the bottom safe area. A second enables View comparison. A third fills the tray. A fourth leaves the selection intact and announces “You can compare up to 3 shoes. Remove one to add another.”
2. Clicking a selected shoe’s Compare toggle removes it. Removing a tray item also updates all visible toggles. Store the ordered slug array under `jc.compare.v1` in localStorage. Clear all empties the tray and its browser storage. If storage is unavailable, keep state in memory for the current page session. Initialize browser state before rendering a selection count or enabling comparison actions.
3. View comparison opens `/compare?shoes=<ordered slugs>`. Removing a column updates the URL and browser storage. A one-item view preserves that shoe as a summary, with Browse shoes. Clear all uses `/compare?shoes=` to preserve the explicit empty selection.
4. A URL with a `shoes` parameter takes precedence over browser storage. Clean malformed values, keep the first occurrence of each valid slug, and keep the first three valid slugs. Fetch the surviving published products and preserve input order. When an item is unavailable, show “One or more shoes are no longer in the catalog.” and replace the URL with the surviving selection on successful load. Missing `shoes` uses the current browser selection. A fetch failure shows Retry and preserves the current URL and selection.
5. Replace the URL with its canonical form after sanitizing or editing the comparison. Copy link is enabled for two or three loaded shoes. On clipboard failure, show a read-only, selectable URL field. A fresh browser opening the link sees the same order and can edit its own selection.

## Sign in by SMS

| State | Input or trigger | Result |
| --- | --- | --- |
| Enter number | Fixed +91 plus 10-digit Indian mobile number, then Send code | Validate format. On success, show the code step with the masked destination and resend timer. |
| Enter code | Six digits, with paste and autofill. Press Verify code. | Hold state while processing. Correct code leads to the sanitized return page or Account. |
| Wrong code | Server reports an unapproved code | Keep the code screen, mark the field invalid, and show “That code didn’t work. Try again.” Clear the code and focus the field. |
| Expired or closed | Server can no longer verify the challenge | Show “That code can’t be used. Request a new one.” Return to the number step and wait for any applicable cooldown. |
| Resend | Countdown reaches zero and shopper taps Resend code | Keep the code screen and update resend and expiry display from the server. A resend can deliver the same code. |
| Change number | Shopper selects Change number | Clear the current challenge on the server and return to the phone field. On request failure, keep the code step and offer a retry. |
| Refresh | Shopper reloads Sign in | Restore a live challenge using its server cookie. Otherwise open the number step. |
| Limit reached | Server returns a wait duration | Show “Please wait before trying again.” Follow the returned cooldown and allow continued browsing. |
| Provider or network failure | Start, resend, or verify fails transiently | Keep the current step and input, show “We couldn’t complete that request. Try again.” A closed or ambiguous verification offers a fresh code. |

Sign in from the global header carries the current public route and its query. After verification, use a validated local destination, with Account as the default. During submit, prevent duplicate clicks, announce progress without moving focus, and move focus to the next step heading on success. Mask the displayed phone as `+91 •••••• 1234`. Accept an Indian number pasted with spaces, hyphens, or a leading +91 by removing formatting before field validation. Focus the first invalid field on form submission.

## Return and account behavior

- If the user leaves Sign in to browse, the comparison selection remains. A valid OTP challenge can resume when they return before expiry.
- Account displays the masked number and Sign out. On successful sign-out, invalidate the current session, return home, and preserve the browser comparison. If sign-out fails, remain on Account and show Retry.
- When a session expires on Account, redirect to Sign in. Public browsing continues in signed-out state. A temporary session lookup failure on Account shows Retry, preserving the distinction between an expired session and an outage.

See the [Technical Requirements Document](02-technical-requirements.md) for request contracts and the [UI/UX Design Brief](04-ui-ux-design-brief.md) for responsive layout and controls.

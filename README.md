# Media Workshop Card

Development preview 0.1.0-beta.1 for Home Assistant dashboards. This optional
card needs the native Media Workshop companion and a separately installed
Media Workshop application. It contains no downloader or independent login.

![Media Workshop card showing a synthetic transfer at 62.5% with three pending jobs](preview.png)

## Compatibility

- Home Assistant 2026.12.3 test baseline. Use a modern browser with container queries.
- Companion 0.2.0b1 provides aggregate monitoring. This version mapping
  follows its entity contract. Signed actions require the 0.2.0b2
  companion and matching owner support. Verify explicit signed grants before use.
- No Marketplace listing or public installation is implied.

## Disposable dashboard setup

Load the single `media-workshop-card.js` resource as a JavaScript module
once. In a test system with the file in the HA www folder, the resource
URL is `/local/media-workshop-card.js`. Refresh the browser, edit a dashboard,
choose **Add card → Media Workshop** and select the device. Automatic
selection works with exactly one installation. Use explicit device selection
to keep the panel bound to a specific installation.

Optional manual configuration for one installation

```yaml
type: custom:media-workshop-card
```

The editor can add `device_id`. The experimental `layout: side` places
the readout beside the instrument in cards at least 850 pixels wide.

## Reading the instrument

The scale tracks the current transfer. An estimate can change and another
stream can start. A dash means no reliable value. Only the last-attempt
label reports a previous outcome. A paused queue can have an active transfer.

Open **Download queue** for authorized HA administrator actions.
Check the device, job ID and state before confirming cancellation. Rank
starts at one within the chosen priority. Blank rank moves to the group's
end. Refresh expired details and check state after any uncertain result.
The advanced profile preference affects this HA client only. There is
no submission action. Existing jobs and desktop defaults are unchanged.

Remove the card before removing the dashboard resource. For rollback,
restore the prior reviewed module and reload the browser. Removing the
card leaves companion permissions intact.

## Preview release notes • 0.1.0-beta.1

The horizontal dial shows transfer progress. Monitoring needs no extra
permissions. Expand Download queue to request authorized actions. Open
a job to see the full ID. Active cancellation is a request to the worker.
Keyboard users can press Shift+Tab from the open queue header to reach
the action strip. Refresh changes or expired snapshots before acting.

For Marketplace distribution use Settings → Marketplace → Add from link
with moffittb/ha-media-workshop-card and the dashboard category. Verify
the preview version, reload and check that there is only one resource
before adding a card. Availability depends on publication. Do not install
a second manual copy. Back up the dashboard and review all custom code,
which runs with the current HA user's privileges. Revoke elevated access
in the application before downgrading the companion.

Maintained by @moffittb. Use repository issues with synthetic details only.
Never post keys, invitations, logs, personal media or network details.

# Browser release checklist

Automated core, HTTP, syntax, and interface-reference checks run with `npm run verify`. These checks do not substitute for rendering and interaction checks in real browsers.

Before promoting a release:

- At 1440 px and 390 px widths, confirm that navigation, source cards, claims, and dialogs fit without horizontal scrolling.
- Create a blank workspace; edit the brief; add a source, claim, evidence link, and open question.
- Edit the evidence stance and note; mark the claim reviewed; change its evidence and confirm review reopens.
- Delete a source and confirm there are no orphaned references.
- Search by linked source title; exercise each claim filter.
- Download JSON, reload, import it, and compare all fields and links.
- Export Markdown; verify citation numbering, source URLs, fictional-example labels, and open questions.
- Save explicitly, reload, and verify data. Edit without saving, then confirm the saved copy was not silently replaced.
- Deny browser storage and confirm that the interface still loads and the download backup path works.
- Use only the keyboard to open and close dialogs, save records, navigate views, and toggle questions.
- Check HTML-like input is displayed as literal text, and reject script/data/file source URLs.
- Check a narrow viewport with long Arabic text and long source titles.

Run the checklist in current Chrome, Firefox, and Safari. Browser download behavior, storage policy, and native dialogs vary by platform.

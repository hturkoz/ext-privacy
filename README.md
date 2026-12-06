# EspoCRM extensions : ext-privacy – Mass Erase of Personal Data

**Erase personal data from many EspoCRM records at once, directly from the list view.**

ext-privacy – Mass Erase is an extension for EspoCRM that brings the built-in **Data Privacy** erasure to the list view, as a mass action.

Out of the box, EspoCRM lets you erase personal data one record at a time (detail view → *View Personal Data* → select fields → *Erase*). This extension offers the same functionality for a whole selection of records, in the same way as *Mass Update*.

### Key Features

- **Native mass action:** A new *Erase personal data* item in the list view mass actions dropdown, right below *Mass Update*.
- **Any entity type:** Available for every entity that has at least one field flagged as personal data (`isPersonalData`).
- **Field selection:** Choose which personal data fields to erase. All of them are selected by default.
- **Clear recap before erasing:** The dialog shows the number of records and the fields that will be erased, then asks for a confirmation, as the operation is irreversible.
- **Built on the EspoCRM core:** The erasure itself is performed by the core Data Privacy service, so the usual behavior is kept (emails, phone numbers, attachments, etc.).
- **Same rules as the core:** Respects the *Data Privacy* role permission and the *edit* access to each record and field.
- **Same execution model as Mass Update:** Small selections are processed immediately. Large selections (above the `massActionIdleCountThreshold` setting) are queued and processed by the cron, with a progress dialog.
- **Optional logging, per entity:** An *Entity Manager* parameter lets you choose, for each entity type, whether a mass erase is logged or not.
- **No personal data in the stream:** Values of personal data fields are never written to the stream *Update* notes. The stream still shows which field was updated.

### How it works

1. In a list view, select the records (or use *Select all*), then open the mass actions dropdown and click **Erase personal data**.
2. Choose the fields to erase. The recap shows how many records and which fields are concerned.
3. Confirm. The data is erased.

### Logging

For each entity type, the parameter **Log mass erase** (*Administration → Entity Manager*) controls the logging. It is enabled by default.

When enabled, a note is added to the stream of every erased record, listing the names of the fields that were erased, never their values. The note is created without sending notifications.

Logging requires the stream to be enabled for the entity type.

### Personal data and the stream

EspoCRM records the previous and new values of *audited* fields in the stream. Without precaution, this would keep a copy of personal data in the history of the record, including the value that has just been erased.

ext-privacy removes the values of personal data fields from the stream *Update* notes. The name of the field is kept, so you can still see that it was modified, without seeing its content.

To keep track of changes to a personal data field, enable the **Audited** option on it in addition to **Personal Data**.

### Good to know

- The erasure is irreversible.
- The stream protection applies to new notes only. Existing stream notes are not modified.
- Only fields flagged as personal data can be erased, as in the EspoCRM core.
- Personal data written in other places (posts, emails, free text in other fields, etc.) is out of scope.

### Compatibility

- EspoCRM >= v10

## License

See the license in `LICENSE` file.
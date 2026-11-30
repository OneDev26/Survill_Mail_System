# Shared inbox interface

The Shared Mailboxes route provides mailbox navigation, searchable conversation records, real message history, and alias-backed replies. Desktop uses three panes; mobile switches between the list and detail view.

## API integration

- `GET /api/shared-mailboxes` returns conversations available through aliases assigned to the authenticated user. Each item includes serialized messages, unread count, and `canReply`.
- `POST /api/shared-mailboxes` creates a contact conversation under an assigned alias.
- `PATCH /api/shared-mailboxes/:id` updates conversation status/access for its owner.
- `POST /api/shared-mailboxes/:id/replies` sends through the shared alias after the backend verifies send-as permission.

Inbound and outbound alias messages automatically create conversation records. Replies use the latest matching message for threading and the normal server mail transport. Users without an alias cannot list or reply to its conversations.

`sharedMailboxDraftsSlice` keeps unsent reply text during the browser session. Internal team comments/chat are separate from email replies and are not implemented by this screen.

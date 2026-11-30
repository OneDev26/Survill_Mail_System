import { useDispatch, useSelector } from "react-redux";
import { Send, Trash2 } from "lucide-react";
import {
  replyDraftChanged,
  replyDraftDiscarded,
} from "../../redux/slice/sharedMailboxDraftsSlice";
import { sharedActions } from "../../redux/thunks/sharedMailboxThunks";

export default function ReplyComposer({ conversation, resource }) {
  const dispatch = useDispatch();
  const key = JSON.stringify([conversation.mailbox, conversation.id]);
  const text = useSelector((state) => state.sharedMailboxDrafts[key] || "");
  const canReply = conversation.canReply !== false;
  async function sendReply() {
    if (
      await resource.run(sharedActions.reply({ id: conversation.id, text }))
    )
      dispatch(replyDraftDiscarded(key));
  }
  return (
    <section className="shared-reply" aria-label="Reply composer">
      <div className="shared-reply-heading">
        <strong>Reply draft</strong>
        <span>To {conversation.conversation || "Contact unavailable"}</span>
      </div>
      <textarea
        aria-label="Shared mailbox reply"
        placeholder="Write a reply draft…"
        value={text}
        maxLength={20000}
        onChange={(event) =>
          dispatch(replyDraftChanged({ key, text: event.target.value }))
        }
      />
      {!canReply && (
        <p id="shared-send-unavailable" className="shared-reply-notice">
          You have read-only access to this shared mailbox.
        </p>
      )}
      {resource.error && (
        <p role="alert" className="shared-reply-notice text-red-600">
          {resource.error}
        </p>
      )}
      <div className="shared-reply-actions">
        <span>{text ? "Draft kept for this conversation" : "No draft"}</span>
        <button
          className="btn-secondary"
          disabled={!text}
          onClick={() => dispatch(replyDraftDiscarded(key))}
        >
          <Trash2 size={15} />
          Discard draft
        </button>
        <button
          className="btn-primary"
          disabled={!text.trim() || !canReply || resource.busy}
          aria-describedby={!canReply ? "shared-send-unavailable" : undefined}
          onClick={sendReply}
        >
          <Send size={15} />
          {resource.busy ? "Sendingâ€¦" : "Send reply"}
        </button>
      </div>
    </section>
  );
}

/*
=================================================
CHAINSAW CLAY
STAFF MESSAGE CENTER
=================================================
*/
 
import {
  api,
  post,
  list,
  el,
  text,
  render,
  heading,
  field,
  wire,
  run
} from "./core.js";
 
let folder = "inbox";
 
/*
=================================================
LOAD MESSAGES
=================================================
*/
 
export async function loadMessages() {
 
  const messages = list(
    await api(
      `/staff/messages?folder=${
        encodeURIComponent(folder)
      }`
    )
  );
 
  render(
    "messageList",
    messages,
    (card, message) => {
 
      heading(
        card,
        message.subject
      );
 
      const person = folder === "sent"
        ? message.recipient_name ||
          message.recipient_id
        : message.sender_name ||
          message.sender_id;
 
      field(
        card,
        folder === "sent" ? "To" : "From",
        person
      );
 
      field(
        card,
        "Message",
        message.body
      );
 
      field(
        card,
        "Date",
        message.created_at
      );
 
    }
  );
 
  return messages;
}
 
/*
=================================================
LOAD RECIPIENTS
=================================================
*/
 
export async function loadRecipients() {
 
  const people = list(
    await api("/staff/message-recipients")
  );
 
  const select = el("messageRecipient");
 
  if (!select) return people;
 
  select.replaceChildren(
    new Option("Select Recipient", "")
  );
 
  people.forEach(person => {
 
    select.add(
      new Option(
        person.name || person.id,
        person.id
      )
    );
 
  });
 
  return people;
}
 
/*
=================================================
SHOW INBOX
=================================================
*/
 
wire(
  "showInbox",
  () => {
 
    folder = "inbox";
 
    run(
      "messageStatus",
      loadMessages
    );
 
  }
);
 
/*
=================================================
SHOW SENT
=================================================
*/
 
wire(
  "showSent",
  () => {
 
    folder = "sent";
 
    run(
      "messageStatus",
      loadMessages
    );
 
  }
);
 
/*
=================================================
REFRESH MESSAGES
=================================================
*/
 
wire(
  "refreshMessages",
  () => run(
    "messageStatus",
    loadMessages
  )
);
 
/*
=================================================
SEND MESSAGE
=================================================
*/
 
el("messageForm")?.addEventListener(
  "submit",
  async event => {
 
    event.preventDefault();
 
    const button = el("sendMessageBtn");
 
    const recipient =
      el("messageRecipient").value;
 
    const subject =
      el("messageSubject").value.trim();
 
    const body =
      el("messageBody").value.trim();
 
    if (!recipient || !subject || !body) {
 
      text(
        "messageStatus",
        "Complete all message fields."
      );
 
      return;
    }
 
    button.disabled = true;
 
    try {
 
      await post(
        "/staff/messages",
        {
          recipient_id: recipient,
          subject,
          body
        }
      );
 
      event.target.reset();
 
      text(
        "messageStatus",
        "Message sent successfully."
      );
 
      if (folder === "sent") {
        await loadMessages();
      }
 
    } catch (error) {
 
      console.error(error);
 
      text(
        "messageStatus",
        error.message
      );
 
    } finally {
 
      button.disabled = false;
 
    }
 
  }
);
 
/*
=================================================
INITIAL LOAD
=================================================
*/
 
run(
  "messageStatus",
  async () => {
 
    await Promise.all([
      loadMessages(),
      loadRecipients()
    ]);
 
  }
);

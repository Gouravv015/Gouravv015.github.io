// The message form (index.html #msg): one dialog, two people. The contact card's "SEND A MESSAGE" button opens it for
// Akhil, the footer credit for Gourav; each goes to that person's own inbox through Web3Forms (a free form-to-email
// service; an access key is tied to the inbox it delivers to, so each person has their own key). Sent with React
// Bits' Slide Commit (slide-commit.js): slide to send, without leaving the site.
import { createSlideCommit } from "./slide-commit.js";

const PEOPLE = {
  akhil: { name: "Akhil", key: "c9a0b7b7-3a5c-4706-8598-b6fdc40c05a5", sub: "It lands straight in his inbox." }, // Web3Forms key for akhilsaurabh65@gmail.com
  gourav: { name: "Gourav", key: "b1ce3eb0-ec09-4efe-8af1-b70d4a6ce781", sub: "Designer & developer of this site. It lands straight in his inbox." }, // Web3Forms key for gouravv.a0910@gmail.com
};

const dlg = document.getElementById("msg");
if (dlg) {
  const form = dlg.querySelector("form"), status = dlg.querySelector(".msg__status");
  const title = dlg.querySelector(".msg__title"), sub = dlg.querySelector(".msg__sub");
  let who = PEOPLE.akhil;
  const say = (text, kind = "") => { status.textContent = text; status.className = "msg__status" + (kind ? " is-" + kind : ""); };

  const slider = createSlideCommit(dlg.querySelector(".msg__slide"), {
    label: "Slide to send", doneLabel: "Sent", errorLabel: "Couldn't send",
    onConfirm() {
      if (!form.reportValidity()) { say("Please fill in all three.", "err"); return Promise.reject(new Error("invalid")); }
      const data = Object.fromEntries(new FormData(form));
      if (data.botcheck) return Promise.resolve(); // a bot ticked the hidden box: pretend it went
      if (!who.key) { say("Sending isn't set up yet.", "err"); return Promise.reject(new Error("no key")); }
      say("");
      return fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: who.key, subject: `Portfolio message from ${data.name}`, from_name: "Akhil's portfolio", name: data.name, email: data.email, message: data.message }),
      }).then(async (res) => {
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.success) { say("Couldn't send. Please try again in a moment.", "err"); throw new Error(out.message || res.status); }
      });
    },
    onDone() { form.reset(); say(`${who.name} will get back to you.`, "ok"); },
  });

  // window.openMessage("akhil" | "gourav"): used by contact.js (the card's button) and the footer credit below
  window.openMessage = (person) => {
    who = PEOPLE[person] || PEOPLE.akhil;
    title.textContent = `Message ${who.name}`; sub.textContent = who.sub;
    say(""); slider.reset();
    window.lenis?.stop();
    dlg.showModal();
  };
  dlg.addEventListener("close", () => window.lenis?.start());
  dlg.querySelector(".msg__x").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // click outside the panel
  form.addEventListener("submit", (e) => e.preventDefault()); // Enter in a field doesn't send: the slider does
  document.querySelector(".credit__who")?.addEventListener("click", () => window.openMessage("gourav"));
}

import { useState } from "react";
import { field } from "./ServicePage";

export default function Contact() {
  const [notice, setNotice] = useState("");
  const submit = (e) => {
    e.preventDefault();
    setNotice("Your message was not sent: the contact service isn't connected yet.");
  };
  return (
    <form onSubmit={submit} className="page max-w-xl">
      <h1 className="text-3xl font-extrabold">Contact us</h1>
      <input aria-label="Name" placeholder="Name" required className={field} />
      <input aria-label="Email" type="email" placeholder="Email" required className={field} />
      <textarea aria-label="Message" placeholder="How can we help?" required rows="5" className={`${field} h-auto py-3`} />
      <button className="btn">Send message</button>
      {notice && <p role="status" className="rounded-lg bg-amber-100 p-3 text-sm">{notice}</p>}
    </form>
  );
}

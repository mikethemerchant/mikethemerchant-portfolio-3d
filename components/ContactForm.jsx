"use client";

import { useState } from "react";
import emailjs from "@emailjs/browser";

// EmailJS public key: meant to be public. Lock it to the site's domains in the EmailJS dashboard.
const SERVICE_ID = "service_a97ptjg";
const TEMPLATE_ID = "template_evt2k0t";
const PUBLIC_KEY = "kbZPPPwVwsHiC-nBM";

const field =
  "w-full bg-white/[0.04] border border-white/15 px-4 py-3 text-white placeholder:text-white/35 focus:outline-none focus:border-signal";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus("sending");
    try {
      await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
        {
          from_name: form.name,
          from_email: form.email,
          message: form.message,
          to_name: "Mike",
          to_email: "mikethemerchant@gmail.com",
        },
        { publicKey: PUBLIC_KEY }
      );
      setStatus("sent");
      setForm({ name: "", email: "", message: "" });
    } catch {
      setStatus("error");
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-xs font-semibold tracking-[0.18em] uppercase text-white/60">
        Name
        <input required name="name" value={form.name} onChange={onChange} className={field} placeholder="Your name" />
      </label>
      <label className="flex flex-col gap-2 text-xs font-semibold tracking-[0.18em] uppercase text-white/60">
        Email
        <input required type="email" name="email" value={form.email} onChange={onChange} className={field} placeholder="you@company.com" />
      </label>
      <label className="flex flex-col gap-2 text-xs font-semibold tracking-[0.18em] uppercase text-white/60">
        Message
        <textarea required rows={5} name="message" value={form.message} onChange={onChange} className={field} placeholder="What are you working on?" />
      </label>
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={status === "sending"}
          className="btn bg-signal text-white hover:bg-[#e2563a] disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : "Send"}
        </button>
        <p role="status" className="text-xs font-semibold tracking-[0.18em] uppercase text-white/60">
          {status === "sent" && "Thanks. I'll get back to you."}
          {status === "error" && "That didn't go through. Try LinkedIn instead."}
        </p>
      </div>
    </form>
  );
}

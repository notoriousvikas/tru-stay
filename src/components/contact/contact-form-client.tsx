"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { StyledSelect } from "@/components/ui/select";
import { toast } from "sonner";

const TOPICS = [
  { value: "general", label: "General Inquiry" },
  { value: "renter_help", label: "Renter Support" },
  { value: "owner_listing", label: "Owner Listings & Ads" },
  { value: "payments", label: "Rent Payments & Wallet" },
  { value: "partnership", label: "Campus / Corporate Partnership" },
  { value: "feedback", label: "Product Feedback" },
];

export function ContactFormClient() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("general");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not send message. Please check your details.");
        return;
      }
      setSubmittedRef(data.referenceNo || "RECEIVED");
      toast.success(data.message || "Message sent!");
      setName("");
      setEmail("");
      setMessage("");
      setTopic("general");
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedRef) {
    return (
      <Card className="p-8 sm:p-10 text-center space-y-4 rounded-[28px] border-[#c8dacd] bg-white">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ecfdf3] text-[#166534]">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-display text-2xl font-extrabold text-[#102c26]">Message received!</h3>
          <p className="text-sm text-[#5c665f] max-w-md mx-auto">
            Our Bengaluru team has logged your message under reference{" "}
            <span className="font-mono font-bold text-[#102c26]">{submittedRef}</span>.
          </p>
        </div>
        <Button variant="lime" size="sm" className="rounded-full" onClick={() => setSubmittedRef(null)}>
          Send Another Message
        </Button>
      </Card>
    );
  }

  return (
    <Card className="p-6 sm:p-8 rounded-[28px] border-[#dfd8c7] bg-white shadow-[0_8px_28px_rgba(16,44,38,0.06)]">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="contact-name">Full Name</Label>
            <Input
              id="contact-name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-email">Email Address</Label>
            <Input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact-topic">Topic</Label>
          <StyledSelect
            id="contact-topic"
            value={topic}
            onValueChange={setTopic}
            options={TOPICS}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="contact-message">Message</Label>
          <textarea
            id="contact-message"
            required
            minLength={10}
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us how we can help — include a property name or receipt ID if relevant..."
            className="w-full rounded-2xl border border-[#dfd8c7] bg-white px-3.5 py-2.5 text-sm text-[#102c26] focus:outline-none focus:ring-2 focus:ring-[#102c26]/20"
          />
        </div>

        <Button type="submit" variant="lime" size="lg" className="w-full rounded-full" disabled={submitting}>
          <Send className="h-4 w-4" />
          {submitting ? "Sending message…" : "Send Message"}
        </Button>
      </form>
    </Card>
  );
}

import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { BUSINESS_INFO } from '../data/businessConfig';
import { resolveApiUrl } from '../services/backendConfig';

type SubmitState =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'sent'; message: string }
  | { status: 'static-draft'; message: string; mailtoHref: string }
  | { status: 'error'; message: string };

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitState, setSubmitState] = useState<SubmitState>({ status: 'idle' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanSubject = subject.trim() || 'Website Customer Enquiry';
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setSubmitState({ status: 'error', message: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setSubmitState({ status: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    if (cleanMessage.length < 10) {
      setSubmitState({
        status: 'error',
        message: 'Please enter a message of at least 10 characters.',
      });
      return;
    }

    const mailtoBody = encodeURIComponent(
      `Name: ${cleanName}\nEmail: ${cleanEmail}\nPhone: ${cleanPhone || 'Not provided'}\n\nMessage:\n${cleanMessage}`
    );
    const mailtoHref = `mailto:${BUSINESS_INFO.email}?subject=${encodeURIComponent(
      `[Bikaner House] ${cleanSubject}`
    )}&body=${mailtoBody}`;

    setSubmitState({ status: 'submitting' });

    try {
      const response = await fetch(resolveApiUrl('/api/support-enquiry'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          subject: cleanSubject,
          message: cleanMessage,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setSubmitState({
          status: 'static-draft',
          message:
            'Your enquiry has been validated, but automated server email delivery is not active on this static host. Click below to open your pre-filled email to Bikaner House directly.',
          mailtoHref,
        });
        return;
      }

      const data = (await response.json()) as {
        ok?: boolean;
        delivered?: boolean;
        message?: string;
        error?: string;
      };

      if (response.ok && data.delivered) {
        setSubmitState({
          status: 'sent',
          message:
            data.message ||
            `Your message has been sent to ${BUSINESS_INFO.email}. Our team will respond shortly.`,
        });
        setName('');
        setEmail('');
        setPhone('');
        setSubject('');
        setMessage('');
      } else if (response.ok) {
        setSubmitState({
          status: 'static-draft',
          message:
            data.message ||
            `Enquiry validated, but live outbound SMTP delivery is not yet configured on this server. Click below to send directly to ${BUSINESS_INFO.email}.`,
          mailtoHref,
        });
      } else {
        setSubmitState({
          status: 'error',
          message: data.error || 'Please check your details and try again.',
        });
      }
    } catch {
      setSubmitState({
        status: 'static-draft',
        message:
          'Automated email backend is not connected on this deployment. Your message is validated — click below to send it via your email app directly to bikanerhouseagt@gmail.com.',
        mailtoHref,
      });
    }
  };

  return (
    <div
      data-testid="contact-page"
      className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
    >
      <div className="border-b border-neutral-200 pb-5 dark:border-neutral-800">
        <h1 className="font-display text-2xl font-extrabold text-[#171717] dark:text-white sm:text-3xl">
          Contact {BUSINESS_INFO.name}
        </h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          Have a question about products, Agartala home delivery, store pickup, or Bikaner Rewards?
          Reach out to us directly.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Store Contact Card */}
        <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#17171A] lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-[#171717] dark:text-white">
            Store Information
          </h2>

          <ul className="space-y-4 text-xs text-neutral-600 dark:text-neutral-300">
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#BD2938]" />
              <div>
                <div className="font-bold text-[#171717] dark:text-white">Store Address</div>
                <p className="mt-0.5 leading-relaxed">{BUSINESS_INFO.address}</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#BD2938]" />
              <div>
                <div className="font-bold text-[#171717] dark:text-white">Opening Hours</div>
                <p className="mt-0.5">Monday – Sunday: 9 AM – 11 PM</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#BD2938]" />
              <div>
                <div className="font-bold text-[#171717] dark:text-white">Phone &amp; WhatsApp</div>
                <a
                  href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
                  className="mt-0.5 inline-block font-semibold text-[#BD2938] hover:underline dark:text-[#F87171]"
                >
                  {BUSINESS_INFO.phone}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#BD2938]" />
              <div>
                <div className="font-bold text-[#171717] dark:text-white">Official Email</div>
                <a
                  href={`mailto:${BUSINESS_INFO.email}`}
                  className="mt-0.5 inline-block font-semibold text-[#BD2938] hover:underline dark:text-[#F87171]"
                >
                  {BUSINESS_INFO.email}
                </a>
              </div>
            </li>
          </ul>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <a
              href={BUSINESS_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#BD2938] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#9D1F2C]"
            >
              <MapPin className="h-3.5 w-3.5" />
              Get Directions
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={BUSINESS_INFO.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-4 py-2 text-xs font-semibold text-[#171717] transition hover:border-[#BD2938] hover:text-[#BD2938] dark:border-neutral-700 dark:text-neutral-200"
            >
              <Instagram className="h-3.5 w-3.5 text-[#BD2938]" />
              Instagram
            </a>
          </div>
        </section>

        {/* Validated Contact Form */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#17171A] lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-[#171717] dark:text-white">
            Send Us a Message
          </h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Enquiries are addressed to <strong>{BUSINESS_INFO.email}</strong>.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-phone"
                  className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Phone Number (Optional)
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Product enquiry, delivery, rewards..."
                  className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
              >
                Message *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your question or request..."
                className="mt-1 w-full rounded-lg border border-neutral-300 bg-neutral-50 px-3 py-2 text-xs text-[#171717] focus:border-[#BD2938] focus:bg-white focus:outline-none dark:border-neutral-700 dark:bg-[#121215] dark:text-white"
              />
            </div>

            {submitState.status === 'error' && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
              >
                {submitState.message}
              </div>
            )}

            {submitState.status === 'sent' && (
              <div
                data-testid="contact-sent-confirmation"
                className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitState.message}</span>
              </div>
            )}

            {submitState.status === 'static-draft' && (
              <div
                data-testid="contact-static-draft-notice"
                className="space-y-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <p>{submitState.message}</p>
                <a
                  href={submitState.mailtoHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#BD2938] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#9D1F2C]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Open Email Draft to {BUSINESS_INFO.email}
                </a>
              </div>
            )}

            <button
              type="submit"
              data-testid="contact-submit-button"
              disabled={submitState.status === 'submitting'}
              className="inline-flex items-center gap-2 rounded-xl bg-[#BD2938] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#9D1F2C] disabled:opacity-50 sm:text-sm"
            >
              {submitState.status === 'submitting' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {submitState.status === 'submitting' ? 'Sending...' : 'Submit Enquiry'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

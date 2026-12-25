import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { SponsorSupportPanel } from '../components/SponsorSupportPanel';
import {
  Mail,
  Calendar,
  Github,
  Linkedin,
  Send,
  CheckCircle2,
  ExternalLink,
  Phone,
  MessageCircle,
  Globe,
  AlertCircle,
  Award,
  ShieldCheck,
} from 'lucide-react';

interface OwnerProfileResponse {
  slug: string;
  profileUrl: string;
  displayName: string;
  fullName: string;
  role: string;
  location: string;
  avatarUrl: string;
  bio: string;
  email: string;
  phone: string;
  whatsapp: string;
  calendlyUrl: string;
  contactFormUrl?: string;
  verifiedAccounts: { serviceLabel: string; shortname: string; url: string; display: string }[];
  source: string;
  syncedAt: string;
}

export const AboutContactPage: React.FC = () => {
  const { settings, showToast, t } = useApp();

  const [profile, setProfile] = useState<OwnerProfileResponse | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submittedEmailSent, setSubmittedEmailSent] = useState<boolean | null>(null);
  const [submittedEmailStatus, setSubmittedEmailStatus] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const contactIdemKeyRef = useRef<string>(
    `INQKEY_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
  );

  useEffect(() => {
    fetch('/api/owner/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setProfile(data);
      })
      .catch(() => {});
  }, []);

  const validateForm = (): boolean => {
    const errors: { name?: string; email?: string; message?: string } = {};
    if (name.trim().length < 2) {
      errors.name = 'Enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address so we can reply.';
    }
    if (message.trim().length < 10) {
      errors.message = 'Describe your request in at least 10 characters.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          idempotencyKey: contactIdemKeyRef.current,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || 'Could not dispatch message.');
        showToast('Delivery Error', data.error || 'Could not dispatch message.', 'error');
        return;
      }
      const emailSent = Boolean(data.emailSent);
      setSubmittedId(data.inquiryId || 'LOGGED');
      setSubmittedEmailSent(emailSent);
      setSubmittedEmailStatus(data.emailStatus || (emailSent ? 'sent' : 'pending_mailer_config'));
      showToast(
        emailSent ? 'Message Sent' : 'Inquiry Saved',
        emailSent
          ? `Inquiry ${data.inquiryId || ''} saved and email notice sent to owner.`
          : `Inquiry ${data.inquiryId || ''} saved in the owner queue for review (email notice pending mailer configuration).`,
        'success'
      );
    } catch (err: any) {
      setSubmitError(err?.message || 'Network error while contacting server.');
      showToast('Network Error', err?.message || 'Could not reach server.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const avatarUrl =
    profile?.avatarUrl ||
    settings.avatarUrl ||
    'https://1.gravatar.com/avatar/79cb903b47ada0af52e9962551bab25e563cc0a515939789f348aaa0ca135946?size=256';
  const ownerEmail = profile?.email || settings.ownerEmail;
  const ownerPhone = profile?.phone || settings.phoneNumber || '+8809611056361';
  const ownerWhatsapp = profile?.whatsapp || settings.whatsappNumber;
  const gravatarUrl = profile?.profileUrl || settings.gravatarUrl || 'https://gravatar.com/mrxshahin';
  const calendlyUrl = profile?.calendlyUrl || settings.calendlyUrl;
  const verifiedAccounts = profile?.verifiedAccounts || [
    { serviceLabel: 'GitHub', shortname: 'github', url: settings.githubUrl, display: '@mrmahbubur' },
    { serviceLabel: 'LinkedIn', shortname: 'linkedin', url: settings.linkedinUrl, display: '@mrmahbubur' },
    { serviceLabel: 'X', shortname: 'twitter', url: settings.xUrl || 'https://x.com/Mrshahinx', display: '@Mrshahinx' },
    { serviceLabel: 'Bluesky', shortname: 'bluesky', url: settings.blueskyUrl || 'https://bsky.app/profile/mrxshahin.bsky.social', display: '@mrxshahin.bsky.social' },
    { serviceLabel: 'WordPress', shortname: 'wordpress', url: settings.wordpressUrl || 'https://mrxshahin.wordpress.com', display: 'mrxshahin.wordpress.com' },
  ];

  return (
    <div className="mrs-container py-10 sm:py-14 space-y-10">
      {/* Header */}
      <header className="space-y-2.5 max-w-2xl">
        <span className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF] block">
          Verified Owner Identity · Gravatar Profile Synced
        </span>
        <h1 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-[#0F172A] dark:text-[#E8EEF7]">
          About M R S & Direct Operations Desk
        </h1>
        <p className="text-base text-[#475569] dark:text-[#9AA7BD]">
          Practical remote IT support, WordPress & Blogger management, technical writing since 2018, AI workflows, and owner-verified service delivery.
        </p>
      </header>

      {/* Service Standards Strip */}
      <section aria-label="Service standards" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="mrs-card p-5 space-y-1.5">
          <div className="flex items-center gap-2 font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
            <ShieldCheck className="w-5 h-5 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
            <span>Owner-verified delivery</span>
          </div>
          <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
            Every deliverable passes quality checks and two revision rounds before release.
          </p>
        </div>
        <div className="mrs-card p-5 space-y-1.5">
          <div className="flex items-center gap-2 font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
            <Award className="w-5 h-5 text-[#15803D] dark:text-[#34D399] shrink-0" aria-hidden="true" />
            <span>Technical writer since 2018</span>
          </div>
          <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
            Certified in Computer Systems (360-hour intensive training) with clear SOP workflows.
          </p>
        </div>
        <div className="mrs-card p-5 space-y-1.5">
          <div className="flex items-center gap-2 font-heading font-bold text-base text-[#0F172A] dark:text-[#E8EEF7]">
            <Calendar className="w-5 h-5 text-[#6D4AE8] dark:text-[#A78BFA] shrink-0" aria-hidden="true" />
            <span>Transparent SLAs</span>
          </div>
          <p className="text-sm text-[#475569] dark:text-[#9AA7BD]">
            2–4 hour direct inquiry response window with isolated Client ID portal tracking.
          </p>
        </div>
      </section>

      {/* Profile & Contact Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Owner Story & Direct Channels */}
        <div className="lg:col-span-5 mrs-card p-6 space-y-5">
          <div className="flex items-start gap-4">
            <img
              src={avatarUrl}
              alt="Md. Mahbubur Rahman (M R S) Gravatar"
              className="w-16 h-16 rounded-[14px] border border-[#E2E8F0] dark:border-[#1F2A3D] object-cover shrink-0 bg-[#EEF2F6] dark:bg-[#172033]"
            />
            <div>
              <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
                {profile?.fullName || 'Md. Mahbubur Rahman'}
              </h2>
              <p className="text-sm font-medium text-[#0E7C86] dark:text-[#2CC4CF]">
                {profile?.displayName || 'M R S'} · Principal Coordinator
              </p>
              <p className="text-xs text-[#475569] dark:text-[#9AA7BD] mt-1">
                {profile?.location || 'Dhaka, Bangladesh · Global Remote Operations'}
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9AA7BD]">
            {profile?.bio ||
              'Specializing in Remote IT Support, Virtual Assistance & Admin Support, WordPress/Blogger Management, Technical Writing & Documentation (since 2018), Online Research, and AI Tools & Productivity.'}
          </p>

          {/* Direct Contact Channels */}
          <div className="space-y-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#1F2A3D] text-sm">
            <a
              href={`mailto:${ownerEmail}`}
              className="flex items-center gap-3 p-3 min-h-[48px] rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/70 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-[#0F172A] dark:text-[#E8EEF7] transition-colors"
            >
              <Mail className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
              <span className="truncate">{ownerEmail}</span>
            </a>

            <a
              href={`tel:${ownerPhone}`}
              className="flex items-center gap-3 p-3 min-h-[48px] rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/70 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-[#0F172A] dark:text-[#E8EEF7] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
              <span>Office Phone: {ownerPhone}</span>
            </a>

            <a
              href={`https://wa.me/${ownerWhatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3 min-h-[48px] rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/70 hover:border-[#15803D] dark:hover:border-[#34D399] text-[#0F172A] dark:text-[#E8EEF7] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#15803D] dark:text-[#34D399] shrink-0" aria-hidden="true" />
              <span className="truncate">WhatsApp & bKash: {ownerWhatsapp} · Nagad: 01792322734</span>
              <ExternalLink className="w-3.5 h-3.5 ml-auto text-[#475569] dark:text-[#9AA7BD] shrink-0" aria-hidden="true" />
            </a>

            <a
              href={calendlyUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3 min-h-[48px] rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/70 hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-[#0F172A] dark:text-[#E8EEF7] transition-colors"
            >
              <Calendar className="w-4 h-4 text-[#0E7C86] dark:text-[#2CC4CF] shrink-0" aria-hidden="true" />
              <span>Book Consultation (Calendly)</span>
              <ExternalLink className="w-3.5 h-3.5 ml-auto text-[#475569] dark:text-[#9AA7BD] shrink-0" aria-hidden="true" />
            </a>

            <a
              href={gravatarUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3 min-h-[48px] rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033]/70 hover:border-[#6D4AE8] dark:hover:border-[#A78BFA] text-[#0F172A] dark:text-[#E8EEF7] transition-colors"
            >
              <Globe className="w-4 h-4 text-[#6D4AE8] dark:text-[#A78BFA] shrink-0" aria-hidden="true" />
              <span>Gravatar Verified Hub (mrxshahin)</span>
              <ExternalLink className="w-3.5 h-3.5 ml-auto text-[#475569] dark:text-[#9AA7BD] shrink-0" aria-hidden="true" />
            </a>
          </div>

          {/* Verified Accounts */}
          <div className="pt-2 space-y-2">
            <span className="text-xs font-semibold text-[#475569] dark:text-[#9AA7BD] block">
              Verified profiles
            </span>
            <div className="flex flex-wrap gap-2">
              {verifiedAccounts.map((acc) => (
                <a
                  key={acc.url}
                  href={acc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[36px] px-3 py-1.5 rounded-[10px] border border-[#E2E8F0] dark:border-[#1F2A3D] bg-[#EEF2F6]/60 dark:bg-[#172033] hover:border-[#0E7C86] dark:hover:border-[#2CC4CF] text-xs font-medium text-[#0F172A] dark:text-[#E8EEF7] inline-flex items-center gap-1.5 transition-colors"
                >
                  {acc.shortname === 'github' && <Github className="w-3.5 h-3.5" aria-hidden="true" />}
                  {acc.shortname === 'linkedin' && <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{acc.serviceLabel}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Validated Direct Contact Form */}
        <div className="lg:col-span-7 mrs-card p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-heading font-bold text-xl text-[#0F172A] dark:text-[#E8EEF7]">
              Send Direct Message to Owner Desk
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#9AA7BD] mt-1">
              Logged directly to the server inquiry queue for {ownerEmail}. Average response: 2–4 hours.
            </p>
          </div>

          {submitError && (
            <div role="alert" className="p-3.5 rounded-[12px] bg-[#B91C1C]/10 dark:bg-[#FB7185]/10 border border-[#B91C1C]/30 dark:border-[#FB7185]/35 text-[#B91C1C] dark:text-[#FB7185] text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          {submittedId ? (
            <div className="p-6 rounded-[12px] border border-[#15803D]/35 dark:border-[#34D399]/35 bg-[#15803D]/10 dark:bg-[#34D399]/10 text-sm space-y-3 text-center">
              <CheckCircle2 className="w-8 h-8 text-[#15803D] dark:text-[#34D399] mx-auto" aria-hidden="true" />
              <h3 className="font-heading font-bold text-lg text-[#0F172A] dark:text-[#E8EEF7]">
                Inquiry Logged ({submittedId})
              </h3>
              <p className="text-[#475569] dark:text-[#E8EEF7]/90">
                {submittedEmailSent
                  ? <>Thank you, {name}. Your inquiry has been saved and an email notice has been sent to <strong>{ownerEmail}</strong>.</>
                  : <>Thank you, {name}. Your inquiry has been saved in the server queue for <strong>{ownerEmail}</strong>. An automated email notice is currently pending mailer delivery ({submittedEmailStatus || 'queued'}), so your message will be reviewed directly in the operations queue.</>}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  setSubmittedEmailSent(null);
                  setSubmittedEmailStatus(null);
                  setMessage('');
                  setFieldErrors({});
                  contactIdemKeyRef.current = `INQKEY_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
                }}
                className="mrs-btn px-5 bg-[#FFFFFF] dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1F2A3D] text-sm font-semibold"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="contact-name" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] mb-1.5">
                  Your Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="e.g. Alex Henderson"
                  className={`mrs-control w-full min-h-[48px] px-3.5 py-2.5 text-sm border bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] ${
                    fieldErrors.name ? 'border-[#B91C1C] dark:border-[#FB7185]' : 'border-[#E2E8F0] dark:border-[#1F2A3D]'
                  }`}
                />
                {fieldErrors.name && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FB7185] mt-1">{fieldErrors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] mb-1.5">
                  Your Email Address *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="e.g. alex@example.com"
                  className={`mrs-control w-full min-h-[48px] px-3.5 py-2.5 text-sm border bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] ${
                    fieldErrors.email ? 'border-[#B91C1C] dark:border-[#FB7185]' : 'border-[#E2E8F0] dark:border-[#1F2A3D]'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FB7185] mt-1">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="contact-msg" className="block text-sm font-medium text-[#0F172A] dark:text-[#E8EEF7] mb-1.5">
                  Message / Consultation Scope *
                </label>
                <textarea
                  id="contact-msg"
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (fieldErrors.message) setFieldErrors((p) => ({ ...p, message: undefined }));
                  }}
                  placeholder="Describe your project, custom SLA agreement, or partnership inquiry..."
                  className={`mrs-control w-full p-3.5 text-sm border bg-[#EEF2F6]/60 dark:bg-[#172033] text-[#0F172A] dark:text-[#E8EEF7] ${
                    fieldErrors.message ? 'border-[#B91C1C] dark:border-[#FB7185]' : 'border-[#E2E8F0] dark:border-[#1F2A3D]'
                  }`}
                />
                {fieldErrors.message && (
                  <p className="text-xs text-[#B91C1C] dark:text-[#FB7185] mt-1">{fieldErrors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mrs-btn-primary w-full px-6 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Dispatching...' : `Send Direct Message to ${ownerEmail}`}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Sponsored Community Support Panel */}
      <SponsorSupportPanel
        placement="about"
        title={t.sponsors.aboutTitle}
        subtitle={t.sponsors.aboutSubtitle}
      />
    </div>
  );
};

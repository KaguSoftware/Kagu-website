"use client";

/*
  Contact form — Name, Email, Message. Inserts into `contact_requests`
  (anon key, insert-only RLS: never chain .select()). No mailto draft; on an
  insert error a calm inline note offers email / WhatsApp instead.
*/

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { frame, rule } from "@/components/ascii/asciiArt";
import { SiteSelect } from "./SiteSelect";
import "./contact-form.css";

type Stage = "default" | "submitting" | "success" | "error";
type Errors = { name?: string; email?: string; message?: string };

/* Project types. The English value is what gets stored with the request;
   the visible label comes from messages (contactForm.types.<key>). */
const TYPES = [
  { key: "app", value: "App" },
  { key: "platform", value: "Platform" },
  { key: "hosting", value: "Hosting" },
  { key: "ai", value: "AI" },
  { key: "notSure", value: "Not sure" },
] as const;

const SENT_ART = frame(["message sent", rule(24, ".:")], { pad: 3 });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm({
  email,
  whatsapp,
  topic,
}: {
  email: string;
  whatsapp: string | null;
  topic?: string;
}) {
  const t = useTranslations("contactForm");
  const typeLabels = TYPES.map((x) => t(`types.${x.key}`));
  const [stage, setStage] = useState<Stage>("default");
  const [errors, setErrors] = useState<Errors>({});
  const [type, setType] = useState<string | null>(null);
  const source = topic === "marketing" ? "start-marketing" : "contact";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (stage === "submitting" || stage === "success") return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const senderEmail = String(data.get("email") || "").trim();
    const message = String(data.get("message") || "").trim();
    const honeypot = String(data.get("website") || "").trim();

    const next: Errors = {};
    if (!name) next.name = t("errors.name");
    if (!EMAIL_RE.test(senderEmail)) next.email = t("errors.email");
    if (!message) next.message = t("errors.message");
    setErrors(next);
    if (Object.keys(next).length) {
      const first = (["name", "email", "message"] as const).find((k) => next[k]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    if (honeypot) {
      // Bot: pretend success, store nothing.
      setStage("success");
      return;
    }

    // store the English type, whatever language the visitor picked it in
    const typeValue = type ? TYPES[typeLabels.indexOf(type)]?.value ?? type : null;

    setStage("submitting");
    try {
      const supabase = createClient();
      const { error } = await supabase.from("contact_requests").insert({
        name,
        email: senderEmail,
        company: null,
        message: typeValue ? `Type: ${typeValue}\n\n${message}` : message,
        source,
      });
      if (error) {
        console.warn("contact_requests insert failed:", error.message);
        setStage("error");
        return;
      }
      setStage("success");
    } catch (err) {
      console.warn("contact_requests insert threw:", err);
      setStage("error");
    }
  }

  const done = stage === "success";
  const busy = stage === "submitting";

  return (
    <div className={`cf glass${done ? " cf--done" : ""}`}>
      <h2 className="cf__title">
        {topic === "marketing" ? t("titleMarketing") : t("title")}
      </h2>
      <form
        className="cf__form"
        onSubmit={onSubmit}
        noValidate
        aria-busy={busy}
        aria-hidden={done}
        inert={done}
      >
        <div className="cf__field">
          <span className="cf__label" id="cf-type-l">
            {t("typeLabel")}
          </span>
          <SiteSelect
            options={typeLabels}
            value={type}
            onChange={setType}
            labelledBy="cf-type-l"
            placeholder={t("typePlaceholder")}
          />
        </div>
        <Field id="cf-name" name="name" label={t("name")} autoComplete="name" error={errors.name} />
        <Field
          id="cf-email"
          name="email"
          label={t("email")}
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email}
        />
        <Field id="cf-message" name="message" label={t("message")} multiline error={errors.message} />

        <div className="cf__hp" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="cf__actions">
          <button type="submit" className="site-btn cf__send" disabled={busy}>
            <span>{busy ? t("sending") : t("send")}</span>
            <svg className="dir-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
          <p className="cf__note">{t("note")}</p>
        </div>
        <p className="cf__fail" role="status" aria-live="polite">
          {stage === "error" ? (
            <>
              {t("failed")} <a href={`mailto:${email}`}>{t("emailInstead")}</a>
              {whatsapp ? (
                <>
                  {" "}
                  <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </>
              ) : null}
            </>
          ) : null}
        </p>
      </form>

      <div className="cf__done" role="status" aria-live="polite" aria-hidden={!done}>
        <pre className="cf__ascii" aria-hidden="true">{SENT_ART}</pre>
        {done ? (
          <>
            <p className="cf__thanks">{t("thanks")}</p>
            <p className="cf__soon">{t("soon")}</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Field({
  id,
  name,
  label,
  type = "text",
  multiline,
  autoComplete,
  inputMode,
  error,
}: {
  id: string;
  name: string;
  label: string;
  type?: string;
  multiline?: boolean;
  autoComplete?: string;
  inputMode?: "email";
  error?: string;
}) {
  const errId = `${id}-err`;
  const common = {
    id,
    name,
    className: "cf__input",
    autoComplete,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": errId,
  } as const;
  return (
    <div className="cf__field">
      <label htmlFor={id} className="cf__label">
        {label}
      </label>
      {multiline ? (
        <textarea {...common} rows={4} />
      ) : (
        <input {...common} type={type} inputMode={inputMode} dir={type === "email" ? "ltr" : undefined} />
      )}
      <span id={errId} className="cf__err">
        {error ?? ""}
      </span>
    </div>
  );
}

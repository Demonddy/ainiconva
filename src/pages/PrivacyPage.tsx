import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { LegalLinks } from "../components/LegalLinks";

const EFFECTIVE = "August 19, 2026";

const sections = [
  { id: "who-we-are", title: "1. Who we are" },
  { id: "promise", title: "2. What we will not do" },
  { id: "collect", title: "3. Information we collect" },
  { id: "use", title: "4. How we use information" },
  { id: "encryption", title: "5. Encryption and access" },
  { id: "sharing", title: "6. When we share information" },
  { id: "storage", title: "7. Cookies and local storage" },
  { id: "retention", title: "8. Retention" },
  { id: "transfers", title: "9. International processing" },
  { id: "rights", title: "10. Your choices and rights" },
  { id: "children", title: "11. Children" },
  { id: "security", title: "12. Security" },
  { id: "changes", title: "13. Changes" },
  { id: "contact", title: "14. Contact" },
] as const;

export function PrivacyPage() {
  const { user } = useAuth();
  const backTo = user ? "/library" : "/";

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col overflow-y-auto px-4 py-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        <Link className="glass inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm" to={backTo}>
          <ArrowLeft className="h-4 w-4" />
          {user ? "Back to library" : "Back home"}
        </Link>
        <span className="text-sm font-semibold tracking-tight">Ainiconva</span>
      </header>

      <article className="glass space-y-8 rounded-[32px] p-6 sm:p-8">
        <header>
          <p className="text-xs uppercase tracking-[0.16em] text-white/50">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Privacy Policy</h1>
          <p className="mt-3 text-sm text-white/60">
            Effective {EFFECTIVE} · Last updated {EFFECTIVE}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            Ainiconva exists so you can keep AI conversations under your control: store them in an
            encrypted cloud library, export them, share them on purpose, and continue them in the
            model you choose. This policy explains what we collect, why, and how you can act on it.
            It describes the service as it works today.
          </p>
        </header>

        <nav aria-label="Contents" className="rounded-2xl bg-white/6 px-4 py-3">
          <p className="mb-2 text-xs uppercase tracking-[0.14em] text-white/45">Contents</p>
          <ol className="grid gap-1 text-sm text-white/70 sm:grid-cols-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a className="hover:text-white" href={`#${section.id}`}>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <Section id="who-we-are" title="1. Who we are">
          <p>
            Ainiconva (“we”, “us”, “our”) operates the Ainiconva websites, APIs, and Model Context
            Protocol (MCP) tools (the “Service”). Ainiconva is an independent software service. This
            policy applies when you create an account, store sessions, connect an AI client, open a
            share link, donate, or otherwise use the Service.
          </p>
          <p>
            If you use Ainiconva inside Cursor, Claude, or another client, that client has its own
            privacy policy. This document covers only Ainiconva.
          </p>
        </Section>

        <Section id="promise" title="2. What we will not do">
          <p>These commitments match how the product is built:</p>
          <ul>
            <li>We do not sell your personal information, and we do not share it for advertising.</li>
            <li>We do not use your conversation transcripts to train our own models. Ainiconva is a library, not a model provider.</li>
            <li>We do not run third-party advertising networks, marketing pixels, or cross-site trackers on the Service.</li>
            <li>We do not require a credit card. Optional donations are sent by you on public blockchains; we do not collect card numbers in the app.</li>
          </ul>
        </Section>

        <Section id="collect" title="3. Information we collect">
          <h3>Account</h3>
          <p>
            When you register, we collect your email address and a password. Passwords are handled by
            our authentication provider (Supabase Auth) and are stored hashed, not in plaintext. We
            send a confirmation email so you can activate the account.
          </p>
          <p>
            If you fill in a profile, we store the details you choose: display name, headline, about
            text, organization, preferred AI client, and default model name. These fields are
            optional except display name.
          </p>

          <h3>Sessions and messages</h3>
          <p>To run the library we store:</p>
          <ul>
            <li>Session titles, slugs, status (for example kept or active), source platform and model names, summaries, parent/merge links, and timestamps</li>
            <li>Message role, sequence, optional model label, timestamps, and message content</li>
            <li>Whether you marked a session as kept</li>
          </ul>
          <p>
            Message bodies and session summaries are encrypted at rest before they are written to
            the database. See <a href="#encryption">Encryption and access</a>.
          </p>

          <h3>Access tokens</h3>
          <p>
            If you create an MCP token, we store its name, a short prefix, creation time, last-used
            time, and a hash of the secret. The full token is shown once at creation. We do not
            store the raw token after that.
          </p>

          <h3>Continuing a chat in the web app</h3>
          <p>
            If you continue a session from the Ainiconva web app, you supply a provider, model name,
            and API key. Those values are kept in your browser (local storage). For each continue
            request, the key and recent messages are sent to our API so we can call the provider you
            selected. We do not save your API key in our database.
          </p>

          <h3>Technical and security data</h3>
          <ul>
            <li>IP address used with rate limiting when you call our API</li>
            <li>Auth session information in your browser so you stay signed in</li>
            <li>Operational logs from our hosting and database providers (Cloudflare and Supabase), which may include request metadata such as path, status, and timing</li>
          </ul>

          <h3>Donations</h3>
          <p>
            The donate flow shows network addresses and QR codes. The app does not collect your
            wallet address, transaction hash, or donation amount. Public blockchains are public; a
            transfer you make can be seen by anyone who inspects that chain.
          </p>

          <h3>What we do not collect</h3>
          <p>
            We do not ask for government ID, payment cards, precise GPS location, contacts, or
            microphone or camera access. We do not use the Service to profile you for ads.
          </p>
        </Section>

        <Section id="use" title="4. How we use information">
          <p>We use the information above to:</p>
          <ul>
            <li>Create and secure your account, and send account emails</li>
            <li>Store, retrieve, merge, keep, export, and display your sessions</li>
            <li>Encrypt and decrypt content for authorized access</li>
            <li>Issue, verify, and revoke MCP tokens</li>
            <li>Create private share links when you ask for them</li>
            <li>Forward continue-chat requests to the AI provider you chose</li>
            <li>Prevent abuse (rate limits, invalid tokens, oversized payloads)</li>
            <li>Operate, debug, and protect the Service</li>
          </ul>
          <p>
            Where data-protection law requires a legal basis, we rely on: performance of the contract
            to provide the Service you requested; our legitimate interests in security and reliable
            operation; and your instructions when you enter optional profile details or continue a
            chat with a third-party model.
          </p>
        </Section>

        <Section id="encryption" title="5. Encryption and access">
          <p>
            Conversation content is encrypted at rest with a per-account data key. That key is
            wrapped with a service master key held in our database environment. Encryption happens
            on write; decryption happens on the server when an authorized request needs the plaintext
            — for example when you open a session while signed in, when MCP pulls a session with
            your token, or when someone opens a share URL that includes the secret.
          </p>
          <p>
            This is application-level encryption at rest. It is not zero-knowledge encryption. People
            or systems with operational access to the service keys could technically decrypt content
            in order to run, maintain, or restore the Service. We design access so that other users
            cannot read your sessions by guessing an ID. Share URLs require a secret; treat that
            link like a password.
          </p>
          <p>
            Data in transit between your browser or MCP client and our Service is protected with
            TLS.
          </p>
        </Section>

        <Section id="sharing" title="6. When we share information">
          <h3>You choose to share</h3>
          <ul>
            <li>
              <strong>Private share links.</strong> Anyone who has the full URL, including the
              secret, can read that session. We cannot recover a secret you posted in public.
            </li>
            <li>
              <strong>MCP and “add to context”.</strong> When you pull a session into Cursor, Claude,
              ChatGPT, or another client, that client and its model provider receive the transcript
              you requested.
            </li>
            <li>
              <strong>Continue in the web app.</strong> We send the prompt and prior messages to
              OpenAI, OpenRouter, xAI, or the custom HTTPS endpoint you configured, using your key.
              Those providers process the content under their own terms.
            </li>
            <li>
              <strong>Exports.</strong> Files you download (for example <code>.ainiconva.html</code>{" "}
              or <code>.ainiconva.json</code>) leave our control once they are on your device.
            </li>
          </ul>

          <h3>Processors who help us run Ainiconva</h3>
          <ul>
            <li>
              <strong>Supabase.</strong> Authentication, Postgres storage, encryption functions, and
              the MCP API (Edge Functions), including transactional account email.
            </li>
            <li>
              <strong>Cloudflare.</strong> Hosting, content delivery, and Worker request logs used
              to operate the website.
            </li>
          </ul>
          <p>
            These providers process data on our instructions to deliver the Service. They may store
            data in the United States and other countries where they operate.
          </p>

          <h3>Legal and safety</h3>
          <p>
            We may disclose information if required by law, to protect the Service or users from
            fraud or abuse, or in connection with a merger, acquisition, or similar transaction, in
            which case this policy would still apply or you would be notified of a successor policy.
          </p>
          <p>We do not sell personal information.</p>
        </Section>

        <Section id="storage" title="7. Cookies and local storage">
          <p>
            Ainiconva is a web application. We use browser storage that is necessary to run it:
          </p>
          <ul>
            <li>
              <strong>Sign-in session.</strong> Supabase Auth persists your session in the browser
              (typically local storage) and refreshes it so you do not have to sign in on every
              visit.
            </li>
            <li>
              <strong>AI preferences.</strong> Provider, model, optional custom URL, and API key are
              stored locally on your device under a key such as <code>ainiconva:ai-preferences</code>
              . Clearing site data removes them. Anyone with access to that browser can read a stored
              key.
            </li>
          </ul>
          <p>
            We do not set advertising cookies and we do not use a cookie banner for optional
            marketing cookies because we do not use them. You can sign out, revoke tokens, and clear
            browser data at any time.
          </p>
        </Section>

        <Section id="retention" title="8. Retention">
          <ul>
            <li>Account, profile, sessions, messages, and keep flags are kept until you delete the relevant session or we delete the account at your request.</li>
            <li>You can delete individual sessions in the library. Deleted sessions are removed from the Service; backups and logs may persist for a limited operational period.</li>
            <li>Revoked access tokens remain as revoked records so the secret cannot be reused.</li>
            <li>Rate-limit records are short-lived.</li>
            <li>Infrastructure logs are retained according to Cloudflare and Supabase defaults, only as long as needed for security and reliability.</li>
          </ul>
        </Section>

        <Section id="transfers" title="9. International processing">
          <p>
            Ainiconva may be used from anywhere. Our processors (including Supabase and Cloudflare)
            may process personal information in the United States and other jurisdictions. If you
            access the Service from the European Economic Area, United Kingdom, or similar regions,
            your information may be transferred to countries that do not have the same data-protection
            laws as your home country. We rely on the safeguards those providers offer for such
            transfers, such as standard contractual clauses where they apply.
          </p>
        </Section>

        <Section id="rights" title="10. Your choices and rights">
          <p>You can:</p>
          <ul>
            <li>Access and update profile details in Profile</li>
            <li>Export sessions as portable files from a session view</li>
            <li>Delete sessions you no longer want stored</li>
            <li>Revoke MCP tokens in Connect</li>
            <li>Change your password and sign out</li>
            <li>Clear local AI preferences by clearing site data in your browser</li>
          </ul>
          <p>
            Depending on where you live, you may also have rights to access, correct, delete, or
            export personal information, to object to or restrict certain processing, and to lodge a
            complaint with a supervisory authority. California residents may have rights to know,
            delete, and opt out of sale or sharing of personal information. We do not sell or share
            personal information as those terms are used in the CCPA/CPRA, and we do not use
            sensitive personal information for advertising.
          </p>
          <p>
            To request account deletion or a copy of personal data we hold, use the contact details
            below. We will need to verify that the request comes from the account holder. We may
            retain limited records where the law requires it (for example, to show that a token was
            revoked).
          </p>
        </Section>

        <Section id="children" title="11. Children">
          <p>
            Ainiconva is not directed to children under 16, and we do not knowingly collect personal
            information from them. If you believe a child has created an account, contact us and we
            will delete it.
          </p>
        </Section>

        <Section id="security" title="12. Security">
          <p>
            We protect the Service with TLS in transit, encryption at rest for message content,
            row-level access controls so users cannot read one another’s libraries, hashed access
            tokens, share-link secrets, request size limits, and rate limiting. No method of
            transmission or storage is perfectly secure. You help protect your account by choosing a
            strong password, keeping MCP tokens private, and treating share URLs as secrets.
          </p>
        </Section>

        <Section id="changes" title="13. Changes">
          <p>
            If we change this policy in a material way, we will update this page and the “Last
            updated” date. Continued use of the Service after the update means you accept the revised
            policy. For significant changes that affect your rights, we will provide additional
            notice where reasonably possible, such as an in-app notice or an email to the address on
            your account.
          </p>
        </Section>

        <Section id="contact" title="14. Contact">
          <p>
            Privacy questions, access requests, and deletion requests: open an issue on the Ainiconva
            source repository and title it so we can see it is a privacy request.
          </p>
          <p>
            <a
              className="text-sky-200/90 underline-offset-2 hover:underline"
              href="https://github.com/Demonddy/ainiconva"
              rel="noreferrer"
              target="_blank"
            >
              github.com/Demonddy/ainiconva
            </a>
          </p>
          <p>
            If we publish a dedicated privacy email later, we will list it here. Until then, GitHub
            is the official channel.
          </p>
        </Section>
      </article>

      <LegalLinks className="mt-6 justify-center pb-6" />
    </div>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 space-y-3">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="privacy-prose space-y-3 text-sm leading-relaxed text-white/72">{children}</div>
    </section>
  );
}

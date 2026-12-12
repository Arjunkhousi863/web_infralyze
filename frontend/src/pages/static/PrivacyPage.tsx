import { Link } from 'react-router-dom';
import { Container, PageHeader } from '@/components/layout/page';
import { usePageTitle } from '@/hooks/use-page-title';

export function PrivacyPage() {
  usePageTitle('Privacy Policy');
  return (
    <>
      <PageHeader
        wide
        eyebrow="Privacy Policy"
        title="Privacy Policy"
        subtitle="How Infralyze collects, uses, and protects your information."
      />
      <Container wide className="space-y-10 py-10 text-sm leading-7 text-ink">
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Information we collect</h2>
          <div className="space-y-3">
            <p>
              <span className="font-bold text-navy">Account information</span> — when you sign up,
              we store your name, email address, and (if provided) mobile number, along with the
              role assigned to your account.
            </p>
            <p>
              <span className="font-bold text-navy">Quiz activity</span> — if you&apos;re signed in
              and take the home page quiz, we store your score and attempt history against your
              account.
            </p>
            <p>
              <span className="font-bold text-navy">Account activity</span> — while you&apos;re signed
              in, we record when you sign in (with your browser and device type) and which pages of
              Infralyze you open, and when. Only the page address is stored, not what you type or
              search. This history is linked to your account and is visible only to Infralyze team
              members with analytics access, who use it to understand how the app is used and keep
              accounts secure.
            </p>
            <p>
              <span className="font-bold text-navy">Contact messages</span> — if you use the Contact
              Us form, we store the name, email, subject, and message you submit.
            </p>
            <p>
              <span className="font-bold text-navy">Reference data you contribute</span> — circulars,
              codes, and test records you upload or log are stored and attributed to your account so
              others can see who contributed them.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Cookies and analytics</h2>
          <div className="space-y-3">
            <p>
              <span className="font-bold text-navy">Session cookies</span> — Infralyze uses essential
              cookies (via Supabase) to keep you signed in. These are required for the app to work
              and aren&apos;t used for tracking.
            </p>
            <p>
              <span className="font-bold text-navy">Analytics cookies</span> — we use Google
              Analytics 4 to understand how the app is used (pages visited, approximate location,
              device/browser type). This data is aggregated and helps us improve the product; it&apos;s
              not tied to your name or used to identify you individually. See{' '}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-brand hover:underline"
              >
                Google&apos;s Privacy Policy
              </a>{' '}
              for how they handle this data.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">How we use it</h2>
          <p>
            We use your information to operate and improve Infralyze, provide role-based access to
            the SOR reference data, respond to your contact messages, and understand usage trends
            through aggregated analytics. We do not sell your data, and we do not use it for
            advertising.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Who we share it with</h2>
          <p>
            We share data only with the service providers that run Infralyze: Supabase (database,
            authentication, and file storage) and Google Analytics (usage analytics). We don&apos;t
            sell or share your information with anyone else.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Data retention and deletion</h2>
          <p>
            We keep your account data for as long as your account is active, and contact messages as
            a support history. You can request access to, correction of, or deletion of your data at
            any time by emailing us — see Contact below.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Contact</h2>
          <p>
            Questions about this policy, or a request to access, correct, or delete your data? Reach
            out on our{' '}
            <Link to="/contact" className="font-semibold text-brand hover:underline">
              Contact Us
            </Link>{' '}
            page, or email{' '}
            <a
              href="mailto:team.infralyze@gmail.com"
              className="font-semibold text-brand hover:underline"
            >
              team.infralyze@gmail.com
            </a>{' '}
            directly.
          </p>
        </section>

        <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
          <h2 className="text-lg font-extrabold text-navy">At a glance</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5">
            <li>We never sell your data.</li>
            <li>We only collect what&apos;s needed to run your account and the features you use.</li>
            <li>
              Analytics data (Google Analytics 4) is aggregated, not tied to your identity.
            </li>
            <li>You can request deletion of your data at any time.</li>
          </ul>
          <p className="mt-5">
            Email us:{' '}
            <a
              href="mailto:team.infralyze@gmail.com"
              className="font-semibold text-brand hover:underline"
            >
              team.infralyze@gmail.com
            </a>
          </p>
        </section>

        <section className="space-y-2 border-t border-line pt-8">
          <h2 className="text-lg font-extrabold text-navy">Related</h2>
          <p>
            <Link to="/terms" className="font-semibold text-brand hover:underline">
              Terms of Service
            </Link>
          </p>
        </section>
      </Container>
    </>
  );
}

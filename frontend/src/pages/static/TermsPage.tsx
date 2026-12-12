import { Link } from 'react-router-dom';
import { Container, PageHeader } from '@/components/layout/page';
import { usePageTitle } from '@/hooks/use-page-title';

export function TermsPage() {
  usePageTitle('Terms of Service');
  return (
    <>
      <PageHeader
        wide
        eyebrow="Terms of Service"
        title="Terms of Service"
        subtitle="The rules for using Infralyze. Last updated: December 2026."
      />
      <Container wide className="space-y-10 py-10 text-sm leading-7 text-ink">
        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Accepting these terms</h2>
          <p>
            By creating an account or using Infralyze, you agree to these terms. If you don&apos;t
            agree, please don&apos;t use the app.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Your account</h2>
          <p>
            You&apos;re responsible for keeping your login credentials secure and for the activity
            that happens under your account. New accounts default to the consumer role; an admin may
            grant broader access (maintainer or admin) or restrict it to viewer depending on what
            you need to do in the app.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Acceptable use</h2>
          <p>
            Use Infralyze only for lawful purposes related to civil engineering reference and
            quality control. Don&apos;t upload content you don&apos;t have the right to share,
            attempt to access data or accounts that aren&apos;t yours, or interfere with the
            app&apos;s normal operation.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Content you contribute</h2>
          <p>
            Circulars, codes, test records, and other reference data you upload or log remain
            yours, but you&apos;re responsible for their accuracy, and you grant Infralyze the
            right to store and display them to other signed-in users, attributed to your account.
            You can edit or delete your own contributions at any time; an admin or maintainer may
            also edit or remove content that&apos;s inaccurate or violates these terms.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">
            Reference data, not professional advice
          </h2>
          <p>
            The Schedule of Rates, codes, circulars, and test records in Infralyze are provided for
            quick reference and quality-control support only. They&apos;re not a substitute for the
            official, current departmental publications or for your own professional engineering
            judgment. Always verify against the source documents before relying on this data for
            construction, procurement, or QC decisions.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Availability and changes</h2>
          <p>
            We aim to keep Infralyze available and accurate, but the app is provided &quot;as
            is&quot; without warranties of any kind. We may change, suspend, or discontinue
            features at any time, and we&apos;re not liable for losses arising from outages, data
            errors, or decisions made based on the app&apos;s content.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Termination</h2>
          <p>
            We may suspend or terminate an account that violates these terms or misuses the app.
            You can stop using Infralyze and request deletion of your account at any time — see{' '}
            <Link to="/privacy" className="font-semibold text-brand hover:underline">
              Privacy Policy
            </Link>{' '}
            for how.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Changes to these terms</h2>
          <p>
            We may update these terms as Infralyze evolves. Continuing to use the app after a
            change means you accept the updated terms.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-extrabold text-navy">Contact</h2>
          <p>
            Questions about these terms? Reach out on our{' '}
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
            <li>You own the content you contribute.</li>
            <li>Reference data supports your judgment — it doesn&apos;t replace it.</li>
            <li>Keep your credentials secure; you&apos;re responsible for your account.</li>
            <li>You can delete your account and contributed data at any time.</li>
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
            <Link to="/privacy" className="font-semibold text-brand hover:underline">
              Privacy Policy
            </Link>
          </p>
        </section>
      </Container>
    </>
  );
}

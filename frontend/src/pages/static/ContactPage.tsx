import { ContactForm } from '@/components/contact/contact-form';
import { Container, PageHeader } from '@/components/layout/page';
import { Card } from '@/components/ui/card';
import { usePageTitle } from '@/hooks/use-page-title';

export function ContactPage() {
  usePageTitle('Contact Us');
  return (
    <>
      <PageHeader
        wide
        eyebrow="Contact Us"
        title="Tell the desk"
        subtitle="Questions and requests from this form are saved through the API and read on the admin desk."
      />
      <Container wide className="grid items-start gap-6 py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.6fr)]">
        <Card className="p-6 sm:p-8">
          <ContactForm />
        </Card>
        <aside className="rounded-3xl border border-line bg-white p-6 sm:p-8">
          <h2 className="text-lg font-extrabold text-navy">Contact</h2>
          <address className="mt-4 text-sm not-italic leading-6 text-muted">
            <span className="block font-semibold text-navy">INFRALYZE</span>
            96, Regal Kasturi Regal town,
            <br />
            Khajurikalan, Awadhpuri
            <br />
            Bhopal
            <br />
            PIN 462022
          </address>
          <p className="mt-4 text-sm text-muted">
            <a href="tel:9132718343" className="font-semibold text-brand hover:underline">
              9132718343
            </a>
          </p>
        </aside>
      </Container>
    </>
  );
}

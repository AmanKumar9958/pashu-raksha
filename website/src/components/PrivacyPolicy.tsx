import { ArrowLeft, Mail, PawPrint, ShieldCheck } from 'lucide-react';

interface PrivacyPolicyProps {
  onBack: () => void;
}

export function PrivacyPolicy({ onBack }: PrivacyPolicyProps) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4 sm:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:bg-canvas"
          >
            <ArrowLeft size={16} />
            Back to Home
          </button>

          <a href="/" onClick={(e) => { e.preventDefault(); onBack(); }} className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
              <PawPrint size={16} />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-ink">
              Pashu Raksha
            </span>
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="rounded-3xl border border-line bg-surface p-6 sm:p-10 md:p-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand-dark">
            <ShieldCheck size={14} />
            Privacy & Data Safety
          </div>

          <h1 className="font-display mt-5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Privacy Policy for Pashu Raksha
          </h1>

          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
            <p>
              <strong className="text-ink">Effective Date:</strong> June 2, 2026
            </p>
            <p>
              <strong className="text-ink">Last Updated:</strong> December 26, 2026
            </p>
          </div>

          <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-muted">
            <p>
              Welcome to Pashu Raksha (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;). We
              are committed to protecting your privacy and being transparent about how we handle your
              data. This Privacy Policy explains how we collect, use, share, and safeguard your
              information when you use the Pashu Raksha mobile application and our public website.
            </p>
            <p>
              By downloading, installing, or using Pashu Raksha, you agree to the practices described
              in this policy. If you do not agree with this Privacy Policy, please do not use the
              application or website.
            </p>

            {/* Section 1 */}
            <section className="space-y-4 border-t border-line pt-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                1. Information We Collect and How We Use It
              </h2>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-ink">
                  A. Account &amp; Contact Information
                </h3>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong className="text-ink">What we collect:</strong> Full name, email address,
                    10-digit phone number, selected role (Citizen or NGO), and unique user identifier.
                  </li>
                  <li>
                    <strong className="text-ink">How we collect it:</strong> Processed through our
                    authentication provider (Clerk) and completed inside the app during profile setup.
                  </li>
                  <li>
                    <strong className="text-ink">Purpose:</strong> To verify accounts, enable sign-in,
                    coordinate rescues, allow NGOs to contact reporters regarding an animal in
                    distress, and enforce role-based access between Citizens and NGOs.
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-ink">
                  B. Location Data (Precise GPS)
                </h3>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong className="text-ink">What we collect:</strong> Precise geographic
                    coordinates (latitude and longitude) and user-entered location or landmark text.
                  </li>
                  <li>
                    <strong className="text-ink">How we collect it:</strong> Through runtime device
                    permissions using <code>expo-location</code>, only when a Citizen submits an
                    incident report or when an NGO sets up its shelter location. Location is{' '}
                    <strong className="text-ink">not</strong> tracked continuously in the background.
                  </li>
                  <li>
                    <strong className="text-ink">Purpose:</strong> To help nearby NGOs locate
                    distressed animals and calculate rescue distances accurately.
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-ink">
                  C. Photos &amp; Media (Camera and Gallery)
                </h3>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong className="text-ink">What we collect:</strong> Animal rescue photos
                    captured or selected by the user when submitting a report.
                  </li>
                  <li>
                    <strong className="text-ink">How we collect it:</strong> Through runtime device
                    permissions using <code>expo-image-picker</code>.
                  </li>
                  <li>
                    <strong className="text-ink">Purpose:</strong> To help NGOs assess the
                    animal&apos;s condition and to showcase resolved rescue stories.
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-ink">
                  D. NGO Profile Details (NGO Accounts Only)
                </h3>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong className="text-ink">What we collect:</strong> Shelter/office address,
                    animal types handled, beds, animal capacity, volunteer count, ambulance count,
                    and medical facility descriptions.
                  </li>
                  <li>
                    <strong className="text-ink">Purpose:</strong> To coordinate case transfers and
                    rescue capacity between partner NGOs.
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-ink">
                  E. Community Reviews (Website &amp; In-App)
                </h3>
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    <strong className="text-ink">What we collect:</strong> Display name, role
                    (Citizen, Volunteer, NGO, or Other), star rating, and written review comment.
                  </li>
                  <li>
                    <strong className="text-ink">Purpose:</strong> To display public community
                    feedback about Pashu Raksha.
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 2 */}
            <section className="space-y-4 border-t border-line pt-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                2. How We Share Information
              </h2>
              <p>We do not sell, rent, or trade your personal data. We share data only as follows:</p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong className="text-ink">Between Citizens and NGOs:</strong> When you submit a
                  rescue report, your name, phone number, report photo, description, and location are
                  shared with registered NGOs so they can respond to the emergency.
                </li>
                <li>
                  <strong className="text-ink">Public Display:</strong> Resolved rescue photos,
                  animal type, description, and general location text may be displayed publicly as
                  Success Stories inside the app and on our website. Reporter names, emails, and
                  phone numbers are <strong className="text-ink">not</strong> shown on public Success
                  Stories. Public reviews display only the name, role, rating, and comment you
                  submit.
                </li>
                <li>
                  <strong className="text-ink">Trusted Service Providers:</strong>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5">
                    <li>
                      <strong className="text-ink">Clerk:</strong> Authentication, session tokens,
                      and sign-in security.
                    </li>
                    <li>
                      <strong className="text-ink">Cloudinary:</strong> Secure image hosting and
                      delivery for rescue photos.
                    </li>
                    <li>
                      <strong className="text-ink">MongoDB:</strong> Database storage for user
                      profiles, rescue cases, transfer notifications, and community reviews.
                    </li>
                  </ul>
                </li>
              </ul>
            </section>

            {/* Section 3 */}
            <section className="space-y-3 border-t border-line pt-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                3. Data Security
              </h2>
              <p>
                All communication between the app, website, and our backend API is protected using
                HTTPS/TLS encryption in transit. We enforce token-based authentication, role-based
                access controls, ownership checks, input validation, and rate limiting on our
                servers.
              </p>
            </section>

            {/* Section 4 */}
            <section className="space-y-3 border-t border-line pt-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                4. Permissions &amp; Consent
              </h2>
              <p>
                Pashu Raksha requests location, camera, and photo library permissions at runtime
                through your operating system. The app will never access these features without your
                explicit consent, and you may revoke permissions at any time in your device settings.
              </p>
            </section>

            {/* Section 5 */}
            <section className="space-y-3 border-t border-line pt-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                5. Account &amp; Data Deletion
              </h2>
              <p>
                You may request permanent deletion of your account and associated personal data by
                emailing us at{' '}
                <a
                  href="mailto:tech.aman2799@gmail.com"
                  className="font-medium text-brand-dark underline decoration-brand/40 underline-offset-2 hover:text-brand"
                >
                  tech.aman2799@gmail.com
                </a>{' '}
                from (or referencing) the email address linked to your account. We will verify your
                request and permanently erase your personal data within 30 days, unless retention is
                required by law.
              </p>
            </section>

            {/* Section 6 */}
            <section className="space-y-3 border-t border-line pt-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                6. Children&apos;s Privacy
              </h2>
              <p>
                Pashu Raksha is not intended for children under the age of 13. We do not knowingly
                collect personal information from anyone under 13. If you believe a child has
                provided personal data to us without verified parental consent, please contact us and
                we will delete it promptly.
              </p>
            </section>

            {/* Section 7 */}
            <section className="space-y-3 border-t border-line pt-8">
              <h2 className="font-display text-2xl font-semibold text-ink">
                7. Changes to This Policy
              </h2>
              <p>
                We may update this Privacy Policy from time to time to reflect evolving platform
                guidelines or technical changes. We will notify you by updating the &ldquo;Last
                Updated&rdquo; date at the top of this page.
              </p>
            </section>

            {/* Section 8 */}
            <section className="space-y-4 border-t border-line pt-8">
              <h2 className="font-display text-2xl font-semibold text-ink">8. Contact Us</h2>
              <p>
                If you have any questions, privacy concerns, or data deletion requests, please reach
                out:
              </p>
              <div className="rounded-2xl border border-line bg-canvas p-5 text-sm">
                <p className="font-semibold text-ink">Developer: Codewave Studio App</p>
                <a
                  href="mailto:tech.aman2799@gmail.com"
                  className="mt-2 inline-flex items-center gap-2 font-medium text-brand-dark hover:text-brand"
                >
                  <Mail size={15} />
                  tech.aman2799@gmail.com
                </a>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

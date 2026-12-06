import { SPEAKER_BIOS } from '../content/bios.content';
import { CONTACT_EMAIL } from '../content/contact.content';
import { CERTIFICATIONS, CORE_STACK, ENGINEERING_PROJECTS } from '../content/engineering.content';
import { KEYNOTES } from '../content/keynotes.content';
import { OFFERS } from '../content/offers.content';
import {
  PERSON_PROFILE,
  PLAYBOOK_PDF_PATH,
  SERVICE_PROFILE,
  SITE_URL,
  SOCIAL_LINKS
} from '../content/site-profile.content';
import { SPEAKING_ENGAGEMENTS } from '../content/speaking.content';
import { PLAYBOOK_FEATURE } from '../content/writing.content';
import { DEVTO_PROFILE_URL } from '../content/writing.feed';

/**
 * Generates `llms.txt` directly from `src/app/content/` so the AI crawler summary
 * stays synchronized with canonical site copy and URLs without a hand-maintained file.
 */
export function buildLlmsTxt(): string {
  const regionName =
    SERVICE_PROFILE.areaServed.find((area) => area.type === 'State')?.name ??
    PERSON_PROFILE.address.addressRegion;

  const offerLines = OFFERS.map(
    (offer) =>
      `- **${offer.title}**: ${offer.scope} Deliverables: ${offer.deliverables} Ideal for: ${offer.idealClient}`
  );

  const keynoteLines = KEYNOTES.map(
    (keynote, index) =>
      `${index + 1}. **${keynote.title}**: ${keynote.idealAudience}. ${keynote.takeaways.join('; ')}.`
  );

  const featuredTalk = SPEAKING_ENGAGEMENTS.find((engagement) => Boolean(engagement.startDate));
  const recentTalkLine = featuredTalk
    ? `Recent keynote: ${featuredTalk.title} (${featuredTalk.detail}).`
    : '';

  const certSummary = CERTIFICATIONS.map(
    (cert) => `${cert.issuer} ${cert.code} ${cert.name} (${cert.year})`
  ).join(', ');

  const shippedApp = ENGINEERING_PROJECTS.find((project) => Boolean(project.link));
  const shippedAppLine = shippedApp?.link
    ? `- **Shipped App**: [${shippedApp.title}](${shippedApp.link.href}): ${shippedApp.summary} ([ExtraPair Privacy Policy](${SITE_URL}/extrapair/privacy))`
    : '';

  const locationSummary = [
    PERSON_PROFILE.address.addressLocality,
    ...SERVICE_PROFILE.areaServed.map((area) => area.name)
  ].join(', ');

  const lines = [
    `# ${PERSON_PROFILE.name}`,
    '',
    `> Plain-language AI keynotes, business workshops, and one-on-one walkthroughs taught by ${PERSON_PROFILE.name}, a working ${PERSON_PROFILE.jobTitle} at ${PERSON_PROFILE.worksFor} in ${regionName}.`,
    '',
    SPEAKER_BIOS[0].paragraphs.join(' '),
    '',
    `Scope of paid work: ${SERVICE_PROFILE.scopeSummary}`,
    '',
    '## Canonical Pages',
    '',
    `- [Home](${SITE_URL}/): Overview of AI keynotes, workshops, walkthroughs, and engineering background.`,
    `- [Speaker Kit & Keynotes](${SITE_URL}/speaking): Organizer speaker dossier with four keynote topics, copy-paste bios (50, 150, and 300 words), and recent talks.`,
    `- [Talks & Workshops](${SITE_URL}${SERVICE_PROFILE.path}): Details on keynote speeches, hands-on business workshops, and private one-on-one walkthroughs.`,
    `- [Engineering Background](${SITE_URL}/engineering): Production software work at ${PERSON_PROFILE.worksFor} (.NET, Angular, Azure), certifications, and ExtraPair.`,
    `- [Writing & AI Explainers](${SITE_URL}/writing): Articles and plain-language explainers on practical AI habits and software engineering.`,
    `- [Contact & Booking](${SITE_URL}/contact): Routed intake for workshops and walkthroughs, keynote inquiries, and engineering or mentoring conversations.`,
    '',
    '## Teaching Offers (Talks & Teaching Only)',
    '',
    ...offerLines,
    '',
    '## Keynote Topics',
    '',
    ...keynoteLines,
    ...(recentTalkLine ? ['', recentTalkLine] : []),
    '',
    '## Free Starter Playbook',
    '',
    `- [${PLAYBOOK_FEATURE.title}](${SITE_URL}${PLAYBOOK_FEATURE.href}): ${PLAYBOOK_FEATURE.description}`,
    `- [Starter Playbook PDF](${SITE_URL}${PLAYBOOK_PDF_PATH}): Direct downloadable PDF companion.`,
    '',
    '## Engineering & Credentials',
    '',
    `- **Role**: ${PERSON_PROFILE.jobTitle} at ${PERSON_PROFILE.worksFor} (${PERSON_PROFILE.address.addressLocality}, ${PERSON_PROFILE.address.addressRegion}).`,
    `- **Core Stack**: ${CORE_STACK.join(', ')}.`,
    `- **Certifications**: ${certSummary}.`,
    ...(shippedAppLine ? [shippedAppLine] : []),
    `- **Resume**: [${PERSON_PROFILE.name} Resume PDF](${SITE_URL}${PERSON_PROFILE.resumePath})`,
    '',
    '## Contact & Profiles',
    '',
    `- **Location**: ${locationSummary}`,
    `- **Email**: ${CONTACT_EMAIL}`,
    `- **Booking & Inquiries**: ${SITE_URL}/contact`,
    `- **LinkedIn**: ${SOCIAL_LINKS.linkedin}`,
    `- **X**: ${SOCIAL_LINKS.x}`,
    `- **GitHub**: ${SOCIAL_LINKS.github}`,
    `- **dev.to**: ${DEVTO_PROFILE_URL}`,
    `- **Legal**: [Terms](${SITE_URL}/terms) | [Privacy](${SITE_URL}/privacy)`,
    ''
  ];

  return lines.join('\n');
}

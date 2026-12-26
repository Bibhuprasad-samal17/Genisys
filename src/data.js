import { ARTWORKS } from './artworks.js';
import { EVENT_DESCRIPTIONS } from './eventDescriptions.js';

export { ARTWORKS };

export const NAV_LINKS = [
  { label: '~/home', href: '/', key: 'home' },
  { label: './about', href: '/about', key: 'about' },
  { label: './members', href: '/members', key: 'members' },
  { label: './achievements', href: '/achievements', key: 'achievements' },
  { label: './events', href: '/events', key: 'events' },
  { label: './gallery', href: '/gallery', key: 'gallery' },
];

export const CONTACT_LINK = { label: './contact', href: '/contact' };
export const CONTACT_EMAIL = 'genisys.codingclub@suiit.ac.in';
export const GMAIL_COMPOSE_BASE = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`;

export const SOCIALS = [
  {
    label: 'GitHub',
    href: 'https://github.com/genisys-suiit',
    icon: 'github',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/genisys-suiit/',
    icon: 'linkedin',
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/genisys_suiit/',
    icon: 'instagram',
  },
  {
    label: 'Email',
    href: GMAIL_COMPOSE_BASE,
    icon: 'mail',
  },
];

export const CONTRIBUTORS = ['Bibhuprasad'];

export const EVENTS = [
  {
    slug: 'tech-parliament-2026',
    href: '/events/tech-parliament-2026',
    title: 'Tech Parliament',
    date: 'Oct 7',
    time: '10:00 AM onwards',
    venue: 'Seminar Hall',
    image: '/images/events/Tech Parliament.png',
    anniversary: false,
    description: EVENT_DESCRIPTIONS.gbm,
    meta: {
      dateLong: '7 October 2026',
      timeLong: '10:00 AM onwards',
      venueLong: 'Seminar Hall, Sambalpur University Institute of Information Technology, Burla',
      hosts: 'AWS SBG SUIIT',
      attendance: 'Where ideas collide, reasoning prevails',
    },
  },
  {
    slug: 'startup-bootcamp-mcl-yatra-2026',
    href: '/events/startup-bootcamp-mcl-yatra-2026',
    title: 'Startup Bootcamp & Innovation Awareness Programme',
    date: 'Sep 26',
    time: '2:00 PM - 5:00 PM',
    venue: 'Dr. APJ Abdul Kalam Auditorium',
    image: '/images/events/FTBI.png',
    anniversary: false,
    description: EVENT_DESCRIPTIONS.ithaca,
    meta: {
      dateLong: '26 September 2026',
      timeLong: '2:00 PM – 5:00 PM',
      venueLong: 'Dr. APJ Abdul Kalam Auditorium, Sambalpur University Institute of Information Technology, Burla',
      hosts: 'FTBI × MCL × SUIIT Innovation Club',
      attendance: 'MCL Startup Yatra 2026',
    },
  },
  {
    slug: 'hackverse-2-0-2026',
    href: '/events/hackverse-2-0-2026',
    title: 'HackVerse 2.0',
    date: 'Feb 23',
    time: 'Full Day',
    venue: 'SUIIT Campus',
    image: '/images/events/HACKVERSE 2.0.png',
    anniversary: false,
    description: EVENT_DESCRIPTIONS.decade,
    meta: {
      dateLong: '23 February 2026',
      timeLong: 'Full Day',
      venueLong: 'Sambalpur University Institute of Information Technology, Burla',
      hosts: 'Innovovate × AWS Cloud Clubs SUIIT',
      attendance: '₹15,000 prize pool',
    },
  },
];

export const EVENT_BY_SLUG = Object.fromEntries(EVENTS.map((event) => [event.slug, event]));

export const VERTICALS = [
  { name: 'AI / ML', mark: '01', blurb: 'Intelligent systems, model building and applied machine learning.' },
  { name: 'Blockchain', mark: '02', blurb: 'Decentralised systems, smart contracts and web3 fundamentals.' },
  { name: 'Competitive Programming', mark: '03', blurb: 'Algorithms, data structures and contest problem-solving.' },
  { name: 'Cybersecurity', mark: '04', blurb: 'CTFs, forensics, cryptography and offensive security.' },
  { name: 'Development', mark: '05', blurb: 'Web, mobile, systems and open-source engineering.' },
  { name: 'Design', mark: '06', blurb: 'Interfaces, visual identity and experiences people love.' },
];

export const STATS = [
  { value: '16', label: 'Years of building', suffix: 'yrs' },
  { value: '6', label: 'Technical verticals', suffix: 'tracks' },
  { value: '50+', label: 'Artworks in the canvas', suffix: 'memories' },
  { value: '2011', label: 'The year it began', suffix: 'since' },
];

export const PROJECTS = [
  {
    title: 'HackVerse 2.0',
    tag: 'Hackathon',
    description:
      'A full-day hackathon at SUIIT bringing student builders together to turn ideas into working projects under pressure.',
    stat: '₹15,000 prize pool',
    period: 'Feb 2026',
  },
  {
    title: 'Voyage to Ithaca CTF',
    tag: 'Capture The Flag',
    description:
      'A tenth-anniversary cybersecurity competition inspired by Homer’s Odyssey, with challenges from cryptography to binary exploitation.',
    stat: '₹30,000 prize pool',
    period: 'Oct 2026',
  },
  {
    title: 'Tech Parliament 2026',
    tag: 'Campus Tech Event',
    description:
      'A day where ideas collide and reasoning prevails, hosted with AWS SBG SUIIT to explore the technology shaping our future.',
    stat: 'Seminar Hall',
    period: 'Oct 2026',
  },
  {
    title: 'Startup Bootcamp',
    tag: 'Innovation Programme',
    description:
      'An innovation and startup awareness bootcamp with FTBI, MCL and SUIIT Innovation Club for aspiring founders and builders.',
    stat: 'MCL Startup Yatra',
    period: 'Sep 2026',
  },
  {
    title: 'CloneFest 2.0',
    tag: 'Open Source Sprint',
    description:
      'Fifty-six squads came together to understand real software, reimagine its possibilities and build open-source engineering skills.',
    stat: '56 squads',
    period: '2026',
  },
  {
    title: 'CodePulse 2026',
    tag: 'Coding Assessment',
    description:
      'A company-style coding assessment organised with HackerRank SUIIT that brought three batches together to solve algorithmic problems.',
    stat: '3 batches',
    period: '2026',
  },
  {
    title: 'AWS Builder Connect',
    tag: 'Community Drive',
    description:
      'A campus-wide drive that helped more than 1,200 SUIIT students register on the AWS Builder Center platform.',
    stat: '1,200+ students',
    period: '2026',
  },
  {
    title: 'Genisys Website & Canvas',
    tag: 'Open Source Project',
    description:
      'A custom Vite and Three.js experience with an interactive infinite artwork canvas, live events, gallery and this site.',
    stat: '50+ artworks',
    period: 'Live',
  },
];

export const MEMBERS = [
  {
    name: 'Aarav Sharma',
    year: '1st Year',
    vertical: 'AI / ML',
    handle: 'aarav.dev',
    image: '/images/members/aarav-sharma.svg',
    linkedin: 'https://www.linkedin.com/in/aarav-sharma-genisys/',
    whatsapp: 'https://wa.me/919000000001',
  },
  {
    name: 'Ananya Rao',
    year: '2nd Year',
    vertical: 'Design',
    handle: 'ananya.design',
    image: '/images/members/ananya-rao.svg',
    linkedin: 'https://www.linkedin.com/in/ananya-rao-genisys/',
    whatsapp: 'https://wa.me/919000000002',
  },
  {
    name: 'Arjun Mehta',
    year: '2nd Year',
    vertical: 'Cybersecurity',
    handle: 'r00tk1t',
    image: '/images/members/arjun-mehta.svg',
    linkedin: 'https://www.linkedin.com/in/arjun-mehta-genisys/',
    whatsapp: 'https://wa.me/919000000003',
  },
  {
    name: 'Diya Nair',
    year: '1st Year',
    vertical: 'Development',
    handle: 'diyacodes',
    image: '/images/members/diya-nair.svg',
    linkedin: 'https://www.linkedin.com/in/diya-nair-genisys/',
    whatsapp: 'https://wa.me/919000000004',
  },
  {
    name: 'Ishaan Verma',
    year: '3rd Year',
    vertical: 'Competitive Programming',
    handle: 'ishaan_cp',
    image: '/images/members/ishaan-verma.svg',
    linkedin: 'https://www.linkedin.com/in/ishaan-verma-genisys/',
    whatsapp: 'https://wa.me/919000000005',
  },
  {
    name: 'Kavya Iyer',
    year: '1st Year',
    vertical: 'Blockchain',
    handle: 'kavya.chain',
    image: '/images/members/kavya-iyer.svg',
    linkedin: 'https://www.linkedin.com/in/kavya-iyer-genisys/',
    whatsapp: 'https://wa.me/919000000006',
  },
  {
    name: 'Nikhil Reddy',
    year: '2nd Year',
    vertical: 'Development',
    handle: 'nikhilbuilds',
    image: '/images/members/nikhil-reddy.svg',
    linkedin: 'https://www.linkedin.com/in/nikhil-reddy-genisys/',
    whatsapp: 'https://wa.me/919000000007',
  },
  {
    name: 'Pratham Gowda',
    year: '3rd Year',
    vertical: 'AI / ML',
    handle: 'pratham.gg',
    image: '/images/members/pratham-gowda.svg',
    linkedin: 'https://www.linkedin.com/in/pratham-gowda-genisys/',
    whatsapp: 'https://wa.me/919000000008',
  },
  {
    name: 'Riya Kapoor',
    year: '1st Year',
    vertical: 'Design',
    handle: 'riya.px',
    image: '/images/members/riya-kapoor.svg',
    linkedin: 'https://www.linkedin.com/in/riya-kapoor-genisys/',
    whatsapp: 'https://wa.me/919000000009',
  },
  {
    name: 'Samarth Jain',
    year: '2nd Year',
    vertical: 'Cybersecurity',
    handle: 'samarth.sec',
    image: '/images/members/samarth-jain.svg',
    linkedin: 'https://www.linkedin.com/in/samarth-jain-genisys/',
    whatsapp: 'https://wa.me/919000000010',
  },
  {
    name: 'Tejash Kumar',
    year: '2nd Year',
    vertical: 'Development',
    handle: 'tejash.ts',
    image: '/images/members/tejash-kumar.svg',
    linkedin: 'https://www.linkedin.com/in/tejash-kumar-genisys/',
    whatsapp: 'https://wa.me/919000000011',
  },
  {
    name: 'Vivaan Singh',
    year: '3rd Year',
    vertical: 'Cybersecurity',
    handle: 'vivaan.flag',
    image: '/images/members/vivaan-singh.svg',
    linkedin: 'https://www.linkedin.com/in/vivaan-singh-genisys/',
    whatsapp: 'https://wa.me/919000000012',
  },
];

export const TIMELINE = [
  { year: '2011', title: 'The first commit', text: 'Students at SUIIT start a community where people learn by building together.' },
  { year: '2019', title: 'Six verticals take shape', text: 'AI/ML, Blockchain, CP, Cybersecurity, Development and Design give every interest a home.' },
  { year: '2023', title: 'A campus-wide community', text: 'Workshops, hackathons and open-source sprints bring together students across batches and branches.' },
  { year: '2027', title: '16 years of code', text: 'HackVerse 2.0, Tech Parliament and our 16-year celebration mark sixteen years of curiosity and collaboration.' },
];

export const PAGE_TITLES = {
  '/about': 'About — Genisys',
  '/members': 'Members — Genisys',
  '/achievements': 'Achievements — Genisys',
  '/events': 'Events — Genisys',
  '/gallery': 'Gallery — Genisys',
  '/contact': 'Contact — Genisys',
};

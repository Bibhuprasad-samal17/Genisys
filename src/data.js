import { ARTWORKS } from './artworks.js';
import { EVENT_DESCRIPTIONS } from './eventDescriptions.js';

export { ARTWORKS };

export const NAV_LINKS = [
  { label: '~/home', href: '/', key: 'home' },
  { label: './about', href: '/about', key: 'about' },
  { label: './team', href: '/team', key: 'team' },
  { label: './members', href: '/members', key: 'members' },
  { label: './leaderboard', href: '/leaderboard', key: 'leaderboard' },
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

export const TEAM = [
  { name: 'Faculty Coordinator', role: 'Faculty Mentor', dept: 'Sambalpur University Institute of Information Technology', tag: 'MENTOR' },
  { name: 'Core Team 2026-27', role: 'Core Committee', dept: 'Student leads across six verticals', tag: 'CORE' },
  { name: 'Junior Core', role: 'Junior Core Team', dept: 'Mentors for first and second year members', tag: 'JUNIOR' },
  { name: 'Vertical Leads', role: 'Technical Leads', dept: 'AI/ML · Blockchain · CP · Cybersecurity · Development · Design', tag: 'LEADS' },
  { name: 'Design & Media', role: 'Creative Crew', dept: 'Posters, socials and event experiences', tag: 'CREATIVE' },
  { name: 'Events & Operations', role: 'Operations Crew', dept: 'Hackathons, workshops and logistics', tag: 'OPS' },
];

export const LEADERBOARD = [
  { rank: 1, name: 'VijeshVS', points: 2480, badge: 'MVP', trail: 'Open Source' },
  { rank: 2, name: 'Snehal', points: 2310, badge: 'CTF Ace', trail: 'Cybersecurity' },
  { rank: 3, name: 'Varun', points: 2140, badge: 'Builder', trail: 'Development' },
  { rank: 4, name: 'Sumukha', points: 1980, badge: 'Problem Solver', trail: 'Competitive Programming' },
  { rank: 5, name: 'Krishna', points: 1825, badge: 'ML Engineer', trail: 'AI / ML' },
  { rank: 6, name: 'Vishruth', points: 1690, badge: 'Designer', trail: 'Design' },
  { rank: 7, name: 'Sathvik', points: 1535, badge: 'Explorer', trail: 'Blockchain' },
  { rank: 8, name: 'Anika', points: 1410, badge: 'Organiser', trail: 'Events' },
];

export const MEMBERS = [
  { name: 'Aarav Sharma', year: '1st Year', vertical: 'AI / ML', handle: 'aarav.dev' },
  { name: 'Ananya Rao', year: '2nd Year', vertical: 'Design', handle: 'ananya.design' },
  { name: 'Arjun Mehta', year: '2nd Year', vertical: 'Cybersecurity', handle: 'r00tk1t' },
  { name: 'Diya Nair', year: '1st Year', vertical: 'Development', handle: 'diyacodes' },
  { name: 'Ishaan Verma', year: '3rd Year', vertical: 'Competitive Programming', handle: 'ishaan_cp' },
  { name: 'Kavya Iyer', year: '1st Year', vertical: 'Blockchain', handle: 'kavya.chain' },
  { name: 'Nikhil Reddy', year: '2nd Year', vertical: 'Development', handle: 'nikhilbuilds' },
  { name: 'Pratham Gowda', year: '3rd Year', vertical: 'AI / ML', handle: 'pratham.gg' },
  { name: 'Riya Kapoor', year: '1st Year', vertical: 'Design', handle: 'riya.px' },
  { name: 'Samarth Jain', year: '2nd Year', vertical: 'Cybersecurity', handle: 'samarth.sec' },
  { name: 'Tejash Kumar', year: '2nd Year', vertical: 'Development', handle: 'tejash.ts' },
  { name: 'Vivaan Singh', year: '3rd Year', vertical: 'Cybersecurity', handle: 'vivaan.flag' },
];

export const TIMELINE = [
  { year: '2011', title: 'The first commit', text: 'Students at SUIIT start a community where people learn by building together.' },
  { year: '2019', title: 'Six verticals take shape', text: 'AI/ML, Blockchain, CP, Cybersecurity, Development and Design give every interest a home.' },
  { year: '2023', title: 'A campus-wide community', text: 'Workshops, hackathons and open-source sprints bring together students across batches and branches.' },
  { year: '2027', title: '16 years of code', text: 'HackVerse 2.0, Tech Parliament and our 16-year celebration mark sixteen years of curiosity and collaboration.' },
];

export const PAGE_TITLES = {
  '/about': 'About — Genisys',
  '/team': 'Team — Genisys',
  '/members': 'Members — Genisys',
  '/leaderboard': 'Leaderboard — Genisys',
  '/events': 'Events — Genisys',
  '/gallery': 'Gallery — Genisys',
  '/contact': 'Contact — Genisys',
};

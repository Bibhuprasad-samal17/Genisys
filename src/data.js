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
    href: 'mailto:genisys.codingclub@suiit.ac.in',
    icon: 'mail',
  },
];

export const CONTRIBUTORS = ['VijeshVS', 'Snehal', 'Varun', 'Sumukha', 'Krishna', 'Vishruth', 'Sathvik'];

export const EVENTS = [
  {
    slug: 'general-body-meeting-dec-7-2026',
    href: '/events/general-body-meeting-dec-7-2026',
    title: 'General Body Meeting - Dec 7 2026',
    date: 'Dec 7',
    time: '4:30 PM - 5:45 PM',
    venue: 'Design Thinking Huddle',
    image: '/images/events/event-gbm.jpg',
    anniversary: false,
    description: EVENT_DESCRIPTIONS.gbm,
    meta: {
      dateLong: 'Monday, 7 December 2026',
      timeLong: '4:30 PM – 5:45 PM',
      venueLong: 'Design Thinking Huddle, Sambalpur University Institute of Information Technology, Burla',
      hosts: 'Pratham & Tejash',
      attendance: '73 attendees',
    },
  },
  {
    slug: 'voyage-to-ithaca-ctf-2026',
    href: '/events/voyage-to-ithaca-ctf-2026',
    title: 'Voyage to Ithaca CTF 2026',
    date: 'Oct 29',
    time: '1:00 PM - 4:30 PM',
    venue: 'Design Thinking Huddle',
    image: '/images/events/event-ithaca.jpg',
    anniversary: false,
    description: EVENT_DESCRIPTIONS.ithaca,
    meta: {
      dateLong: '29 October 2026',
      timeLong: '1:00 PM – 4:30 PM',
      venueLong: 'DTH, Sambalpur University Institute of Information Technology, Burla',
      hosts: 'Genisys × HackCulture',
      attendance: '₹30,000 prize pool',
    },
  },
  {
    slug: 'the-decade-celebrating-10-years-of-genisys',
    href: '/events/the-decade-celebrating-10-years-of-genisys',
    title: 'THE DECADE | Celebrating 10 Years of Genisys',
    date: 'Oct 28',
    time: '4:00 PM',
    venue: '-',
    image: '/images/events/event-decade.jpg',
    anniversary: true,
    description: EVENT_DESCRIPTIONS.decade,
    meta: {
      dateLong: '28 October 2026',
      timeLong: '4:00 PM onwards',
      venueLong: 'Sambalpur University Institute of Information Technology, Burla',
      hosts: 'Genisys',
      attendance: 'Ten years of building together',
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
  { value: '10', label: 'Years of building', suffix: 'yrs' },
  { value: '6', label: 'Technical verticals', suffix: 'tracks' },
  { value: '65+', label: 'Artworks in the canvas', suffix: 'memories' },
  { value: '2016', label: 'The year it began', suffix: 'since' },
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
  { year: '2016', title: 'The first commit', text: 'Students at SUIIT start a community where people learn by building together.' },
  { year: '2019', title: 'Six verticals take shape', text: 'AI/ML, Blockchain, CP, Cybersecurity, Development and Design give every interest a home.' },
  { year: '2023', title: 'A campus-wide community', text: 'Workshops, hackathons and open-source sprints bring together students across batches and branches.' },
  { year: '2026', title: 'A decade of code', text: 'CloneFest 2.0, CodePulse and the 10-year celebration mark ten years of curiosity and collaboration.' },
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

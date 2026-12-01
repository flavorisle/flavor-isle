import IssueProductUpdate from '@/components/newsletter/IssueProductUpdate';
import IssueWinterBliss from '@/components/newsletter/IssueWinterBliss';
import IssueNovember2026 from '@/components/newsletter/IssueNovember2026';
import IssueReviewsNov29 from '@/components/newsletter/IssueReviewsNov29';

// Every newsletter issue the archive can render, newest first. Add an issue here
// after writing its component and it appears on /newsletter-archive with no other
// change needed.
export const NEWSLETTER_ISSUES = [
  {
    slug: 'reviews-november-29-2026',
    date: 'November 29, 2026',
    title: '787 reviews, and the same few words keep showing up.',
    summary: 'What 787 Google, Yelp, Tripadvisor, Facebook and Trustpilot reviews say, plus the six orders people keep naming.',
    image: 'https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/dfe735e71_reviews-og.png',
    imageAlt: 'What people are saying about Flavor Isle',
    Component: IssueReviewsNov29,
  },
  {
    slug: 'product-update-november-10-2026',
    date: 'November 10, 2026',
    title: 'New Tasty Threads tees, hot fudge cake, and Main Street to walk',
    summary: 'Three things worth the trip to the Isle this week.',
    image: 'https://media.base44.com/images/public/6a95fe085a23d5fd44d8cc53/10583e4c5_ecbf45a39_IMG_1604.jpg',
    imageAlt: 'Flavor Isle burgers and Tasty Threads tees',
    Component: IssueProductUpdate,
  },
  {
    slug: 'winter-bliss',
    date: 'November 5, 2026',
    title: 'Winter Bliss is here.',
    summary: 'Seven new peppermint, cocoa, and gingerbread shakes are pouring, plus the three flavors still on the board.',
    image: 'https://media.base44.com/images/public/6a95fe085a23d5fd44d8cc53/d7170f196_banner-v2.jpg',
    imageAlt: 'Winter Bliss milkshakes at Flavor Isle',
    Component: IssueWinterBliss,
  },
  {
    slug: 'november-2026',
    date: 'November 2, 2026',
    title: 'Fall is officially Bliss season.',
    summary: 'New Bliss shakes, online ordering back on, and the new 7:00 PM closing time.',
    image: 'https://media.base44.com/images/public/6a3d84f2fe4ae4efe7f629bf/1ade54fbc_IMG_0427.jpeg',
    imageAlt: 'The Flavor Isle sign on Main Street in Smiths Grove',
    Component: IssueNovember2026,
  },
];
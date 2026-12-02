import IssueProductUpdate from '@/components/newsletter/IssueProductUpdate';
import IssueWinterBliss from '@/components/newsletter/IssueWinterBliss';
import IssueNovember2026 from '@/components/newsletter/IssueNovember2026';
import IssueReviewsNov29 from '@/components/newsletter/IssueReviewsNov29';
import IssueWinbackDec2 from '@/components/newsletter/IssueWinbackDec2';

// Every newsletter issue the archive can render, newest first. Add an issue here
// after writing its component and it appears on /newsletter-archive with no other
// change needed.
export const NEWSLETTER_ISSUES = [
  {
    slug: 'win-back-december-2-2026',
    date: 'December 2, 2026',
    title: 'We miss you, and here is 10% to prove it.',
    summary: 'The three win-back emails that went to lapsed customers: 10% at 30 days, 15% at 60, 20% at 180.',
    image: 'https://items-images-production.s3.us-west-2.amazonaws.com/files/b764a01145ba3e556049e4a6cd5e39b5333c599a/original.jpeg',
    imageAlt: 'Flavor Isle cheeseburger',
    Component: IssueWinbackDec2,
  },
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
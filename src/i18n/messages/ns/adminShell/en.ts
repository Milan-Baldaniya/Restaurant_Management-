// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: the admin shell (navigation, titles, sign out)

const en = {
  nav: {
    overview: 'Overview',
    orders: 'Orders',
    invoices: 'Invoices',
    menu: 'Menu',
    offers: 'Offers',
    reviews: 'Reviews',
    tables: 'Tables',
    staff: 'Staff',
    activity: 'Activity',
    settings: 'Settings',
    more: 'More',
    kitchen: 'Kitchen display',
    signOut: 'Sign out',
    label: 'Admin sections',
    collapse: 'Collapse the sidebar',
    expand: 'Expand the sidebar',
  },
  demoData: 'Demo data',
  unavailableTitle: 'We couldn’t open the back office',
  unavailableBody: 'Something went wrong while loading your restaurant. Sign out and sign in again, or try the kitchen display.',
  openKitchen: 'Open the kitchen display',
  moreTitle: 'More',
  account: { label: 'Account menu for {email}' },
  plan: { free: 'Free plan', pro: 'Pro plan' },
  moduleOffTitle: 'This section isn’t part of your plan',
  moduleOffBody: 'Ask whoever set up your restaurant to add it.',
};

export default en;

// Strings of one area of the app, one file per language (en is the source of truth; hi and gu take their type from it).
// Area: a guest rating the restaurant on the menu, and being handed to Google's review page (src/components/guest/v2/Review*.tsx).

const en = {
  card: {
    title: 'How was your meal?',
    hint: 'Tap a star to rate us',
    rated: 'You rated us {count} out of 5',
    change: 'Change',
    starsGroup: 'Your rating',
    star: '{count} out of 5 stars',
    posted: 'You posted on Google. Thank you!',
  },
  sheet: {
    title: 'Rate {name}',
    commentLabel: 'Tell us more (optional)',
    nameLabel: 'Your name (optional)',
    send: 'Send',
    close: 'Close',
  },
  ratings: {
    one: 'Poor',
    two: 'Fair',
    three: 'Good',
    four: 'Very good',
    five: 'Excellent',
  },
  done: {
    title: 'Thank you!',
    body: 'Your rating helps {name} get better.',
    google: 'Post on Google too',
    googleHint: 'Opens Google. We copy your comment so you can paste it there.',
    copied: 'Comment copied. Paste it on Google.',
    done: 'Done',
  },
  ask: {
    title: 'Did you post your review on Google?',
    body: 'We can only see that you opened Google. Tell us if you posted it.',
    yes: 'Yes, I posted',
    no: 'Not yet',
  },
  scan: {
    title: 'Scan the QR code first',
    body: 'To rate {name}, scan the QR code on your table. It takes a second.',
    close: 'OK',
  },
  errors: {
    invalid: 'Choose a star rating first.',
    throttled: 'You have already rated this restaurant today.',
    unavailable: 'Rating is not available right now.',
    network: 'Could not send. Check your connection and try again.',
  },
  header: {
    rate: 'Rate us',
    rated: 'Rated {count}/5',
  },
  more: {
    rateUs: 'Rate us',
  },
  success: {
    title: 'Enjoyed your meal?',
    action: 'Rate us',
  },
};

export default en;

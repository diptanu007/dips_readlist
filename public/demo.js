export const sampleAbout = 'A personal reading journal for keeping track of finished books and sharing a few thoughts with friends.';

export const sampleBooks = [
  ['the-long-way-home', 'The Long Way Home', 'Karen McQuestion', 'Contemporary fiction'],
  ['easily-amused', 'Easily Amused', 'Karen McQuestion', 'Romantic comedy'],
  ['a-scattered-life', 'A Scattered Life', 'Karen McQuestion', 'Contemporary fiction'],
  ['good-man-dalton', 'Good Man, Dalton', 'Karen McQuestion', 'Contemporary fiction'],
  ['the-neighbors', 'The Neighbors', 'Hannah Mary McKinnon', 'Domestic suspense'],
  ['message-in-the-sand', 'Message in the Sand', 'Hannah McKinnon', 'Contemporary fiction'],
  ['the-passenger', 'The Passenger', 'Daniel Hurst', 'Psychological thriller'],
  ['sleepless', 'Sleepless', 'Romy Hausmann', 'Psychological thriller'],
  ['dear-child', 'Dear Child', 'Romy Hausmann', 'Psychological thriller'],
  ['fight-or-flight', 'Fight or Flight', 'Fern Michaels', 'Domestic suspense'],
  ['things-not-seen', 'Things Not Seen', 'Andrew Clements', 'Science fiction']
].map(([id, title, author, genre]) => ({ id, title, author, genre, status: 'finished' }));

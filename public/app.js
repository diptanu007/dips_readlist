import firebaseConfig from './firebase-config.js';

const $ = id => document.getElementById(id);
const editor = $('editor');
const form = $('book-form');
const submit = form.querySelector('[type=submit]');
const aboutForm = $('about-form');
const aboutInput = aboutForm.elements.about;
const aboutSubmit = aboutForm.querySelector('[type=submit]');
editor.addEventListener('cancel', event => {
  if (submit.disabled) event.preventDefault();
});
const filters = ['genre', 'author', 'year'];
const demo = ['localhost', '127.0.0.1'].includes(location.hostname)
  && new URLSearchParams(location.search).has('demo');
let books = [];
let about = '';
let owner = false;
let active = false;
let editId;
let persist;
let persistAbout;
let importBooks;
let session = 0;

function message(text) {
  $('message').textContent = text;
  $('message').hidden = !text;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function monthLabel(month) {
  return new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(month + '-01T00:00:00Z'));
}

const illustratedTitles = new Set([
  'the-long-way-home',
  'easily-amused',
  'a-scattered-life',
  'good-man-dalton',
  'the-neighbors',
  'message-in-the-sand',
  'the-passenger',
  'sleepless',
  'dear-child',
  'fight-or-flight',
  'things-not-seen',
]);

function card(book) {
  const article = element('article', '', 'book');
  const cover = element('div', '', 'cover');
  cover.setAttribute('aria-hidden', 'true');
  const palette = [...book.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 5;
  cover.dataset.palette = palette;
  cover.append(element('span', book.title), element('small', book.author));
  const coverKey = book.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
  if (book.coverImage || illustratedTitles.has(coverKey)) {
    const image = document.createElement('img');
    image.className = 'cover-image';
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => image.replaceWith(cover), { once: true });
    image.src = book.coverImage || './covers/' + coverKey + '.jpeg';
    article.append(image);
  } else {
    article.append(cover);
  }
  const heading = element('div', '', 'heading');
  heading.append(element('h2', book.title));
  if (owner) {
    const edit = element('button', 'Edit');
    edit.setAttribute('aria-label', 'Edit ' + book.title);
    edit.onclick = () => openEditor(book);
    heading.append(edit);
  }
  const metadata = element('div', '', 'meta');
  if (book.author) metadata.append(element('div', book.author, 'book-author'));
  if (book.genre) metadata.append(element('div', book.genre, 'book-genre'));
  if (book.finishedMonth) metadata.append(element('div', monthLabel(book.finishedMonth)));
  article.append(heading);
  if (metadata.childElementCount) article.append(metadata);
  if (book.status === 'finished') {
    for (const [label, value] of [['One Sentence', book.overview], ['Discovery', book.opinion]]) {
      if (!value) continue;
      const paragraph = element('p', '');
      paragraph.append(element('strong', label + ' · '), document.createTextNode(value));
      article.append(paragraph);
    }
    const ratings = element('div', '', 'ratings');
    if (book.content != null) ratings.append(element('span', 'Storytelling ' + book.content + '/5'));
    if (book.engagement != null) ratings.append(element('span', 'Connection ' + book.engagement + '/5'));
    if (ratings.childElementCount) article.append(ratings);
  }
  return article;
}

function field(book, key) {
  return key === 'year' ? book.finishedMonth?.slice(0, 4) : book[key];
}

function render() {
  $('export-books').hidden = !active || !demo;
  $('import-books').hidden = !active || !owner || demo;
  $('library').hidden = !active;
  $('gate').hidden = active;
  document.querySelector('nav').hidden = !active;
  if (!active) {
    $('cards').replaceChildren();
    $('search').value = '';
    for (const key of filters) $(key).replaceChildren();
    $('count').textContent = '';
    return;
  }
  const view = ['#about', '#reading'].includes(location.hash) ? location.hash : '#home';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const home = view === '#home';
  $('title').textContent = home ? 'Reading list' : view === '#reading' ? 'Reading now' : 'About me';
  $('filters').hidden = !home;
  $('add').hidden = !owner || view === '#about';
  if (view !== '#about') aboutForm.hidden = true;
  const editingAbout = view === '#about' && !aboutForm.hidden;
  $('edit-about').hidden = !owner || view !== '#about' || editingAbout;
  $('cards').hidden = editingAbout;
  const finished = books.filter(book => book.status === 'finished')
    .sort((a, b) => (b.finishedMonth ?? '').localeCompare(a.finishedMonth ?? ''));
  for (const key of filters) {
    const select = $(key);
    const previous = select.value;
    const values = [...new Set(finished.map(book => field(book, key)).filter(Boolean))].sort();
    if (key === 'year') values.reverse();
    select.replaceChildren(new Option('All', ''), ...values.map(value => new Option(value, value)));
    if (values.includes(previous)) select.value = previous;
  }
  const query = $('search').value.trim().toLowerCase();
  const visible = home ? finished.filter(book =>
    (book.title + ' ' + book.author).toLowerCase().includes(query)
    && filters.every(key => !$(key).value || field(book, key) === $(key).value))
    : books.filter(book => book.status === 'reading').sort((a, b) => a.title.localeCompare(b.title));
  $('count').textContent = home ? visible.length + ' of ' + finished.length + ' finished' : '';
  $('cards').classList.toggle('book-grid', view !== '#about' && visible.length > 0);
  $('cards').replaceChildren(...(view === '#about'
    ? [element('article', about || 'An introduction hasn’t been added yet.', 'about-copy')]
    : visible.length ? visible.map(card)
      : [element('p', home ? 'No finished books match this view.' : 'No books are currently being read.')]));
}

$('edit-about').onclick = () => {
  if (!owner) return;
  aboutInput.value = about;
  $('about-message').hidden = true;
  aboutForm.hidden = false;
  render();
  aboutInput.focus();
};

$('cancel-about').onclick = () => {
  aboutForm.hidden = true;
  render();
  $('edit-about').focus();
};

aboutForm.onsubmit = async event => {
  event.preventDefault();
  if (!owner || aboutSubmit.disabled) return;
  const introduction = aboutInput.value.trim();
  const feedback = $('about-message');
  if (!introduction) {
    feedback.textContent = 'Enter an introduction.';
    feedback.hidden = false;
    return;
  }
  const current = session;
  aboutInput.disabled = aboutSubmit.disabled = $('cancel-about').disabled = true;
  feedback.hidden = true;
  try {
    await persistAbout(introduction);
    if (current !== session) return;
    about = introduction;
    aboutForm.hidden = true;
    render();
    if (!$('edit-about').hidden) $('edit-about').focus();
  } catch {
    if (current === session) {
      feedback.textContent = 'Couldn’t save the introduction. Try again.';
      feedback.hidden = false;
    }
  } finally {
    aboutInput.disabled = aboutSubmit.disabled = $('cancel-about').disabled = false;
  }
};

function setStatus() {
  const finished = form.elements.status.value === 'finished';
  $('finished').hidden = !finished;
  $('finished').disabled = !finished;
}

function openEditor(book) {
  form.reset();
  editId = book?.id;
  $('form-title').textContent = book ? 'Edit book' : 'Add book';
  $('save-message').textContent = '';
  if (book) {
    for (const input of form.querySelectorAll('[name]')) input.value = book[input.name] ?? '';
  } else if (location.hash === '#reading') {
    form.elements.status.value = 'reading';
  }
  setStatus();
  editor.showModal();
}

form.elements.status.onchange = setStatus;
$('add').onclick = () => openEditor();
$('cancel').onclick = () => editor.close();
for (const key of filters) $(key).onchange = render;
$('search').oninput = render;
$('clear').onclick = () => {
  $('search').value = '';
  for (const key of filters) $(key).value = '';
  render();
};
window.addEventListener('hashchange', render);

async function prepareCover(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a JPEG, PNG, or WebP image up to 10 MB.');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 480 / image.width, 640 / image.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const cover = canvas.toDataURL('image/jpeg', 0.75);
    if (cover.length > 200000) throw new Error('Cover is too large.');
    return cover;
  } catch {
    throw new Error('Couldn’t prepare this cover. Try a smaller JPEG, PNG, or WebP.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

form.onsubmit = async event => {
  event.preventDefault();
  if (!owner) return;
  const book = Object.fromEntries(new FormData(form));
  for (const key of Object.keys(book)) book[key] = book[key].trim();
  if (!book.title || !book.author || !book.genre) {
    $('save-message').textContent = 'Enter a title, author, and genre.';
    return;
  }
  if (book.status === 'finished') {
    if (book.finishedMonth && !/^[1-9][0-9]{3}-(0[1-9]|1[0-2])$/.test(book.finishedMonth)) {
      $('save-message').textContent = 'Enter the finish month in YYYY-MM format.';
      return;
    }
    for (const key of ['content', 'engagement']) {
      if (book[key]) book[key] = Number(book[key]);
    }
    for (const key of ['finishedMonth', 'overview', 'opinion', 'content', 'engagement']) {
      if (book[key] === '') delete book[key];
    }
  }
  const current = session;
  submit.disabled = true;
  $('cancel').disabled = true;
  try {
    const file = $('cover-file').files[0];
    const existing = books.find(entry => entry.id === editId)?.coverImage;
    const cover = file ? await prepareCover(file).catch(error => {
      $('save-message').textContent = error.message;
      return null;
    }) : existing;
    if (file && !cover) return;
    if (current !== session) return;
    if (cover) book.coverImage = cover;
    const id = await persist(editId, book);
    if (current !== session) return;
    books = [...books.filter(entry => entry.id !== id), { ...book, id }];
    editor.close();
    $('search').value = '';
    location.hash = book.status === 'finished' ? 'home' : 'reading';
    for (const key of filters) $(key).value = '';
    render();
    message('Book saved.');
  } catch {
    if (current === session) $('save-message').textContent = 'Couldn’t save the book. Try again.';
  } finally {
    submit.disabled = false;
    $('cancel').disabled = false;
  }
};

async function connect() {
  const base = 'https://www.gstatic.com/firebasejs/12.5.0/';
  const [app, authApi, dbApi] = await Promise.all(
    ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(file => import(base + file))
  );
  const firebase = app.initializeApp(firebaseConfig);
  const auth = authApi.getAuth(firebase);
  const db = dbApi.getFirestore(firebase);
  const ref = (collection, id) => dbApi.doc(db, collection, id);
  persist = async (id, book) => {
    const target = id ? ref('books', id) : dbApi.doc(dbApi.collection(db, 'books'));
    await dbApi.setDoc(target, book);
    return target.id;
  };
  persistAbout = introduction =>
    dbApi.setDoc(ref('settings', 'profile'), { about: introduction }, { merge: true });
  importBooks = entries => dbApi.runTransaction(db, async transaction => {
    const targets = entries.map(entry => ref('books', entry.id));
    const snapshots = await Promise.all(targets.map(target => transaction.get(target)));
    let added = 0;
    entries.forEach(({ id, ...book }, index) => {
      if (!snapshots[index].exists()) {
        transaction.set(targets[index], book);
        added++;
      }
    });
    return added;
  });
  $('signin').disabled = false;
  $('signin').onclick = async () => {
    message('');
    try { await authApi.signInWithPopup(auth, new authApi.GoogleAuthProvider()); }
    catch { message('Google sign-in couldn’t be completed. Try again.'); }
  };
  $('signout').onclick = async () => {
    try { await authApi.signOut(auth); }
    catch { message('Couldn’t sign out. Try again.'); }
  };
  authApi.onAuthStateChanged(auth, async user => {
    const current = ++session;
    active = owner = false;
    books = [];
    about = '';
    aboutForm.hidden = true;
    aboutForm.reset();
    editor.close();
    $('signout').hidden = !user;
    $('signin').hidden = !!user;
    message(user ? 'Checking your access…' : '');
    render();
    if (!user) return;
    try {
      const memberRef = ref('members', user.email);
      const membership = await dbApi.getDocFromServer(memberRef);
      if (current !== session) return;
      const role = membership.data()?.role;
      if (membership.exists() && !['owner', 'reader'].includes(role)) {
        message('This account doesn’t have access. Sign out to switch accounts.');
        return;
      }
      if (!membership.exists()) {
        const token = new URLSearchParams(location.hash.slice(1)).get('join');
        if (!token || !/^[a-f0-9]{64}$/.test(token)) {
          message('Open your shared access link to join, or sign out to switch accounts.');
          return;
        }
        try {
          await dbApi.runTransaction(db, async transaction => {
            const existing = await transaction.get(memberRef);
            if (!existing.exists()) transaction.set(memberRef, { role: 'reader', shareToken: token });
          });
        } catch (error) {
          if (error.code !== 'permission-denied') throw error;
          if (current === session) message('This access link is invalid or has expired. Ask Dip for a new link.');
          return;
        }
      }
      if (current !== session) return;
      if (location.hash.startsWith('#join=')) history.replaceState(null, '', '#home');
      const [entries, profile] = await Promise.all([
        dbApi.getDocsFromServer(dbApi.collection(db, 'books')),
        dbApi.getDocFromServer(ref('settings', 'profile'))
      ]);
      if (current !== session) return;
      owner = role === 'owner';
      books = entries.docs.map(entry => ({ ...entry.data(), id: entry.id }));
      about = profile.data()?.about ?? '';
      active = true;
      message('');
      render();
    } catch {
      if (current === session) message('Couldn’t load the reading list. Refresh to try again.');
    }
  });
}

$('export-books').onclick = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ books }, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'reading-list-launch.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

$('import-books').onclick = () => $('launch-file').click();
$('launch-file').onchange = async event => {
  const input = event.target;
  const file = input.files[0];
  input.value = '';
  if (!file || !owner || demo) return;
  $('import-books').disabled = true;
  try {
    const { books: entries } = JSON.parse(await file.text());
    if (!Array.isArray(entries) || entries.length !== 12
      || entries.some(entry => !entry || !/^[a-zA-Z0-9-]{1,100}$/.test(entry.id ?? ''))
      || new Set(entries.map(entry => entry.id)).size !== entries.length) {
      throw new Error('Choose an export containing 12 unique books.');
    }
    const added = await importBooks(entries);
    message(added + ' books imported. Refresh to see the full list.');
  } catch (error) {
    message('Import failed. Check that you selected the 12-book launch export and that its book details are valid.');
  } finally {
    $('import-books').disabled = false;
  }
};

if (demo) {
  const { sampleBooks, sampleAbout } = await import('./demo.js');
  const storageKey = 'dips-reading-list-preview-edits';
  let edits = [];
  try {
    edits = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(edits)) edits = [];
  } catch {
    edits = [];
  }
  books = [...sampleBooks.filter(book => !edits.some(edit => edit.id === book.id)), ...edits];
  const aboutKey = 'dips-reading-list-preview-about';
  about = sampleAbout;
  try {
    about = localStorage.getItem(aboutKey) ?? sampleAbout;
  } catch {
    // The preview can still display its sample introduction without storage.
  }
  persistAbout = async introduction => localStorage.setItem(aboutKey, introduction);
  active = owner = true;
  persist = async (id, book) => {
    const entry = { ...book, id: id ?? crypto.randomUUID() };
    const next = [...edits.filter(edit => edit.id !== entry.id), entry];
    localStorage.setItem(storageKey, JSON.stringify(next));
    edits = next;
    return entry.id;
  };
  message('Local preview · Edits are saved in this browser');
  render();
} else if (firebaseConfig) {
  connect().catch(() => message('Couldn’t connect to Firebase. Refresh to try again.'));
} else {
  message('Firebase configuration is required to enable sign-in.');
}

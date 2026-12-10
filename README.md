# Dip’s Reading List

## Local preview

Run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` and open
`http://127.0.0.1:8000/?demo=1`. The preview uses the books from your reading list photo and edits are saved in the current browser.

## Firebase setup

1. Create a Firebase project on Spark, register a web app, create the default Cloud Firestore database, and enable Google in Authentication → Sign-in method.
2. Replace `null` in `public/firebase-config.js` with the web app configuration shown in Project settings. Use the public web configuration only.
3. In Firestore, create a document in `members` using your Google email as the exact document ID. Set the string field `role` to `owner`.
4. Create `settings/profile` with a string field named `about` for your introduction. Use the owner account and the webpage form to add books.
5. With the Firebase CLI installed and signed in, run `firebase deploy --only firestore:rules,hosting --project PROJECT_ID`. Use the project's default Firebase Hosting URL. Add any other hostname you use for sign-in under Authentication → Settings → Authorized domains.

## Shared reader access

Create a Firestore document in `shareLinks` with a securely generated 64-character lowercase hexadecimal ID (for example, generated with `openssl rand -hex 32`). Add an `expiresAt` Firestore timestamp. Share `https://YOUR_HOST/#join=TOKEN` privately, replacing `TOKEN` with the document ID. After a verified Google sign-in, the link creates a read-only membership that remains active after the link expires.

Delete the share-link document to stop new registrations. To revoke an individual reader’s access, set their `members` document’s `role` to `blocked`. This also prevents them from joining again with an active link.

Before sharing, verify that a signed-out visitor and a Google account without a membership or link cannot read books or the profile. Use a fresh Google account to redeem the link and confirm it can browse but cannot edit. Then reopen the site without the link to confirm the membership persists.

## Launch list

On the same browser and origin where the demo shows 12 books, click **Export launch list** below the cards. The export includes browser edits and uploaded covers. After Firebase deployment, sign in as owner and use **Import launch list** with the downloaded JSON. The import writes the 12-book snapshot in one transaction and skips IDs already present. Refresh and verify the books and covers before sharing the link.

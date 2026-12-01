# Dip’s Reading List

## Project background

As a reader,I always wished to create a webpage for listing and keeping track of the books I read and what I learned from the story. Most of the books I read are fictions and few are technical papers.I started reading habits in 2021 after Covid and wanted to develop a routine of ending my day with reading.

I have already loved reading fictions and novels with characters defining personal life styles, navigating through social challenges and reflecting human choices in challenging situations.While I finish the book,I want to write a 4 sentence summary about the book and I review on contents and how intriguing it was.I want to start rating it on 1-5 scale on those 2 aspects. Contents rating will focus only on the efficiency of sharing writer's story and how much I felt connected to the story as a reader.

## Local preview

Run `python3 -m http.server 8000 --bind 127.0.0.1 --directory public` and open
`http://127.0.0.1:8000/?demo=1`. The preview uses the books from your reading list photo and edits are saved in the current browser.

## Firebase setup

1. Create a Firebase project on Spark, register a web app, create the default Cloud Firestore database, and enable Google in Authentication → Sign-in method.
2. For a different Firebase project, replace `public/firebase-config.js` with its web app configuration from Project settings. Use the public web configuration only.
3. In Firestore, create a document in `members` for each invited account, using the Google email as the exact document ID. Set the string field `role` to `owner` for your account and `reader` for everyone else. Remove a member document to revoke access. Share the site URL with the people you add.
4. Create `settings/profile` with a string field named `about` for your introduction. Use the owner account and the webpage form to add books.
5. With the Firebase CLI installed and signed in, run `firebase deploy --only firestore:rules,hosting --project PROJECT_ID`. Use the project's default Firebase Hosting URL. Add any other hostname you use for sign-in under Authentication → Settings → Authorized domains.

Before sharing, open the deployed site signed out, with an uninvited account, and with an invited reader. The first two should have no book or profile access. The reader should be able to browse and filter, with writes denied by Firestore. As owner, add a book under Reading now, edit it to Finished with both ratings, and refresh to confirm it saved.

## Launch list

On the same browser and origin where the demo shows 12 books, click **Export launch list** below the cards. The export includes browser edits and uploaded covers. After Firebase deployment, sign in as owner and use **Import launch list** with the downloaded JSON. The import writes the 12-book snapshot in one transaction and skips IDs already present. Refresh and verify the books and covers before sharing the link.

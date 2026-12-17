# SkillSprint — Responsive Web Development Lab

Four-page, framework-free HTML5/CSS3/JavaScript website.

## Pages
- index.html — Home and dynamically generated featured courses
- about.html — About and approach
- courses.html — Dynamic course cards, category filters, live search and modal details
- contact.html — Contact form with client-side validation and clear success/error states

## Run locally
Extract this ZIP file, open the skill-sprint folder in VS Code, and open index.html in a browser. Alternatively run `python -m http.server 8000` from the folder and open http://localhost:8000.

## GitHub Pages deployment
1. Sign in at https://github.com and create a public repository named webiste.
2. Upload the **contents** of this folder (not the outer folder) so index.html is in the repository root. Include style.css, main.js, README.md and .nojekyll.
3. Commit the files to the main branch.
4. Open repository Settings > Pages. Under Build and deployment select Deploy from a branch, main and / (root), then Save.
5. Wait for the deployment to complete and use the URL displayed in Settings > Pages. The usual project URL is https://YOUR-USERNAME.github.io/webiste/.
6. Test the four navigation links, responsive mobile menu, course filters and contact validation on the published URL.

## Implementation
HTML5: semantic header, nav, main, section, article, form, footer, dialog.
CSS3: Flexbox navigation, buttons and card interiors; CSS Grid for hero, course, statistics and contact layouts; responsive media queries at 900px and 650px.
JavaScript: mobile navigation, course catalog rendering, live search and filters, course detail dialog, field validation and dynamic footer year.

The contact form is a front-end demonstration. It does not send email or store submitted data.

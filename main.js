"use strict";
// Mobile navigation: manage open state and accessibility.
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}
toggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", e => { if(e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", e => { if(e.key === "Escape" && nav.classList.contains("open")) {setMenu(false);toggle.focus();} });
window.matchMedia("(min-width: 651px)").addEventListener("change", e => {if(e.matches) setMenu(false);});
document.querySelector("#year").textContent = new Date().getFullYear();

// Data-driven course cards, category filters, search and course details.
const courses = [
  {id:"html", title:"HTML5 Foundations", category:"Frontend", icon:"<>", color:"blue", level:"Beginner", duration:"4 lessons", description:"Create well-structured, accessible web pages using semantic HTML elements.", topics:["Semantic HTML", "Links and images", "Forms and inputs", "Accessible page structure"]},
  {id:"css", title:"Responsive CSS3", category:"Frontend", icon:"#", color:"green", level:"Beginner", duration:"5 lessons", description:"Design flexible, responsive layouts with CSS Flexbox, Grid and media queries.", topics:["Selectors and the box model","Flexbox","CSS Grid","Media queries","Responsive mini project"]},
  {id:"js", title:"JavaScript Essentials", category:"Frontend", icon:"JS", color:"purple", level:"Beginner", duration:"5 lessons", description:"Make your website interactive with DOM manipulation, events and validation.", topics:["Variables and functions","Arrays and objects","DOM manipulation","Event handling","Form validation"]},
  {id:"pages", title:"Deploy with GitHub Pages", category:"Deployment", icon:"↗", color:"orange", level:"Beginner", duration:"3 lessons", description:"Use Git and GitHub to publish your first static website on the web.", topics:["Git repositories","Push project files","Configure GitHub Pages"]}
];
function makeCard(course, featured=false) {
  const card = document.createElement("article");
  card.className = "card";
  // All data here is a fixed, developer-authored course catalog.
  card.innerHTML = `<span class="course-icon ${course.color}" aria-hidden="true"></span><h3>${course.title}</h3><p>${course.description}</p><div class="meta">${course.level} · ${course.duration}</div>${featured ? '<a class="text-link" href="courses.html">Explore courses →</a>' : '<button class="text-link" type="button">View course →</button>'}`;
  card.querySelector(".course-icon").textContent = course.icon;
  if(!featured) card.querySelector("button").addEventListener("click", () => showDetails(course));
  return card;
}
const featured = document.querySelector("#featured-courses");
if(featured) courses.slice(0,3).forEach(course => featured.append(makeCard(course,true)));
const grid = document.querySelector("#course-grid");
let category = "All";
function renderCourses() {
  const query = document.querySelector("#course-search").value.trim().toLowerCase();
  const matches = courses.filter(c => (category === "All" || c.category === category) && [c.title,c.description,c.category,...c.topics].join(" ").toLowerCase().includes(query));
  grid.replaceChildren(...matches.map(c => makeCard(c)));
  document.querySelector("#result-count").textContent = `${matches.length} course${matches.length === 1 ? "" : "s"} available`;
  document.querySelector("#empty-state").hidden = matches.length !== 0;
}
function showDetails(course) {
  const dialog = document.querySelector("#course-details");
  document.querySelector("#detail-content").innerHTML = `<span class="eyebrow">${course.category} · ${course.level}</span><h2>${course.title}</h2><p>${course.description}</p><h3>What you'll learn</h3><ul>${course.topics.map(topic => `<li>${topic}</li>`).join("")}</ul><p>Suggested outline: ${course.duration}. This demo provides course overviews, not complete lessons.</p>`;
  dialog.showModal();
}
if(grid) {
  document.querySelectorAll(".filter").forEach(button => button.addEventListener("click", () => {
    category = button.dataset.category;
    document.querySelectorAll(".filter").forEach(b => {b.classList.toggle("active", b === button); b.setAttribute("aria-pressed", String(b === button));});
    renderCourses();
  }));
  document.querySelector("#course-search").addEventListener("input",renderCourses);
  document.querySelector(".dialog-close").addEventListener("click", () => document.querySelector("#course-details").close());
  renderCourses();
}

// Validate the contact form locally. No backend or data transmission.
const form = document.querySelector("#contact-form");
if(form) {
  const checks = {
    name: v => v.length >= 2 ? "" : "Please enter at least 2 characters.",
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Please enter a valid email address.",
    subject: v => v.length >= 3 ? "" : "Please enter at least 3 characters.",
    message: v => v.length >= 10 ? "" : "Please enter at least 10 characters."
  };
  const status = document.querySelector("#form-status");
  function validate(field) {
    const error = checks[field.name](field.value.trim());
    field.setAttribute("aria-invalid", String(Boolean(error)));
    document.querySelector("#"+field.name+"-error").textContent = error;
    return !error;
  }
  Object.keys(checks).forEach(name => {
    const field = form.elements[name];
    field.addEventListener("blur", () => validate(field));
    field.addEventListener("input", () => {status.hidden=true; if(field.getAttribute("aria-invalid")==="true") validate(field);});
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const invalid = Object.keys(checks).map(name => form.elements[name]).filter(field => !validate(field));
    if(invalid.length) {status.hidden=true; invalid[0].focus(); return;}
    status.textContent="Your message passed validation! This is a static demo, so no message was sent.";
    status.hidden=false;
    form.reset();
    Object.keys(checks).forEach(name => form.elements[name].removeAttribute("aria-invalid"));
  });
}

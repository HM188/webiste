CREATE TABLE IF NOT EXISTS users (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name VARCHAR(80) NOT NULL CHECK (length(trim(name)) >= 2),
 email VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(email)),
 password_hash TEXT NOT NULL,
 role VARCHAR(8) NOT NULL DEFAULT 'user' CHECK (role IN ('admin','user')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS courses (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 title VARCHAR(100) NOT NULL UNIQUE,
 category VARCHAR(40) NOT NULL CHECK (category IN ('Frontend','Deployment','Backend','Database')),
 description TEXT NOT NULL CHECK (length(trim(description)) >= 10),
 level VARCHAR(20) NOT NULL CHECK (level IN ('Beginner','Intermediate','Advanced')),
 lessons INTEGER NOT NULL CHECK (lessons BETWEEN 1 AND 200),
 topics TEXT[] NOT NULL DEFAULT '{}',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS enrollments (
 user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
 enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id, course_id)
);
CREATE TABLE IF NOT EXISTS sessions (
 id UUID PRIMARY KEY,
 user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS courses_category ON courses(category);
CREATE TABLE IF NOT EXISTS contacts (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 name VARCHAR(80) NOT NULL, email VARCHAR(254) NOT NULL,
 subject VARCHAR(120) NOT NULL, message TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS app_migrations (key TEXT PRIMARY KEY);
WITH seed AS (INSERT INTO app_migrations(key) VALUES ('courses-v1') ON CONFLICT DO NOTHING RETURNING key)
INSERT INTO courses(title,category,description,level,lessons,topics)
SELECT v.title,v.category,v.description,v.level,v.lessons,v.topics
FROM (VALUES
 ('HTML5 Foundations','Frontend','Create well-structured, accessible web pages using semantic HTML elements.','Beginner',4,ARRAY['Semantic HTML','Links and images','Forms','Accessibility']),
 ('Responsive CSS3','Frontend','Design flexible layouts with Flexbox, Grid and responsive media queries.','Beginner',5,ARRAY['Box model','Flexbox','CSS Grid','Media queries','Responsive project']),
 ('JavaScript Essentials','Frontend','Make websites interactive with DOM manipulation, events and form validation.','Beginner',5,ARRAY['Variables','Arrays','DOM','Events','Validation']),
 ('Deploy with GitHub Pages','Deployment','Use Git and GitHub to publish a static website.','Beginner',3,ARRAY['Git repositories','Push files','GitHub Pages'])
) AS v(title,category,description,level,lessons,topics) CROSS JOIN seed ON CONFLICT(title) DO NOTHING;

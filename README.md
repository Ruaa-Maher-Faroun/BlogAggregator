Gator – RSS Feed Aggregator CLI

Gator is a command-line application that aggregates RSS feeds and stores posts in a PostgreSQL database.
It allows users to add feeds, follow feeds, fetch posts continuously, and browse posts directly from the terminal.

Requirements

To run this project you need:

Node.js (v18+)

PostgreSQL

npm

Git

Installation

Clone the repository:

git clone https://github.com/YOUR_USERNAME/gator.git
cd gator

Install dependencies:

npm install
Database Setup

Create a PostgreSQL database:

createdb gator

Run migrations:

npx drizzle-kit generate
npx drizzle-kit migrate
Config File

Create a config file at:

~/.gatorconfig.json

Example:

{
  "db_url": "postgres://postgres:postgres@localhost:5432/gator?sslmode=disable"
}

This file stores:

the database connection string

the currently logged-in user

Running the CLI

Run commands using:

npm run start <command>

Example:

npm run start register lane
Commands
Register a user

Creates a new user and logs them in.

npm run start register <username>

Example:

npm run start register lane
Login

Logs in as an existing user.

npm run start login <username>
Add Feed

Adds a new RSS feed and automatically follows it.

npm run start addfeed "<feed name>" "<feed url>"

Example:

npm run start addfeed "Hacker News" "https://news.ycombinator.com/rss"
Follow a Feed

Follow an existing feed by URL.

npm run start follow "<feed url>"
Unfollow a Feed

Stop following a feed.

npm run start unfollow "<feed url>"
List Feeds

Shows all feeds stored in the database.

npm run start feeds
List Users

Shows all users and indicates the currently logged-in user.

npm run start users
Show Followed Feeds

Lists all feeds the current user follows.

npm run start following
Browse Posts

Displays recent posts from feeds the user follows.

Default limit: 2 posts

npm run start browse

Custom limit:

npm run start browse 10
Run the Aggregator

Continuously fetches feeds and stores posts.

npm run start agg 30s

Example durations:

1s
10s
1m
1h

Stop the aggregator with:

Ctrl + C
Example RSS Feeds

You can test the program with:

https://news.ycombinator.com/rss
https://techcrunch.com/feed/
https://www.boot.dev/blog/index.xml
Technologies Used

TypeScript

Node.js

PostgreSQL

Drizzle ORM

fast-xml-parser
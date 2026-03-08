import { setUser } from "./config";
import { createUser, getUserByName } from "./lib/db/queries/users";
import { resetUsers } from "./lib/db/queries/users";
import { getUsers } from "./lib/db/queries/users";
import { readConfig } from "./config";
import { fetchFeed } from "./rss";
import type { Feed, User } from "./schema";
import {  getFeedByUrl,createFeed,getFeeds } from "./lib/db/queries/feeds";
import { createFeedFollow, getFeedFollowsForUser } from "./lib/db/queries/feedFollows";
import { deleteFeedFollow } from "./lib/db/queries/feedFollows";
import { scrapeFeeds } from "./lib/db/queries/scrape";
import { getPostsForUser } from "./lib/db/queries/posts";
export type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;

export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

export const handlerLogin: CommandHandler = async (cmdName: string, ...args: string[]) => {
  if (args.length === 0) {
    throw new Error("username is required");
  }

  const username = args[0];
  const user = await getUserByName(username);

  if (!user) {
    throw new Error("user does not exist");
  }

  setUser(username);
  console.log(`User set to ${username}`);
};

export const handlerRegister: CommandHandler = async (cmdName: string, ...args: string[]) => {
  if (args.length === 0) {
    throw new Error("username is required");
  }

  const username = args[0];

  const existingUser = await getUserByName(username);
  if (existingUser) {
    throw new Error("user already exists");
  }

  const user = await createUser(username);
  setUser(username);

  console.log(`User created: ${username}`);
  console.log(user);
};
export const handlerReset: CommandHandler = async (cmdName: string, ...args: string[]) => {
  await resetUsers();
  console.log("Users table reset.");
};

export const handlerUsers: CommandHandler = async (cmdName: string, ...args: string[]) => {
  const allUsers = await getUsers();
  const config = readConfig();

  for (const user of allUsers) {
    if (user.name === config.currentUserName) {
      console.log(`* ${user.name} (current)`);
    } else {
      console.log(`* ${user.name}`);
    }
  }
};


export function printFeed(feed: Feed, user: User) {
  console.log(`id: ${feed.id}`);
  console.log(`createdAt: ${feed.createdAt}`);
  console.log(`updatedAt: ${feed.updatedAt}`);
  console.log(`name: ${feed.name}`);
  console.log(`url: ${feed.url}`);
  console.log(`userId: ${feed.userId}`);
  console.log(`userName: ${user.name}`);
}

export const handlerAddFeed: UserCommandHandler = async (cmdName: string,user:User, ...args: string[]) => {
  if (args.length < 2) {
    throw new Error("name and url are required");
  }

  const [name, url] = args;

  
  if (!user) {
    throw new Error("user not found");
  }

  const feed = await createFeed(name, url, user.id);
printFeed(feed, user);

const follow = await createFeedFollow(user.id, feed.id);
console.log(`${follow.userName} is now following ${follow.feedName}`);
};
export const handlerFeeds: CommandHandler = async (cmdName: string, ...args: string[]) => {
  const allFeeds = await getFeeds();

  for (const feed of allFeeds) {
    console.log(`Name: ${feed.feedName}`);
    console.log(`URL: ${feed.feedUrl}`);
    console.log(`User: ${feed.userName}`);
    console.log();
  }
};


export const handlerFollow: UserCommandHandler = async (cmdName: string, user:User,...args: string[]) => {
  if (args.length < 1) {
    throw new Error("url is required");
  }

  const url = args[0];
  
  if (!user) {
    throw new Error("current user not found");
  }

  const feed = await getFeedByUrl(url);
  if (!feed) {
    throw new Error("feed not found");
  }

  const result = await createFeedFollow(user.id, feed.id);
  console.log(`${result.userName} is now following ${result.feedName}`);
};

export const handlerFollowing: UserCommandHandler = async (
  cmdName: string,
  user: User,
  ...args: string[]
) => {
  const follows = await getFeedFollowsForUser(user.id);

  for (const follow of follows) {
    console.log(follow.feedName);
  }
};
export function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName: string, ...args: string[]) => {
    const config = readConfig();

    if (!config.currentUserName) {
      throw new Error("no current user");
    }

    const user = await getUserByName(config.currentUserName);

    if (!user) {
      throw new Error(`User ${config.currentUserName} not found`);
    }

    await handler(cmdName, user, ...args);
  };
}

export const handlerUnfollow: UserCommandHandler = async (
  cmdName: string,
  user: User,
  ...args: string[]
) => {
  if (args.length < 1) {
    throw new Error("url is required");
  }

  const url = args[0];

  await deleteFeedFollow(user.id, url);
  console.log(`Unfollowed ${url}`);
};

export function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);

  if (!match) {
    throw new Error("invalid duration");
  }

  const value = parseInt(match[1]);
  const unit = match[2];

  switch (unit) {
    case "ms":
      return value;
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    default:
      throw new Error("invalid duration");
  }
}

export const handlerAgg: CommandHandler = async (cmdName: string, ...args: string[]) => {
  if (args.length < 1) {
    throw new Error("time_between_reqs is required");
  }

  const timeBetweenRequests = parseDuration(args[0]);

  console.log(`Collecting feeds every ${args[0]}`);

  const handleError = (err: unknown) => {
    console.error(err);
  };

  scrapeFeeds().catch(handleError);

  const interval = setInterval(() => {
    scrapeFeeds().catch(handleError);
  }, timeBetweenRequests);

  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("Shutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
};


export const handlerBrowse: UserCommandHandler = async (
  cmdName: string,
  user: User,
  ...args: string[]
) => {
  let limit = 2;

  if (args.length > 0) {
    const parsed = parseInt(args[0]);
    if (isNaN(parsed)) {
      throw new Error("limit must be a number");
    }
    limit = parsed;
  }

  const userPosts = await getPostsForUser(user.id, limit);

  for (const post of userPosts) {
    console.log(`Title: ${post.title}`);
    console.log(`URL: ${post.url}`);
    if (post.description) {
      console.log(`Description: ${post.description}`);
    }
    if (post.publishedAt) {
      console.log(`Published: ${post.publishedAt}`);
    }
    console.log();
  }
};
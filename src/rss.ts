import { XMLParser } from "fast-xml-parser";

export type RSSFeed = {
  channel: {
    title: string;
    link: string;
    description: string;
    item: RSSItem[];
  };
};

export type RSSItem = {
  title: string;
  link: string;
  description: string;
  pubDate: string;
};

export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
  try {
    const response = await fetch(feedURL, {
      headers: {
        "User-Agent": "gator",
      },
    });

    const xml = await response.text();

    const parser = new XMLParser();
    const parsed = parser.parse(xml);

    if (!parsed.rss || !parsed.rss.channel) {
      throw new Error("invalid RSS feed: missing channel");
    }

    const channel = parsed.rss.channel;

    if (
      typeof channel.title !== "string" ||
      typeof channel.link !== "string" ||
      typeof channel.description !== "string"
    ) {
      throw new Error("invalid RSS feed: missing channel metadata");
    }

    let rawItems: any[] = [];

    if (channel.item) {
      rawItems = Array.isArray(channel.item) ? channel.item : [channel.item];
    }

    const items: RSSItem[] = [];

    for (const rawItem of rawItems) {
      if (
        typeof rawItem.title !== "string" ||
        typeof rawItem.link !== "string" ||
        typeof rawItem.description !== "string" ||
        typeof rawItem.pubDate !== "string"
      ) {
        continue;
      }

      items.push({
        title: rawItem.title,
        link: rawItem.link,
        description: rawItem.description,
        pubDate: rawItem.pubDate,
      });
    }

    return {
      channel: {
        title: channel.title,
        link: channel.link,
        description: channel.description,
        item: items,
      },
    };
  } catch (err) {
    throw new Error(`failed to fetch feed: ${feedURL}`);
  }
}
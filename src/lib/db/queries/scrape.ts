import { getNextFeedToFetch, markFeedFetched } from "../queries/feeds";
import { fetchFeed } from "../../../rss";
import { createPost } from "./posts";

export async function scrapeFeeds() {
  const nextFeed = await getNextFeedToFetch();

  if (!nextFeed) {
    console.log("No feeds to fetch.");
    return;
  }

  console.log(`Fetching feed: ${nextFeed.name}`);

  try {
    await markFeedFetched(nextFeed.id);

    const feed = await fetchFeed(nextFeed.url);

    for (const item of feed.channel.item) {
      try {
        await createPost(
          item.title,
          item.link,
          item.description ?? null,
          parsePublishedAt(item.pubDate),
          nextFeed.id
        );
        console.log(`Saved post: ${item.title}`);
      } catch {
        console.log(`Skipping post: ${item.title}`);
      }
    }
  } catch (err) {
    console.error(`Error scraping ${nextFeed.url}`);
  }
}
function parsePublishedAt(dateStr: string): Date | null {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) {
    return null;
  }
  return date;
}
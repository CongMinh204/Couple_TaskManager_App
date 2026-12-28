/**
 * Music for focus sessions: the files are public/music/<id>.mp3, their sources and licences are in
 * public/music/credits.txt. Settings store the ids the owner left out, so an id never changes. Those of the winter come
 * first at Christmas.
 */
export const SONGS = [
  { id: "april-showers", title: "April Showers", by: "HoliznaCC0", length: "2:07" },
  { id: "kids", title: "Kids", by: "HoliznaCC0", length: "3:14" },
  { id: "2-hour-delay", title: "2 Hour Delay", by: "HoliznaCC0", length: "2:11" },
  { id: "first-snow", title: "First Snow", by: "HoliznaCC0", length: "2:54", winter: true },
  { id: "sense-of-purpose", title: "Sense Of Purpose", by: "HoliznaCC0", length: "2:02" },
  { id: "deja-vu", title: "Deja Vu", by: "HoliznaCC0", length: "2:04" },
  { id: "winter-blues", title: "Winter Blues", by: "HoliznaCC0", length: "3:43", winter: true },
  { id: "snow-drift", title: "Snow Drift", by: "HoliznaCC0", length: "2:53", winter: true },
  { id: "fire-place", title: "Fire Place", by: "HoliznaCC0", length: "2:50", winter: true },
  { id: "love", title: "Love", by: "HoliznaCC0", length: "3:07" },
  { id: "spring-at-last", title: "Spring At Last", by: "HoliznaCC0", length: "2:17" },
  { id: "anxiety", title: "Anxiety", by: "HoliznaCC0", length: "2:21" },
  { id: "take-me-higher", title: "Take Me Higher", by: "Jahzzar · CC BY-SA 4.0", length: "2:55" },
  { id: "little-chance", title: "Little Chance", by: "Jahzzar · CC BY-SA 4.0", length: "3:57" },
  { id: "please-listen-carefully", title: "Please Listen Carefully", by: "Jahzzar · CC BY-SA 4.0", length: "2:10" },
  { id: "hachiko", title: "Hachiko", by: "The Kyoto Connection · CC BY-SA 3.0", length: "3:05" },
  { id: "something-elated", title: "Something Elated", by: "Broke For Free · CC BY 3.0", length: "3:55" },
  { id: "snowing", title: "Snowing", by: "Peter Rudenko · CC BY 3.0", length: "2:22", winter: true },
  { id: "gymnopedie-no-1", title: "Gymnopédie No. 1", by: "Kevin MacLeod · CC BY 3.0", length: "3:07" },
  { id: "something-in-the-air", title: "Something In The Air", by: "HoliznaCC0", length: "2:12" },
  { id: "vintage", title: "Vintage", by: "HoliznaCC0", length: "2:54" },
  { id: "laundry-on-the-wire", title: "Laundry On The Wire", by: "HoliznaCC0", length: "3:00" },
  { id: "morning-coffee", title: "Morning Coffee", by: "HoliznaCC0", length: "3:12" },
  { id: "everything-you-ever-dreamed", title: "Everything You Ever Dreamed", by: "HoliznaCC0", length: "3:40" },
  { id: "trying-something-new", title: "Trying Something New", by: "Purrple Cat · CC BY-SA 4.0", length: "2:50" },
  { id: "cold-and-rainy", title: "Cold & Rainy", by: "Purrple Cat · CC BY-SA 4.0", length: "2:43" },
  { id: "going-to-be-a-good-day", title: "It's Going To Be A Good Day", by: "Purrple Cat · CC BY-SA 4.0", length: "2:18" },
  { id: "coffee-jelly", title: "Coffee Jelly", by: "Purrple Cat · CC BY 4.0", length: "2:09" },
  { id: "strawberry-lemonade", title: "Strawberry Lemonade", by: "Purrple Cat · CC BY 4.0", length: "2:36" },
  { id: "ice-skating", title: "Ice Skating", by: "Purrple Cat · CC BY 4.0", length: "2:27", winter: true },
] as const;

export type Song = (typeof SONGS)[number];
export type SongId = Song["id"];

export const SONG_IDS = SONGS.map((s) => s.id) as [SongId, ...SongId[]];

export const songUrl = (id: SongId) => `/music/${id}.mp3`;

/** How many of them play: the ones not left out, or all of them when every one is. */
export const songsPlayed = (skipped: readonly unknown[]) => SONGS.length - skipped.length || SONGS.length;

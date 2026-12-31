// The addresses of YouTube's own players, with the settings the app wants.
//
// The captions are turned off on purpose: a match video's own subtitles are a different language from the app's
// English, and the person watching with a remote has no way to find the caption button in time.

/** The video's own address on YouTube, for the app's web player. */
export function embedUrl(videoId: string): string {
  const params = ["autoplay=1", "playsinline=1", "rel=0", "cc_load_policy=0", "modestbranding=1"];
  return `https://www.youtube.com/embed/${videoId}?${params.join("&")}`;
}

/** The thumbnail YouTube draws for the video. */
export function thumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

/** The video's own page, for the app's native player. */
export function watchUrl(videoId: string): string {
  return `https://m.youtube.com/watch?v=${videoId}`;
}

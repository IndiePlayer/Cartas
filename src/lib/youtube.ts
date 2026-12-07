export function getYouTubeVideoId(src: string): string | null {
  const parsedUrl = /^https?:\/\/([^/?#]+)([^?#]*)(?:\?([^#]*))?/i.exec(src);
  if (!parsedUrl) return null;

  const host = parsedUrl[1].toLowerCase().replace(/^www\./, "");
  const path = parsedUrl[2].split("/").filter(Boolean);
  const query = new URLSearchParams(parsedUrl[3] ?? "");
  let videoId: string | null = null;

  if (host === "youtu.be") {
    videoId = path[0] ?? null;
  } else if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    if (path[0] === "shorts" || path[0] === "embed" || path[0] === "live") {
      videoId = path[1] ?? null;
    } else if (path[0] === "watch") {
      videoId = query.get("v");
    }
  }

  return videoId && /^[\w-]{11}$/.test(videoId) ? videoId : null;
}

// ===== Instagram API — instagram-scraper21 =====
const IG_HOST = 'instagram-scraper21.p.rapidapi.com';
const IG_KEY  = '88ea41289fmsh6875d75930c0ee0p1f675bjsndba1f520c619';

/**
 * Fetch Instagram profile info by username.
 * Uses instagram-scraper21 API.
 */
export async function fetchInstagramProfile(username) {
  const clean = username.trim().replace('@', '');

  // Try primary endpoint: user info
  const endpoints = [
    `https://${IG_HOST}/api/v1/user/info?username=${encodeURIComponent(clean)}`,
    `https://${IG_HOST}/api/v1/profile?username_or_id_or_url=${encodeURIComponent(clean)}`,
    `https://${IG_HOST}/api/v1/users/search?q=${encodeURIComponent(clean)}`
  ];

  const headers = {
    'Content-Type': 'application/json',
    'x-rapidapi-host': IG_HOST,
    'x-rapidapi-key': IG_KEY
  };

  let lastErr;
  for (const url of endpoints) {
    try {
      const res = await fetch(url, { method: 'GET', headers });
      if (!res.ok) continue;
      const data = await res.json();
      const u = data?.data?.user || data?.data || data?.user || data;

      return {
        username:   u.username   || clean,
        fullName:   u.full_name  || u.fullName || clean,
        followers:  u.follower_count  || u.followers_count || u.followers || 0,
        following:  u.following_count || u.following || 0,
        profilePic: u.profile_pic_url_hd || u.profile_pic_url || u.profilePic || '',
        isPrivate:  u.is_private || false,
        bio:        u.biography  || u.bio || ''
      };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr || new Error('Profile fetch failed');
}

/**
 * Ping the API to test connectivity.
 * curl --request GET \
 *   --url https://instagram-scraper21.p.rapidapi.com/api/v1/ping \
 *   --header 'Content-Type: application/json' \
 *   --header 'x-rapidapi-host: instagram-scraper21.p.rapidapi.com' \
 *   --header 'x-rapidapi-key: 88ea41289fmsh6875d75930c0ee0p1f675bjsndba1f520c619'
 */
export async function pingInstagramAPI() {
  const res = await fetch(`https://${IG_HOST}/api/v1/ping`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'x-rapidapi-host': IG_HOST,
      'x-rapidapi-key': IG_KEY
    }
  });
  return res.ok;
}

/**
 * Fetch comments for a post by pk.
 */
export async function fetchPostComments(pk = '3511510130787749851') {
  const res = await fetch(
    `https://${IG_HOST}/api/v1/posts/comments?pk=${encodeURIComponent(pk)}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-rapidapi-host': IG_HOST,
        'x-rapidapi-key': IG_KEY
      }
    }
  );
  if (!res.ok) throw new Error(`Comments fetch failed: ${res.status}`);
  return await res.json();
}

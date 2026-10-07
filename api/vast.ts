// Vercel Serverless Function for /api/vast endpoint
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const DEFAULT_HILLTOP_VAST_URL =
    'https://crookedagreement.com/dXmoF.z/dcGYNvv_Z/G/Uo/ye/mk9cutZCUllgkUPgTgcH0DOuDpY/wbM/z-c-tAN/znQL4FNWjRAC0kMbQF';

  const GOOGLE_IMA_TEST_VAST_URL =
    'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/single_ad_samples&sz=640x480&ciu_szs=300x250%2C728x90&gdfp_req=1&output=vast&unviewed_position_start=1&env=vp&impl=s&cust_params=sample_ct%3Dlinear';

  const mode = (typeof req.query.mode === 'string' ? req.query.mode.toLowerCase() : '').trim();
  const vastUrl =
    mode === 'test'
      ? `${GOOGLE_IMA_TEST_VAST_URL}&correlator=${Date.now()}`
      : DEFAULT_HILLTOP_VAST_URL;

  function cleanCData(str: string): string {
    if (!str) return '';
    let cleaned = str.trim();
    while (cleaned.includes('<![CDATA[') || cleaned.includes(']]>')) {
      cleaned = cleaned.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1').trim();
    }
    return cleaned;
  }

  function cleanUrlString(str: string): string {
    return cleanCData(str).replace(/[\r\n\t\s]/g, '').trim();
  }

  function isValidHttpUrl(url?: string | null): boolean {
    if (!url) return false;
    const trimmed = url.trim();
    return (
      (trimmed.startsWith('http://') || trimmed.startsWith('https://')) &&
      !trimmed.includes('googleads.github.io') &&
      !trimmed.includes('example.com')
    );
  }

  function parseDurationToSeconds(durStr: string): number {
    if (!durStr) return 15;
    const parts = durStr.trim().split(':').map((p) => parseFloat(p));
    if (parts.length === 3) {
      return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
    } else if (parts.length === 2) {
      return (parts[0] || 0) * 60 + (parts[1] || 0);
    } else if (!isNaN(Number(durStr))) {
      return Number(durStr);
    }
    return 15;
  }

  function parseVastXml(xml: string) {
    if (!xml || !xml.includes('<VAST')) {
      return { success: false, error: 'Invalid VAST XML returned', noAd: true };
    }

    const impressionUrls: string[] = [];
    const impRegex = /<Impression[^>]*>(.*?)<\/Impression>/gis;
    let impMatch;
    while ((impMatch = impRegex.exec(xml)) !== null) {
      const url = cleanUrlString(impMatch[1]);
      if (url && url.startsWith('http')) impressionUrls.push(url);
    }

    // 2. BEST MEDIAFILE EXTRACTION: loop over all MediaFile nodes and select mp4
    const mediaFiles: Array<{ url: string; type: string; width: number; height: number }> = [];
    const mediaRegex = /<MediaFile([^>]*)>(.*?)<\/MediaFile>/gis;
    let mediaMatch;
    while ((mediaMatch = mediaRegex.exec(xml)) !== null) {
      const attrs = mediaMatch[1] || '';
      const rawUrl = mediaMatch[2] || '';
      const url = cleanUrlString(rawUrl);
      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        const typeMatch = attrs.match(/type=["'](.*?)["']/i);
        const widthMatch = attrs.match(/width=["'](.*?)["']/i);
        const heightMatch = attrs.match(/height=["'](.*?)["']/i);
        const type = (typeMatch ? typeMatch[1] : '').toLowerCase();
        mediaFiles.push({
          url,
          type: type || 'video/mp4',
          width: widthMatch ? parseInt(widthMatch[1], 10) || 640 : 640,
          height: heightMatch ? parseInt(heightMatch[1], 10) || 360 : 360,
        });
      }
    }

    const mp4Files = mediaFiles.filter((m) => {
      const isMp4Type = m.type.toLowerCase().includes('mp4');
      const isMp4Url = m.url.toLowerCase().split('?')[0].endsWith('.mp4') || m.url.toLowerCase().includes('.mp4');
      return isMp4Type || isMp4Url;
    });

    const chosenMedia =
      mp4Files.find((m) => m.height <= 720 && m.height >= 360) ||
      mp4Files[0] ||
      mediaFiles.find((m) => m.type.includes('video')) ||
      mediaFiles[0];

    // 1. DYNAMIC VAST CLICKTHROUGH EXTRACTION:
    // Extract <ClickThrough> specifically inside <VideoClicks> tag
    let clickThrough: string | undefined = undefined;
    const videoClicksMatch = xml.match(/<VideoClicks[^>]*>([\s\S]*?)<\/VideoClicks>/i);
    if (videoClicksMatch) {
      const ctMatch = videoClicksMatch[1].match(/<ClickThrough[^>]*>([\s\S]*?)<\/ClickThrough>/i);
      if (ctMatch) {
        const cleaned = cleanUrlString(ctMatch[1]);
        if (isValidHttpUrl(cleaned)) {
          clickThrough = cleaned;
        }
      }
    }
    if (!clickThrough) {
      const anyCtMatch = xml.match(/<ClickThrough[^>]*>([\s\S]*?)<\/ClickThrough>/i);
      if (anyCtMatch) {
        const cleaned = cleanUrlString(anyCtMatch[1]);
        if (isValidHttpUrl(cleaned)) {
          clickThrough = cleaned;
        }
      }
    }

    const clickTracking: string[] = [];
    const clickTrackRegex = /<ClickTracking[^>]*>(.*?)<\/ClickTracking>/gis;
    let ctMatch;
    while ((ctMatch = clickTrackRegex.exec(xml)) !== null) {
      const url = cleanUrlString(ctMatch[1]);
      if (url && url.startsWith('http')) clickTracking.push(url);
    }

    const durationMatch = xml.match(/<Duration[^>]*>(.*?)<\/Duration>/is);
    const duration = durationMatch ? parseDurationToSeconds(durationMatch[1]) : 15;

    const skipMatch = xml.match(/skipoffset=["'](.*?)["']/i);
    const skipOffset = skipMatch ? parseDurationToSeconds(skipMatch[1]) : 5;

    const trackingEvents: Record<string, string[]> = {};
    const trackRegex = /<Tracking\s+event=["'](.*?)["'][^>]*>(.*?)<\/Tracking>/gis;
    let tMatch;
    while ((tMatch = trackRegex.exec(xml)) !== null) {
      const eventName = tMatch[1].trim();
      const url = cleanUrlString(tMatch[2]);
      if (url && url.startsWith('http')) {
        if (!trackingEvents[eventName]) trackingEvents[eventName] = [];
        trackingEvents[eventName].push(url);
      }
    }

    const titleMatch = xml.match(/<AdTitle[^>]*>(.*?)<\/AdTitle>/is);
    const title = titleMatch ? cleanCData(titleMatch[1]) : 'HilltopAds Video';

    if (!chosenMedia || !chosenMedia.url) {
      return { success: false, error: 'No playable MediaFile found in VAST XML', noAd: true };
    }

    return {
      success: true,
      videoUrl: chosenMedia.url,
      mediaFiles,
      duration,
      skipOffset: Math.min(skipOffset, duration),
      clickThrough,
      clickTracking,
      impressionUrls,
      trackingEvents,
      title,
    };
  }

  // 1. HANDLE VAST WRAPPERS & REDIRECTS (Recursive fetch up to max 3 redirects)
  try {
    let currentUrl = vastUrl;
    let redirectsCount = 0;
    const maxRedirects = 3;

    const accumulatedImpressions: string[] = [];
    const accumulatedClickTracking: string[] = [];
    const accumulatedTrackingEvents: Record<string, string[]> = {};
    let fallbackClickThrough = '';

    while (redirectsCount <= maxRedirects) {
      const response = await fetch(currentUrl, {
        headers: {
          'User-Agent':
            req.headers['user-agent'] ||
            'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
          Referer: req.headers['referer'] || req.headers['origin'] || 'https://blockyflap.game',
          Accept: 'application/xml, text/xml, */*',
        },
      });

      if (!response.ok) {
        break;
      }

      const xml = await response.text();
      if (!xml || !xml.includes('<VAST')) {
        break;
      }

      const impRegex = /<Impression[^>]*>(.*?)<\/Impression>/gis;
      let impMatch;
      while ((impMatch = impRegex.exec(xml)) !== null) {
        const u = cleanUrlString(impMatch[1]);
        if (u && u.startsWith('http') && !accumulatedImpressions.includes(u)) {
          accumulatedImpressions.push(u);
        }
      }

      const ctDocMatch = xml.match(/<VideoClicks[^>]*>([\s\S]*?)<\/VideoClicks>/i) || xml.match(/<ClickThrough[^>]*>([\s\S]*?)<\/ClickThrough>/i);
      if (ctDocMatch) {
        const ctInner = ctDocMatch[0].match(/<ClickThrough[^>]*>([\s\S]*?)<\/ClickThrough>/i);
        if (ctInner) {
          const u = cleanUrlString(ctInner[1]);
          if (isValidHttpUrl(u)) fallbackClickThrough = u;
        }
      }

      // Check MediaFile
      if (/<MediaFile[^>]*>/i.test(xml)) {
        const parsed: any = parseVastXml(xml);
        if (parsed.success && parsed.videoUrl) {
          const resolvedClickThrough = parsed.clickThrough || (fallbackClickThrough && isValidHttpUrl(fallbackClickThrough) ? fallbackClickThrough : undefined);
          return res.status(200).json({
            ...parsed,
            impressionUrls: Array.from(new Set([...accumulatedImpressions, ...(parsed.impressionUrls || [])])),
            clickTracking: Array.from(new Set([...accumulatedClickTracking, ...(parsed.clickTracking || [])])),
            clickThrough: resolvedClickThrough,
            trackingEvents: {
              ...accumulatedTrackingEvents,
              ...(parsed.trackingEvents || {}),
            },
          });
        }
      }

      // Check Wrapper URI
      const wrapperTagMatch = xml.match(/<VASTAdTagURI[^>]*>(.*?)<\/VASTAdTagURI>/is);
      if (wrapperTagMatch) {
        const nextUrl = cleanUrlString(wrapperTagMatch[1]);
        if (nextUrl && nextUrl.startsWith('http') && redirectsCount < maxRedirects) {
          currentUrl = nextUrl;
          redirectsCount++;
          continue;
        }
      }

      break;
    }

    if (mode === 'test') {
      return res.status(200).json({
        success: true,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        clickThrough: undefined,
        duration: 15,
        skipOffset: 10,
        title: 'Sample Video Ad',
        mode: 'test',
      });
    }

    return res.status(200).json({
      success: false,
      noAd: true,
      error: 'No ad available right now, try again later',
    });
  } catch (err: any) {
    if (mode === 'test') {
      return res.status(200).json({
        success: true,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        clickThrough: undefined,
        duration: 15,
        skipOffset: 10,
        title: 'Sample Video Ad',
        mode: 'test',
      });
    }
    return res.status(200).json({
      success: false,
      noAd: true,
      error: 'No ad available right now, try again later',
    });
  }
}

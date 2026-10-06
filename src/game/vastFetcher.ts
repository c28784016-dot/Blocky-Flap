// VAST 3.0 Video Ad Fetcher & DOMParser Engine for Mobile Android APK (TWA) & Web

export interface ParsedVastAd {
  success: boolean;
  videoUrl?: string;
  duration?: number;
  skipOffset?: number;
  clickThrough?: string;
  clickTracking?: string[];
  impressionUrls?: string[];
  trackingEvents?: Record<string, string[]>;
  title?: string;
  mode?: string;
  fallback?: boolean;
  noAd?: boolean;
  error?: string;
}

export const DEFAULT_HILLTOP_VAST_URL =
  'https://crookedagreement.com/dXmoF.z/dcGYNvv_Z/G/Uo/ye/mk9cutZCUllgkUPgTgcH0DOuDpY/wbM/z-c-tAN/znQL4FNWjRAC0kMbQF';

export const GOOGLE_IMA_TEST_VAST_URL =
  'https://pubads.g.doubleclick.net/gampad/ads?iu=/21775744923/external/single_ad_samples&sz=640x480&ciu_szs=300x250%2C728x90&gdfp_req=1&output=vast&unviewed_position_start=1&env=vp&impl=s&cust_params=sample_ct%3Dlinear';

export const CLIENT_FALLBACK_VIDEO_AD: ParsedVastAd = {
  success: true,
  videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  clickThrough: 'https://googleads.github.io/googleads-ima-html5/vsi/',
  duration: 15,
  skipOffset: 10,
  title: 'Google Partner Sample Ad',
  mode: 'test',
};

// 2. BEST MEDIAFILE EXTRACTION HELPER: Trim whitespace, newlines, and CDATA tags
export function cleanVastUrl(str?: string | null): string {
  if (!str) return '';
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1')
    .replace(/[\r\n\t\s]/g, '')
    .trim();
}

export function cleanCDataText(str?: string | null): string {
  if (!str) return '';
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1')
    .trim();
}

function parseDurationSeconds(durStr?: string | null): number {
  if (!durStr) return 15;
  const cleaned = cleanCDataText(durStr);
  const parts = cleaned.split(':').map((p) => parseFloat(p));
  if (parts.length === 3) {
    return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
  } else if (parts.length === 2) {
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  } else if (!isNaN(Number(cleaned)) && Number(cleaned) > 0) {
    return Number(cleaned);
  }
  return 15;
}

interface ParsedVastDocument {
  mediaFileUrl?: string;
  wrapperUri?: string;
  duration?: number;
  skipOffset?: number;
  clickThrough?: string;
  clickTracking: string[];
  impressionUrls: string[];
  trackingEvents: Record<string, string[]>;
  title?: string;
}

// 1 & 2. DOMParser XML Parser with Best MediaFile selection and Wrapper detection
export function parseVastXmlWithDOMParser(xmlString: string): ParsedVastDocument {
  const result: ParsedVastDocument = {
    clickTracking: [],
    impressionUrls: [],
    trackingEvents: {},
  };

  if (!xmlString || typeof xmlString !== 'string' || !xmlString.includes('<VAST')) {
    return result;
  }

  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, 'text/xml');

    const parserErrors = xmlDoc.getElementsByTagName('parsererror');
    if (parserErrors.length > 0) {
      console.warn('[VAST DOMParser] XML contains parsererror tags');
    }

    // A. Impression URLs
    const impNodes = xmlDoc.getElementsByTagName('Impression');
    for (let i = 0; i < impNodes.length; i++) {
      const u = cleanVastUrl(impNodes[i].textContent);
      if (u && (u.startsWith('http://') || u.startsWith('https://'))) {
        if (!result.impressionUrls.includes(u)) {
          result.impressionUrls.push(u);
        }
      }
    }

    // B. MediaFiles extraction (Loop through all <MediaFile> nodes)
    const mediaNodes = xmlDoc.getElementsByTagName('MediaFile');
    const mediaCandidates: Array<{
      url: string;
      type: string;
      width: number;
      height: number;
      isMp4: boolean;
    }> = [];

    for (let i = 0; i < mediaNodes.length; i++) {
      const node = mediaNodes[i];
      const rawUrl = node.textContent || '';
      const url = cleanVastUrl(rawUrl);

      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        const typeAttr = (node.getAttribute('type') || '').toLowerCase().trim();
        const width = parseInt(node.getAttribute('width') || '0', 10) || 640;
        const height = parseInt(node.getAttribute('height') || '0', 10) || 360;

        const urlWithoutQuery = url.split('?')[0].toLowerCase();
        const isMp4Type = typeAttr.includes('mp4') || typeAttr === 'video/mp4';
        const isMp4Ext = urlWithoutQuery.endsWith('.mp4') || url.toLowerCase().includes('.mp4');
        const isMp4 = isMp4Type || isMp4Ext;

        mediaCandidates.push({
          url,
          type: typeAttr || 'video/mp4',
          width,
          height,
          isMp4,
        });
      }
    }

    // Best MediaFile selection: prioritize type="video/mp4" or URL ending in .mp4
    if (mediaCandidates.length > 0) {
      const mp4List = mediaCandidates.filter((m) => m.isMp4);
      const chosen =
        mp4List.find((m) => m.height <= 720 && m.height >= 360) ||
        mp4List[0] ||
        mediaCandidates.find((m) => m.type.includes('video')) ||
        mediaCandidates[0];

      if (chosen && chosen.url) {
        result.mediaFileUrl = chosen.url;
      }
    }

    // C. 1. HANDLE VAST WRAPPERS: Check for <VASTAdTagURI> if no valid MediaFile found
    if (!result.mediaFileUrl) {
      const wrapperNodes = xmlDoc.getElementsByTagName('VASTAdTagURI');
      for (let i = 0; i < wrapperNodes.length; i++) {
        const u = cleanVastUrl(wrapperNodes[i].textContent);
        if (u && (u.startsWith('http://') || u.startsWith('https://'))) {
          result.wrapperUri = u;
          break;
        }
      }
    }

    // D. ClickThrough
    const clickThroughNodes = xmlDoc.getElementsByTagName('ClickThrough');
    if (clickThroughNodes.length > 0) {
      const ct = cleanVastUrl(clickThroughNodes[0].textContent);
      if (ct && (ct.startsWith('http://') || ct.startsWith('https://'))) {
        result.clickThrough = ct;
      }
    }

    // E. ClickTracking
    const ctTrackNodes = xmlDoc.getElementsByTagName('ClickTracking');
    for (let i = 0; i < ctTrackNodes.length; i++) {
      const u = cleanVastUrl(ctTrackNodes[i].textContent);
      if (u && (u.startsWith('http://') || u.startsWith('https://'))) {
        if (!result.clickTracking.includes(u)) {
          result.clickTracking.push(u);
        }
      }
    }

    // F. Tracking Events
    const trackingNodes = xmlDoc.getElementsByTagName('Tracking');
    for (let i = 0; i < trackingNodes.length; i++) {
      const node = trackingNodes[i];
      const eventName = (node.getAttribute('event') || '').trim();
      const u = cleanVastUrl(node.textContent);
      if (eventName && u && (u.startsWith('http://') || u.startsWith('https://'))) {
        if (!result.trackingEvents[eventName]) {
          result.trackingEvents[eventName] = [];
        }
        if (!result.trackingEvents[eventName].includes(u)) {
          result.trackingEvents[eventName].push(u);
        }
      }
    }

    // G. Duration
    const durNodes = xmlDoc.getElementsByTagName('Duration');
    if (durNodes.length > 0) {
      result.duration = parseDurationSeconds(durNodes[0].textContent);
    }

    // H. SkipOffset
    const linearNodes = xmlDoc.getElementsByTagName('Linear');
    if (linearNodes.length > 0) {
      const skipAttr = linearNodes[0].getAttribute('skipoffset');
      if (skipAttr) {
        result.skipOffset = parseDurationSeconds(skipAttr);
      }
    }

    // I. Title
    const titleNodes = xmlDoc.getElementsByTagName('AdTitle');
    if (titleNodes.length > 0) {
      result.title = cleanCDataText(titleNodes[0].textContent) || 'HilltopAds Video';
    }
  } catch (err) {
    console.error('[VAST DOMParser] Error parsing VAST document:', err);
  }

  return result;
}

// 1. RECURSIVE WRAPPER RESOLUTION (Max 3 redirects)
export async function resolveClientVastChain(
  initialUrl: string,
  maxRedirects = 3
): Promise<ParsedVastAd> {
  let currentUrl = initialUrl;
  let redirectsCount = 0;

  const accumulatedImpressions: string[] = [];
  const accumulatedClickTracking: string[] = [];
  const accumulatedTrackingEvents: Record<string, string[]> = {};
  let finalClickThrough = '';
  let finalTitle = 'HilltopAds Video';
  let finalDuration = 15;
  let finalSkipOffset = 10;

  while (redirectsCount <= maxRedirects) {
    console.log(`[VAST Fetcher] Fetching VAST XML step ${redirectsCount + 1}/${maxRedirects + 1}: ${currentUrl}`);

    let xmlText = '';
    try {
      const res = await fetch(currentUrl, {
        headers: {
          Accept: 'application/xml, text/xml, */*',
        },
      });

      if (!res.ok) {
        console.warn(`[VAST Fetcher] HTTP error ${res.status} from ${currentUrl}`);
        break;
      }
      xmlText = await res.text();
    } catch (fetchErr) {
      console.warn('[VAST Fetcher] Direct fetch error (likely CORS):', fetchErr);
      break;
    }

    if (!xmlText || !xmlText.includes('<VAST')) {
      console.warn('[VAST Fetcher] Response is not valid VAST XML');
      break;
    }

    const doc = parseVastXmlWithDOMParser(xmlText);

    // Accumulate tracking
    doc.impressionUrls.forEach((u) => {
      if (!accumulatedImpressions.includes(u)) accumulatedImpressions.push(u);
    });
    doc.clickTracking.forEach((u) => {
      if (!accumulatedClickTracking.includes(u)) accumulatedClickTracking.push(u);
    });
    Object.entries(doc.trackingEvents).forEach(([event, urls]) => {
      if (!accumulatedTrackingEvents[event]) accumulatedTrackingEvents[event] = [];
      urls.forEach((u) => {
        if (!accumulatedTrackingEvents[event].includes(u)) {
          accumulatedTrackingEvents[event].push(u);
        }
      });
    });

    if (doc.clickThrough) finalClickThrough = doc.clickThrough;
    if (doc.title) finalTitle = doc.title;
    if (doc.duration) finalDuration = doc.duration;
    if (doc.skipOffset) finalSkipOffset = doc.skipOffset;

    // Check if we found a valid MediaFile (.mp4)
    if (doc.mediaFileUrl) {
      console.log(`[VAST Fetcher] Successfully extracted MediaFile URL: ${doc.mediaFileUrl}`);
      return {
        success: true,
        videoUrl: doc.mediaFileUrl,
        duration: finalDuration,
        skipOffset: finalSkipOffset,
        clickThrough: finalClickThrough,
        clickTracking: accumulatedClickTracking,
        impressionUrls: accumulatedImpressions,
        trackingEvents: accumulatedTrackingEvents,
        title: finalTitle,
      };
    }

    // If NO MediaFile found, follow <VASTAdTagURI> (Wrapper)
    if (doc.wrapperUri && redirectsCount < maxRedirects) {
      console.log(`[VAST Fetcher] Following VAST wrapper URI (${redirectsCount + 1}/${maxRedirects}): ${doc.wrapperUri}`);
      currentUrl = doc.wrapperUri;
      redirectsCount++;
      continue;
    }

    break;
  }

  return {
    success: false,
    noAd: true,
    error: 'No ad available right now, try again later',
  };
}

// Master Fetcher: calls `/api/vast` proxy first, with fallback to DOMParser recursive resolution
export async function fetchVastVideoAd(adMode: 'test' | 'live'): Promise<ParsedVastAd> {
  console.log(`[VAST Ad] Requesting ad metadata (mode=${adMode})...`);

  // 1. Try server proxy endpoint
  try {
    const res = await fetch(`/api/vast?mode=${adMode}`);
    if (res.ok) {
      const text = await res.text();
      let data: any = null;

      try {
        data = JSON.parse(text);
      } catch {
        // If server returned raw XML instead of JSON, parse with DOMParser
        if (text.includes('<VAST')) {
          console.log('[VAST Ad] Endpoint returned VAST XML, parsing with DOMParser...');
          const doc = parseVastXmlWithDOMParser(text);
          if (doc.mediaFileUrl) {
            return {
              success: true,
              videoUrl: doc.mediaFileUrl,
              duration: doc.duration || 15,
              skipOffset: doc.skipOffset || 10,
              clickThrough: doc.clickThrough,
              clickTracking: doc.clickTracking,
              impressionUrls: doc.impressionUrls,
              trackingEvents: doc.trackingEvents,
              title: doc.title,
              mode: adMode,
            };
          } else if (doc.wrapperUri) {
            return await resolveClientVastChain(doc.wrapperUri, 3);
          }
        }
      }

      if (data) {
        if (data.noAd || data.error === 'NO_AD_AVAILABLE' || (!data.videoUrl && !data.success)) {
          return {
            success: false,
            noAd: true,
            error: data.error || 'No ad available right now, try again later',
          };
        }

        const url = (data.videoUrl || '').trim();
        if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
          return {
            ...data,
            videoUrl: url,
            mode: adMode,
          };
        }
      }
    }
  } catch (proxyErr) {
    console.warn('[VAST Ad] Proxy endpoint request failed, attempting direct resolution:', proxyErr);
  }

  // 2. Direct client fallback with DOMParser
  const targetTagUrl =
    adMode === 'live'
      ? DEFAULT_HILLTOP_VAST_URL
      : `${GOOGLE_IMA_TEST_VAST_URL}&correlator=${Date.now()}`;

  const resolvedDirect = await resolveClientVastChain(targetTagUrl, 3);
  if (resolvedDirect.success && resolvedDirect.videoUrl) {
    return {
      ...resolvedDirect,
      mode: adMode,
    };
  }

  // 3. For test mode only, allow safe sample fallback if network test tag is unavailable
  if (adMode === 'test') {
    console.log('[VAST Ad] Using Google sample video fallback for test mode');
    return {
      ...CLIENT_FALLBACK_VIDEO_AD,
      mode: 'test',
    };
  }

  return {
    success: false,
    noAd: true,
    error: 'No ad available right now, try again later',
  };
}

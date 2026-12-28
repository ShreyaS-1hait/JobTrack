const API_BASE_URL = 'https://jobtrack-c9iq.onrender.com';
const WEB_APP_URL = 'https://jobtrack-seven-xi.vercel.app/?from=extension';
const API_BASE = `${API_BASE_URL}/api`;
const API_JOBS_ENDPOINT = `${API_BASE}/jobs`;
const API_LOGIN_ENDPOINT = `${API_BASE}/auth/login`;
const API_REGISTER_ENDPOINT = `${API_BASE}/auth/register`;
const API_ME_ENDPOINT = `${API_BASE}/auth/me`;

const TRACKING_PARAMS = new Set([
  'src',
  'source',
  'ref',
  'refid',
  'referrer',
  'trk',
  'trackingid',
  'ebp',
  'fbclid',
  'gclid',
  'alternatechannel',
  'gh_jid',
  'tk',
  'advn',
  'from',
  'fromage',
  'xpse',
  'vjs',
]);
const PRESERVED_PARAMS = new Set([
  'jk',
  'vjk',
  'currentjobid',
  'jl',
  'joblistingid',
]);
const GENERIC_TITLES = new Set([
  'jobs',
  'job search',
  'linkedin',
  'indeed',
  'glassdoor',
  'wellfound',
  'angellist',
  'hiringcafe',
  'hiring.cafe',
  'himalayas',
  'y combinator',
  'y combinator jobs',
  'work at a startup',
  'we work remotely',
  'welcome to the jungle',
  'ziprecruiter',
  'naukri',
  'naukri.com',
  'internshala',
  'home',
  'feed',
  'careers',
]);
const PORTAL_NAMES = new Set([
  'linkedin',
  'indeed',
  'glassdoor',
  'wellfound',
  'angellist',
  'hiringcafe',
  'hiring.cafe',
  'himalayas',
  'y combinator',
  'y combinator jobs',
  'work at a startup',
  'we work remotely',
  'welcome to the jungle',
  'ziprecruiter',
  'naukri',
  'naukri.com',
  'internshala',
]);

const INDEED_HOST_RE =
  /^(?:[a-z0-9-]+\.)*indeed\.(?:com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2,3})$/;
const GLASSDOOR_HOST_RE =
  /^(?:[a-z0-9-]+\.)*glassdoor\.(?:com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2,3})$/;
const SITE_SUFFIX_RE =
  /\s*[\|\-–]\s*(LinkedIn|Indeed(?:\.[a-z.]+)?|Glassdoor(?:\.[a-z.]+)?|Wellfound|AngelList|HiringCafe|hiring\.cafe|Himalayas|Y Combinator(?: Jobs)?|Work at a Startup|We Work Remotely|Welcome to the Jungle|ZipRecruiter|Naukri(?:\.com)?|Internshala)\s*$/i;

function setBanner(el, type, message) {
  el.className = `status-banner is-visible is-${type}`;
  el.textContent = message;
}

function clearBanner(el) {
  el.className = 'status-banner';
  el.textContent = '';
}

function isHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function isGenericTitle(title) {
  const normalized = normalizeText(title).toLowerCase();
  return !normalized || GENERIC_TITLES.has(normalized);
}

function isExperienceText(value) {
  const text = normalizeText(value);
  if (!text) return false;
  return /\b\d+\s*(?:[-–to]+\s*\d+\+?\s*)?(?:years?|yrs?)\b|\bexp(?:erience)?\b|\bfresher\b/i.test(
    text
  );
}

// Chrome storage helpers for authToken & authUser
function getStoredAuth() {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) {
      resolve({ authToken: '', authUser: null });
      return;
    }
    chrome.storage.local.get(['authToken', 'authUser'], (result) => {
      resolve({
        authToken: typeof result?.authToken === 'string' ? result.authToken : '',
        authUser: result?.authUser || null,
      });
    });
  });
}

function setStoredAuth(authToken, authUser) {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) {
      resolve();
      return;
    }
    chrome.storage.local.set({ authToken, authUser }, () => resolve());
  });
}

function clearStoredAuth() {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) {
      resolve();
      return;
    }
    chrome.storage.local.remove(['authToken', 'authUser'], () => resolve());
  });
}

async function parseJsonSafe(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function extractApiError(data, status, fallback) {
  const fieldErrors =
    data?.errors && typeof data.errors === 'object'
      ? Object.values(data.errors).join(' ')
      : '';
  return fieldErrors || data?.message || `${fallback} (HTTP ${status}).`;
}

function detectPlatform(url) {
  if (!url) return 'Other';
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();

    if (host === 'hiring.cafe' || host.endsWith('.hiring.cafe')) {
      return 'HiringCafe';
    }
    if (
      host === 'wellfound.com' ||
      host.endsWith('.wellfound.com') ||
      host === 'angel.co' ||
      host.endsWith('.angel.co')
    ) {
      return 'Wellfound';
    }
    if (host === 'himalayas.app' || host.endsWith('.himalayas.app')) {
      return 'Himalayas';
    }
    if (
      host === 'workatastartup.com' ||
      host.endsWith('.workatastartup.com') ||
      ((host === 'ycombinator.com' || host.endsWith('.ycombinator.com')) &&
        (/^\/jobs(\/|$)/.test(path) || /^\/companies\/[^/]+\/jobs(\/|$)/.test(path)))
    ) {
      return 'Y Combinator Jobs';
    }
    if (host === 'weworkremotely.com' || host.endsWith('.weworkremotely.com')) {
      return 'We Work Remotely';
    }
    if (
      host === 'welcometothejungle.com' ||
      host.endsWith('.welcometothejungle.com')
    ) {
      return 'Welcome to the Jungle';
    }
    if (host === 'ziprecruiter.com' || host.endsWith('.ziprecruiter.com')) {
      return 'ZipRecruiter';
    }
    if (INDEED_HOST_RE.test(host)) {
      return 'Indeed';
    }
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
      return 'LinkedIn';
    }
    if (GLASSDOOR_HOST_RE.test(host)) {
      return 'Glassdoor';
    }
    if (host === 'naukri.com' || host.endsWith('.naukri.com')) {
      return 'Naukri';
    }
    if (host === 'internshala.com' || host.endsWith('.internshala.com')) {
      return 'Internshala';
    }
    return 'Other';
  } catch {
    return 'Other';
  }
}

function cleanJobUrl(rawUrl) {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return rawUrl.trim();
    }

    const host = parsed.hostname.toLowerCase();
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
      const currentJobId = parsed.searchParams.get('currentJobId');
      if (currentJobId && /^\d+$/.test(currentJobId)) {
        return `https://www.linkedin.com/jobs/view/${currentJobId}`;
      }

      const viewMatch = parsed.pathname.match(/\/jobs\/view\/(\d+)/);
      if (viewMatch) {
        return `https://www.linkedin.com/jobs/view/${viewMatch[1]}`;
      }
    }

    for (const key of [...parsed.searchParams.keys()]) {
      const lowerKey = key.toLowerCase();
      if (PRESERVED_PARAMS.has(lowerKey)) continue;
      if (lowerKey.startsWith('utm_') || TRACKING_PARAMS.has(lowerKey)) {
        parsed.searchParams.delete(key);
      }
    }

    return parsed.toString();
  } catch {
    return rawUrl.trim();
  }
}

function cleanGenericTitle(rawTitle) {
  const cleaned = normalizeText(rawTitle).replace(SITE_SUFFIX_RE, '').trim();
  return isGenericTitle(cleaned) ? '' : cleaned;
}

function isPortalName(value) {
  return PORTAL_NAMES.has(normalizeText(value).toLowerCase());
}

function companyFromSlug(slug) {
  const cleaned = decodeURIComponent(slug || '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function extractCompanyFromUrl(rawUrl, platform) {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    const path = parsed.pathname;

    if (
      platform === 'Y Combinator Jobs' ||
      platform === 'Welcome to the Jungle' ||
      platform === 'Himalayas' ||
      platform === 'Wellfound'
    ) {
      const match = path.match(/\/compan(?:y|ies)\/([^/]+)/i);
      if (match && match[1]) {
        return companyFromSlug(match[1]);
      }
    }

    return '';
  } catch {
    return '';
  }
}

function parseTitleByPlatform(rawTitle, platform) {
  const base = normalizeText(rawTitle);
  if (!base) return { jobTitle: '', company: '' };

  const stripSuffix = () => base.replace(SITE_SUFFIX_RE, '').trim();

  const splitAt = (text) => {
    const inAtMatch = text.match(/^(.+?)\s+(?:in\s+.+?\s+)?at\s+(.+)$/i);
    if (!inAtMatch) return null;
    const jobTitle = normalizeText(inAtMatch[1]);
    const company = normalizeText(inAtMatch[2]);
    return {
      jobTitle: !isGenericTitle(jobTitle) ? jobTitle : '',
      company: !isGenericTitle(company) && !isPortalName(company) ? company : '',
    };
  };

  if (platform === 'LinkedIn') {
    const stripped = base.replace(/\s*\|\s*LinkedIn\s*$/i, '').trim();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };
    if (stripped.includes('|')) {
      const parts = stripped.split('|').map(normalizeText).filter(Boolean);
      return {
        jobTitle: parts[0] && !isGenericTitle(parts[0]) ? parts[0] : '',
        company:
          parts[1] && !isGenericTitle(parts[1]) && !isPortalName(parts[1])
            ? parts[1]
            : '',
      };
    }
    return { jobTitle: stripped, company: '' };
  }

  if (platform === 'Indeed') {
    // Typical shapes: "<Role> - <Company> - <Location> - Indeed.com" or "<Role> - <Location> - Indeed"
    const stripped = stripSuffix();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };
    const parts = stripped
      .split(/\s+-\s+/)
      .map(normalizeText)
      .filter((part) => part && !isPortalName(part));
    if (parts.length >= 2) {
      return {
        jobTitle: !isGenericTitle(parts[0]) ? parts[0] : '',
        company: parts.length >= 2 && !isGenericTitle(parts[1]) ? parts[1] : '',
      };
    }
    return splitAt(stripped) || { jobTitle: stripped, company: '' };
  }

  if (platform === 'Glassdoor') {
    // Typical shapes: "<Company> hiring <Role> Job in ... | Glassdoor" or "<Role> - <Company> | Glassdoor"
    const stripped = stripSuffix();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };

    const hiringMatch = stripped.match(
      /^(.+?)\s+hiring\s+(.+?)(?:\s+Job\s+in\s+.+)?$/i
    );
    if (hiringMatch) {
      const company = normalizeText(hiringMatch[1]);
      const jobTitle = normalizeText(hiringMatch[2]);
      return {
        jobTitle: !isGenericTitle(jobTitle) ? jobTitle : '',
        company: !isGenericTitle(company) && !isPortalName(company) ? company : '',
      };
    }

    if (stripped.includes('|')) {
      const parts = stripped.split('|').map(normalizeText).filter(Boolean);
      return {
        jobTitle: parts[0] && !isGenericTitle(parts[0]) ? parts[0] : '',
        company:
          parts[1] && !isGenericTitle(parts[1]) && !isPortalName(parts[1])
            ? parts[1]
            : '',
      };
    }

    const dashParts = stripped.split(/\s+-\s+/).map(normalizeText).filter(Boolean);
    if (dashParts.length >= 2) {
      return {
        jobTitle: !isGenericTitle(dashParts[0]) ? dashParts[0] : '',
        company: !isGenericTitle(dashParts[1]) && !isPortalName(dashParts[1]) ? dashParts[1] : '',
      };
    }

    return splitAt(stripped) || { jobTitle: stripped, company: '' };
  }

  if (platform === 'We Work Remotely') {
    // Typical WWR shape: "<Company>: <Role> - We Work Remotely"
    const stripped = stripSuffix();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };

    const colonMatch = stripped.match(/^([^:]{2,60}):\s+(.+)$/);
    if (colonMatch) {
      const company = normalizeText(colonMatch[1]);
      const jobTitle = normalizeText(colonMatch[2]);
      return {
        jobTitle: !isGenericTitle(jobTitle) ? jobTitle : '',
        company: !isGenericTitle(company) && !isPortalName(company) ? company : '',
      };
    }

    return splitAt(stripped) || { jobTitle: stripped, company: '' };
  }

  if (platform === 'Welcome to the Jungle') {
    const stripped = stripSuffix();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };

    const atParsed = splitAt(stripped);
    if (atParsed) return atParsed;

    const dashParts = stripped.split(/\s+[\|\-–]\s+/).map(normalizeText).filter(Boolean);
    if (dashParts.length >= 2) {
      return {
        jobTitle: !isGenericTitle(dashParts[0]) ? dashParts[0] : '',
        company:
          !isGenericTitle(dashParts[1]) && !isPortalName(dashParts[1])
            ? dashParts[1]
            : '',
      };
    }

    return { jobTitle: stripped, company: '' };
  }

  if (
    platform === 'HiringCafe' ||
    platform === 'Himalayas' ||
    platform === 'Y Combinator Jobs' ||
    platform === 'ZipRecruiter' ||
    platform === 'Wellfound'
  ) {
    const stripped = stripSuffix();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };

    const jobInAt = stripped.match(/^(.+?)\s+Job\s+in\s+.+?\s+at\s+(.+)$/i);
    if (jobInAt) {
      const jobTitle = normalizeText(jobInAt[1]);
      const company = normalizeText(jobInAt[2]);
      return {
        jobTitle: !isGenericTitle(jobTitle) ? jobTitle : '',
        company: !isGenericTitle(company) && !isPortalName(company) ? company : '',
      };
    }

    const atParsed = splitAt(stripped);
    if (atParsed) return atParsed;

    const sepParts = stripped.split(/\s+[\|\-–]\s+/).map(normalizeText).filter(Boolean);
    if (sepParts.length >= 2) {
      return {
        jobTitle: !isGenericTitle(sepParts[0]) ? sepParts[0] : '',
        company:
          !isGenericTitle(sepParts[1]) && !isPortalName(sepParts[1])
            ? sepParts[1]
            : '',
      };
    }

    return { jobTitle: stripped, company: '' };
  }

  if (platform === 'Naukri') {
    // Typical shape: "<Role> - <Location> - <Company> - <Exp> - Naukri.com"
    const stripped = base.replace(/\s*[\|\-–]\s*Naukri(\.com)?\s*$/i, '').trim();
    const parts = stripped
      .split(/\s+-\s+/)
      .map(normalizeText)
      .filter(Boolean);

    if (parts.length === 0) return { jobTitle: '', company: '' };

    const jobTitle = parts[0] && !isGenericTitle(parts[0]) ? parts[0] : '';
    const nonExpRest = parts
      .slice(1)
      .filter((part) => !isExperienceText(part) && !isGenericTitle(part));

    let company = '';
    if (parts.length >= 4 && nonExpRest.length >= 2) {
      // <Role>, <Location>, <Company>[, ...]
      company = nonExpRest[1];
    } else if (nonExpRest.length >= 2) {
      company = nonExpRest[nonExpRest.length - 1];
    } else if (nonExpRest.length === 1) {
      company = nonExpRest[0];
    }

    return { jobTitle, company };
  }

  if (platform === 'Internshala') {
    const stripped = base.replace(/\s*[\|\-–]\s*Internshala\s*$/i, '').trim();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };

    return splitAt(stripped) || { jobTitle: stripped, company: '' };
  }

  return { jobTitle: '', company: '' };
}

// Self-contained DOM extractor injected via chrome.scripting.executeScript
function scrapePageJobData(platform) {
  const clean = (value) =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

  const ignored = new Set([
    'jobs',
    'job search',
    'linkedin',
    'indeed',
    'glassdoor',
    'wellfound',
    'angellist',
    'hiringcafe',
    'hiring.cafe',
    'himalayas',
    'y combinator',
    'y combinator jobs',
    'work at a startup',
    'we work remotely',
    'welcome to the jungle',
    'ziprecruiter',
    'naukri',
    'naukri.com',
    'internshala',
    'home',
    'feed',
    'careers',
  ]);

  const isValidText = (value) => {
    const text = clean(value);
    return Boolean(text && !ignored.has(text.toLowerCase()));
  };

  const getMeta = (selectors) => {
    for (const selector of selectors) {
      const content = clean(document.querySelector(selector)?.getAttribute('content'));
      if (content) return content;
    }
    return '';
  };

  const pickFirst = (selectors, filter = false) => {
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      for (const el of elements) {
        const text = clean(el?.textContent);
        if (text && (!filter || isValidText(text))) {
          return text;
        }
      }
    }
    return '';
  };

  let jobTitle = '';
  let company = '';
  let metaTitle = '';

  // Layer 1: JSON-LD JobPosting schema (all platforms, including @graph arrays)
  const isJobPosting = (node) => {
    if (!node || typeof node !== 'object') return false;
    const type = node['@type'];
    if (typeof type === 'string') return type.toLowerCase() === 'jobposting';
    if (Array.isArray(type)) {
      return type.some(
        (item) => typeof item === 'string' && item.toLowerCase() === 'jobposting'
      );
    }
    return false;
  };

  const findJobPosting = (node) => {
    if (!node) return null;
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = findJobPosting(item);
        if (found) return found;
      }
      return null;
    }
    if (typeof node !== 'object') return null;
    if (isJobPosting(node)) return node;
    if (Array.isArray(node['@graph'])) {
      return findJobPosting(node['@graph']);
    }
    return null;
  };

  const ldScripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of ldScripts) {
    try {
      const parsed = JSON.parse(script.textContent || '');
      const posting = findJobPosting(parsed);
      if (posting) {
        if (!jobTitle && isValidText(posting.title)) {
          jobTitle = clean(posting.title);
        }
        const org = posting.hiringOrganization;
        const orgName =
          typeof org === 'string' ? clean(org) : clean(org?.name);
        if (!company && orgName && isValidText(orgName)) {
          company = orgName;
        }
        if (jobTitle && company) break;
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // Layer 2: OpenGraph / meta tags (skip portal names for company)
  if (!jobTitle || !company) {
    metaTitle = getMeta([
      'meta[property="og:title"]',
      'meta[name="twitter:title"]',
      'meta[name="title"]',
    ]);

    if (!company) {
      const siteName = getMeta([
        'meta[property="og:site_name"]',
        'meta[name="application-name"]',
      ]);
      if (siteName && isValidText(siteName)) {
        company = siteName;
      }
    }
  }

  // Layer 3: Per-platform DOM selectors if either field is still empty
  const platformSelectors = {
    LinkedIn: {
      title: [
        '.job-details-jobs-unified-top-card__job-title h1',
        '.job-details-jobs-unified-top-card__job-title',
        '.jobs-unified-top-card__job-title h1',
        '.jobs-unified-top-card__job-title',
      ],
      company: [
        '.job-details-jobs-unified-top-card__company-name a',
        '.job-details-jobs-unified-top-card__company-name',
        '.jobs-unified-top-card__company-name a',
        '.jobs-unified-top-card__company-name',
      ],
    },
    Indeed: {
      title: [
        '[data-testid="jobsearch-JobInfoHeader-title"]',
        'h1.jobsearch-JobInfoHeader-title',
        'h2.jobsearch-JobInfoHeader-title',
        'h1',
      ],
      company: [
        '[data-testid="inlineHeader-companyName"] a',
        '[data-testid="inlineHeader-companyName"]',
        '[data-company-name="true"]',
        '.jobsearch-CompanyInfoContainer a',
      ],
    },
    Glassdoor: {
      title: [
        '[data-test="job-title"]',
        '[data-testid="job-title"]',
        'h1[id^="jd-job-title"]',
        'h1',
      ],
      company: [
        '[data-test="employer-name"]',
        '[data-testid="employer-name"]',
        '[class*="EmployerProfile_employerName"]',
        '[class*="employerName"]',
      ],
    },
    Wellfound: {
      title: ['[data-test="JobTitle"]', 'h1'],
      company: [
        'a[href^="/company/"]',
        'header a[href*="/company/"]',
        '[class*="companyName"]',
      ],
    },
    HiringCafe: {
      title: ['[class*="job-title"]', 'h1'],
      company: [
        '[class*="company-name"]',
        '[class*="companyName"]',
        '[class*="employer"]',
        'a[href*="company"]',
      ],
    },
    Himalayas: {
      title: ['h1'],
      company: [
        'a[href^="/companies/"]',
        '[class*="company-name"]',
        '[data-testid*="company"]',
      ],
    },
    'Y Combinator Jobs': {
      title: ['h1', '.company-name + div'],
      company: [
        'a[href^="/companies/"]',
        '.company-name',
        '.ycdc-card-title',
        'div[class*="company"] a',
      ],
    },
    'We Work Remotely': {
      title: ['.listing-header-container h1', 'h1'],
      company: [
        '.company-card h2 a',
        '.company-card h2',
        '.listing-header-container h2 a',
        'a[href^="/company/"]',
      ],
    },
    'Welcome to the Jungle': {
      title: ['[data-testid="job-metadata-block"] h1', 'h1'],
      company: [
        '[data-testid="job-company-name"]',
        'a[href*="/companies/"] span',
        'a[href*="/companies/"]',
      ],
    },
    ZipRecruiter: {
      title: ['[data-testid="job-title"]', 'h1'],
      company: [
        '[data-testid="company-name"]',
        'a[href*="/co/"]',
        '[class*="hiring_company"]',
        'a[class*="company"]',
      ],
    },
    Naukri: {
      title: ['h1[class*="jd-header-title"]'],
      company: [
        'a[class*="jd-header-comp-name"]',
        '[class*="jd-header-comp-name"] a',
        '[class*="jd-header-comp-name"]',
      ],
    },
    Internshala: {
      title: ['.heading_4_5.profile', '.profile_on_detail_page', 'h1'],
      company: [
        '.company_name a',
        '.heading_6.company_name a',
        '.company-name a',
        'a[href*="/company/"]',
      ],
    },
  };

  const selectors = platformSelectors[platform];
  if (selectors) {
    if (!jobTitle) {
      jobTitle = pickFirst(selectors.title, true);
    }
    if (!company) {
      company = pickFirst(selectors.company, true);
    }
  }

  // Generic first non-empty h1 if jobTitle is still empty
  if (!jobTitle) {
    jobTitle = pickFirst(['h1'], true);
  }

  return { jobTitle, company, metaTitle };
}

// Unified 4-layer extraction pipeline:
// JSON-LD JobPosting → OpenGraph/meta → DOM selectors → URL/title fallback
async function extractJobData(tab) {
  const rawUrl = tab?.url || '';
  const hasHttpUrl = isHttpUrl(rawUrl);
  const platform = hasHttpUrl ? detectPlatform(rawUrl) : 'Other';
  const jobUrl = hasHttpUrl ? cleanJobUrl(rawUrl) : '';

  let jobTitle = '';
  let company = '';
  let metaTitle = '';

  // Layers 1, 2, 3 via injected script
  if (
    hasHttpUrl &&
    typeof tab.id === 'number' &&
    chrome.scripting?.executeScript
  ) {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: scrapePageJobData,
        args: [platform],
      });
      const scraped = results?.[0]?.result;
      if (scraped) {
        if (scraped.jobTitle && !isGenericTitle(scraped.jobTitle)) {
          jobTitle = normalizeText(scraped.jobTitle);
        }
        if (scraped.company && !isGenericTitle(scraped.company) && !isPortalName(scraped.company)) {
          company = normalizeText(scraped.company);
        }
        metaTitle = normalizeText(scraped.metaTitle);
      }
    } catch {
      // Gracefully fall back to URL/title parsing on restricted pages (e.g., chrome://)
    }
  }

  // Layer 2 / Layer 4: Parse OpenGraph metaTitle first, then tab.title
  if ((!jobTitle || !company) && metaTitle) {
    const parsedMeta = parseTitleByPlatform(metaTitle, platform);
    if (!jobTitle && parsedMeta.jobTitle) jobTitle = parsedMeta.jobTitle;
    if (!company && parsedMeta.company) company = parsedMeta.company;
  }

  if (!jobTitle || !company) {
    const parsedTitle = parseTitleByPlatform(tab?.title, platform);
    if (!jobTitle && parsedTitle.jobTitle) jobTitle = parsedTitle.jobTitle;
    if (!company && parsedTitle.company) company = parsedTitle.company;
  }

  // Layer 4: URL slug fallback for company on supported platforms
  if (!company) {
    const slugCompany = extractCompanyFromUrl(rawUrl, platform);
    if (slugCompany && !isPortalName(slugCompany)) {
      company = slugCompany;
    }
  }

  // Layer 4: Final generic title fallback if jobTitle is still empty
  if (!jobTitle) {
    jobTitle = cleanGenericTitle(metaTitle) || cleanGenericTitle(tab?.title);
  }

  return { company, jobTitle, platform, jobUrl };
}

function setIfNonEmpty(input, value) {
  if (!input || !value) return;
  if (!input.value.trim()) {
    input.value = value;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const loadingSection = document.getElementById('loading-section');
  const authSection = document.getElementById('auth-section');
  const appSection = document.getElementById('app-section');

  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const authForm = document.getElementById('auth-form');
  const nameField = document.getElementById('name-field');
  const authNameInput = document.getElementById('auth-name');
  const authEmailInput = document.getElementById('auth-email');
  const authPasswordInput = document.getElementById('auth-password');
  const authSubmitBtn = document.getElementById('auth-submit');
  const googleLoginBtn = document.getElementById('google-login-btn');
  const authStatusEl = document.getElementById('auth-status');

  const userNameEl = document.getElementById('user-name');
  const userEmailEl = document.getElementById('user-email');
  const logoutBtn = document.getElementById('logout-btn');

  const form = document.getElementById('job-form');
  const companyInput = document.getElementById('company');
  const jobTitleInput = document.getElementById('jobTitle');
  const platformSelect = document.getElementById('platform');
  const jobUrlInput = document.getElementById('jobUrl');
  const saveBtn = document.getElementById('save-btn');
  const statusEl = document.getElementById('status');

  let authMode = 'login';
  let currentToken = '';
  let currentUser = null;
  let hasPrefilled = false;

  const showSection = (name) => {
    loadingSection.classList.toggle('hidden', name !== 'loading');
    authSection.classList.toggle('hidden', name !== 'auth');
    appSection.classList.toggle('hidden', name !== 'app');
  };

  const setAuthMode = (nextMode) => {
    authMode = nextMode;
    const isRegister = nextMode === 'register';
    tabLogin.classList.toggle('is-active', !isRegister);
    tabLogin.setAttribute('aria-selected', String(!isRegister));
    tabRegister.classList.toggle('is-active', isRegister);
    tabRegister.setAttribute('aria-selected', String(isRegister));
    nameField.classList.toggle('hidden', !isRegister);
    authPasswordInput.setAttribute(
      'autocomplete',
      isRegister ? 'new-password' : 'current-password'
    );
    authSubmitBtn.textContent = isRegister ? 'Create Account' : 'Sign In';
    clearBanner(authStatusEl);
  };

  const renderUser = (user) => {
    userNameEl.textContent = user?.name || user?.email || 'Signed in';
    userEmailEl.textContent = user?.name && user?.email ? user.email : '';
  };

  const prefillFromActiveTab = () => {
    if (hasPrefilled) return;
    if (typeof chrome === 'undefined' || !chrome.tabs?.query) return;
    hasPrefilled = true;

    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const tab = tabs?.[0];
      if (!tab) return;

      // Immediately populate URL and Platform before async script finishes
      if (tab.url && isHttpUrl(tab.url)) {
        const cleanUrl = cleanJobUrl(tab.url);
        const detectedPlatform = detectPlatform(tab.url);
        setIfNonEmpty(jobUrlInput, cleanUrl);
        if (detectedPlatform) {
          platformSelect.value = detectedPlatform;
        }
      }

      const extracted = await extractJobData(tab);
      setIfNonEmpty(jobUrlInput, extracted.jobUrl);
      if (extracted.platform) {
        platformSelect.value = extracted.platform;
      }
      setIfNonEmpty(jobTitleInput, extracted.jobTitle);
      setIfNonEmpty(companyInput, extracted.company);
    });
  };

  const switchToAuth = async (message = '', type = 'error') => {
    currentToken = '';
    currentUser = null;
    await clearStoredAuth();
    clearBanner(statusEl);
    showSection('auth');
    if (message) {
      setBanner(authStatusEl, type, message);
    } else {
      clearBanner(authStatusEl);
    }
  };

  const enterApp = (token, user) => {
    currentToken = token;
    currentUser = user;
    renderUser(user);
    showSection('app');
    prefillFromActiveTab();
  };

  // Tab switch handlers
  tabLogin.addEventListener('click', () => setAuthMode('login'));
  tabRegister.addEventListener('click', () => setAuthMode('register'));

  // Open web app for Google Sign-In (synced back via auth-bridge.js)
  if (googleLoginBtn) {
    googleLoginBtn.addEventListener('click', () => {
      if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
        chrome.tabs.create({ url: WEB_APP_URL });
      } else {
        window.open(WEB_APP_URL, '_blank', 'noopener,noreferrer');
      }
    });
  }

  // Logout handler
  logoutBtn.addEventListener('click', async () => {
    await switchToAuth('Signed out.', 'info');
  });

  // Auth submit handler (Login / Register)
  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearBanner(authStatusEl);

    const isRegister = authMode === 'register';
    const name = authNameInput.value.trim();
    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;

    if (isRegister && !name) {
      setBanner(authStatusEl, 'error', 'Name is required to create an account.');
      authNameInput.focus();
      return;
    }

    if (!email) {
      setBanner(authStatusEl, 'error', 'Email is required.');
      authEmailInput.focus();
      return;
    }

    if (!password) {
      setBanner(authStatusEl, 'error', 'Password is required.');
      authPasswordInput.focus();
      return;
    }

    if (isRegister && password.length < 6) {
      setBanner(authStatusEl, 'error', 'Password must be at least 6 characters.');
      authPasswordInput.focus();
      return;
    }

    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = isRegister ? 'Creating account...' : 'Signing in...';

    try {
      const endpoint = isRegister ? API_REGISTER_ENDPOINT : API_LOGIN_ENDPOINT;
      const body = isRegister ? { name, email, password } : { email, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await parseJsonSafe(response);
      if (!response.ok) {
        setBanner(
          authStatusEl,
          'error',
          extractApiError(
            data,
            response.status,
            isRegister ? 'Registration failed' : 'Sign in failed'
          )
        );
        return;
      }

      if (!data?.token || !data?.user) {
        setBanner(authStatusEl, 'error', 'Unexpected response from auth server.');
        return;
      }

      await setStoredAuth(data.token, data.user);
      authPasswordInput.value = '';
      clearBanner(authStatusEl);
      enterApp(data.token, data.user);
    } catch {
      setBanner(
        authStatusEl,
        'error',
        `Could not reach JobTrack server at ${API_BASE_URL}. Please try again in a moment.`
      );
    } finally {
      authSubmitBtn.disabled = false;
      authSubmitBtn.textContent = isRegister ? 'Create Account' : 'Sign In';
    }
  });

  // Save job submit handler
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearBanner(statusEl);

    if (!currentToken) {
      await switchToAuth('Please sign in to save job applications.', 'error');
      return;
    }

    const company = companyInput.value.trim();
    const jobTitle = jobTitleInput.value.trim();
    const platform = platformSelect.value;
    const rawJobUrl = jobUrlInput.value.trim();
    const jobUrl = rawJobUrl ? cleanJobUrl(rawJobUrl) : '';

    if (!company) {
      setBanner(statusEl, 'error', 'Company name is required.');
      companyInput.focus();
      return;
    }

    if (!jobTitle) {
      setBanner(statusEl, 'error', 'Job title is required.');
      jobTitleInput.focus();
      return;
    }

    if (jobUrl && !isHttpUrl(jobUrl)) {
      setBanner(statusEl, 'error', 'Job URL must start with http:// or https://.');
      jobUrlInput.focus();
      return;
    }

    jobUrlInput.value = jobUrl;

    const payload = {
      company,
      jobTitle,
      platform,
      jobUrl,
      status: 'Applied',
      appliedDate: new Date().toISOString().slice(0, 10),
    };

    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';
    setBanner(statusEl, 'info', 'Saving to JobTrack...');

    try {
      const response = await fetch(API_JOBS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        await switchToAuth(
          'Your session expired or is invalid. Please sign in again.',
          'error'
        );
        return;
      }

      const data = await parseJsonSafe(response);
      if (!response.ok) {
        setBanner(
          statusEl,
          'error',
          extractApiError(data, response.status, 'Failed to save')
        );
        return;
      }

      setBanner(statusEl, 'success', `Saved "${jobTitle}" at ${company} (${platform}).`);
      companyInput.value = '';
    } catch {
      setBanner(
        statusEl,
        'error',
        `Could not reach JobTrack server at ${API_BASE_URL}. Please try again in a moment.`
      );
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save to JobTrack';
    }
  });

  // Validate stored auth token on popup open
  const { authToken, authUser } = await getStoredAuth();
  if (!authToken) {
    showSection('auth');
    return;
  }

  showSection('loading');
  try {
    const response = await fetch(API_ME_ENDPOINT, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    if (response.status === 401) {
      await switchToAuth('Your session expired. Please sign in again.', 'error');
      return;
    }

    const data = await parseJsonSafe(response);
    if (!response.ok) {
      // Non-401 server error: keep session if cached user exists, surface message
      if (authUser) {
        enterApp(authToken, authUser);
        setBanner(
          statusEl,
          'error',
          extractApiError(data, response.status, 'Could not verify session')
        );
      } else {
        await switchToAuth('Could not verify your session. Please sign in.', 'error');
      }
      return;
    }

    const verifiedUser = data?.user || authUser;
    await setStoredAuth(authToken, verifiedUser);
    enterApp(authToken, verifiedUser);
  } catch {
    if (authUser) {
      enterApp(authToken, authUser);
      setBanner(
        statusEl,
        'error',
        `Could not reach JobTrack server at ${API_BASE_URL}. Please try again in a moment.`
      );
    } else {
      showSection('auth');
      setBanner(
        authStatusEl,
        'error',
        `Could not reach JobTrack server at ${API_BASE_URL}. Please try again in a moment.`
      );
    }
  }
});

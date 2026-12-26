const API_ENDPOINT = 'http://localhost:5001/api/jobs';
const TRACKING_PARAMS = new Set([
  'src',
  'refid',
  'trackingid',
  'ebp',
  'fbclid',
  'gclid',
  'alternatechannel',
]);
const GENERIC_TITLES = new Set([
  'jobs',
  'job search',
  'linkedin',
  'naukri',
  'naukri.com',
  'internshala',
  'wellfound',
  'angellist',
  'home',
  'feed',
  'careers',
]);

function setStatus(type, message) {
  const statusEl = document.getElementById('status');
  statusEl.className = `is-visible is-${type}`;
  statusEl.textContent = message;
}

function clearStatus() {
  const statusEl = document.getElementById('status');
  statusEl.className = '';
  statusEl.textContent = '';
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

function detectPlatform(url) {
  if (!url) return 'Other';
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) {
      return 'LinkedIn';
    }
    if (host === 'naukri.com' || host.endsWith('.naukri.com')) {
      return 'Naukri';
    }
    if (host === 'internshala.com' || host.endsWith('.internshala.com')) {
      return 'Internshala';
    }
    if (
      host === 'wellfound.com' ||
      host.endsWith('.wellfound.com') ||
      host === 'angel.co' ||
      host.endsWith('.angel.co')
    ) {
      return 'Wellfound';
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
  const cleaned = normalizeText(rawTitle)
    .replace(
      /\s*[\|\-–]\s*(LinkedIn|Naukri(\.com)?|Internshala|Wellfound|AngelList)\s*$/i,
      ''
    )
    .trim();
  return isGenericTitle(cleaned) ? '' : cleaned;
}

function parseTitleByPlatform(rawTitle, platform) {
  const base = normalizeText(rawTitle);
  if (!base) return { jobTitle: '', company: '' };

  if (platform === 'LinkedIn') {
    const stripped = base.replace(/\s*\|\s*LinkedIn\s*$/i, '').trim();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };
    if (stripped.includes('|')) {
      const parts = stripped.split('|').map(normalizeText).filter(Boolean);
      return {
        jobTitle: parts[0] && !isGenericTitle(parts[0]) ? parts[0] : '',
        company: parts[1] && !isGenericTitle(parts[1]) ? parts[1] : '',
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

    const inAtMatch = stripped.match(/^(.+?)\s+in\s+.+?\s+at\s+(.+)$/i);
    if (inAtMatch) {
      const jobTitle = normalizeText(inAtMatch[1]);
      const company = normalizeText(inAtMatch[2]);
      return {
        jobTitle: !isGenericTitle(jobTitle) ? jobTitle : '',
        company: !isGenericTitle(company) ? company : '',
      };
    }

    const atMatch = stripped.match(/^(.+?)\s+at\s+(.+)$/i);
    if (atMatch) {
      const jobTitle = normalizeText(atMatch[1]);
      const company = normalizeText(atMatch[2]);
      return {
        jobTitle: !isGenericTitle(jobTitle) ? jobTitle : '',
        company: !isGenericTitle(company) ? company : '',
      };
    }

    return { jobTitle: stripped, company: '' };
  }

  if (platform === 'Wellfound') {
    const stripped = base
      .replace(/\s*[\|\-–]\s*(Wellfound|AngelList)\s*$/i, '')
      .trim();
    if (isGenericTitle(stripped)) return { jobTitle: '', company: '' };

    const atMatch = stripped.match(/^(.+?)\s+at\s+(.+)$/i);
    if (atMatch) {
      const jobTitle = normalizeText(atMatch[1]);
      const company = normalizeText(atMatch[2]);
      return {
        jobTitle: !isGenericTitle(jobTitle) ? jobTitle : '',
        company: !isGenericTitle(company) ? company : '',
      };
    }

    return { jobTitle: stripped, company: '' };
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
    'naukri',
    'naukri.com',
    'internshala',
    'wellfound',
    'angellist',
    'home',
    'feed',
    'careers',
  ]);

  const isValidTitle = (value) => {
    const text = clean(value);
    return Boolean(text && !ignored.has(text.toLowerCase()));
  };

  const pickFirst = (selectors, filterTitle = false) => {
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      for (const el of elements) {
        const text = clean(el?.textContent);
        if (text && (!filterTitle || isValidTitle(text))) {
          return text;
        }
      }
    }
    return '';
  };

  let jobTitle = '';
  let company = '';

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
        if (!jobTitle && isValidTitle(posting.title)) {
          jobTitle = clean(posting.title);
        }
        const org = posting.hiringOrganization;
        const orgName =
          typeof org === 'string' ? clean(org) : clean(org?.name);
        if (!company && orgName && isValidTitle(orgName)) {
          company = orgName;
        }
        if (jobTitle && company) break;
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // Layer 2: Per-platform DOM selectors if either field is still empty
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
    Wellfound: {
      title: ['h1'],
      company: [
        'a[href^="/company/"]',
        'header a[href*="/company/"]',
        '[class*="companyName"]',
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

  // Layer 3 (DOM part): Generic first non-empty h1 if jobTitle is still empty
  if (!jobTitle) {
    jobTitle = pickFirst(['h1'], true);
  }

  return { jobTitle, company };
}

// Unified 3-layer extraction pipeline for the active tab
async function extractJobData(tab) {
  const rawUrl = tab?.url || '';
  const hasHttpUrl = isHttpUrl(rawUrl);
  const platform = hasHttpUrl ? detectPlatform(rawUrl) : 'Other';
  const jobUrl = hasHttpUrl ? cleanJobUrl(rawUrl) : '';

  let jobTitle = '';
  let company = '';

  // Layer 1 + Layer 2 (DOM) + Layer 3 (generic h1) via injected script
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
        if (scraped.company && !isGenericTitle(scraped.company)) {
          company = normalizeText(scraped.company);
        }
      }
    } catch {
      // Gracefully fall back to tab.title parsing on restricted pages (e.g., chrome://)
    }
  }

  // Layer 2 (tab.title fallback per platform) if either field is still empty
  if (!jobTitle || !company) {
    const parsedTitle = parseTitleByPlatform(tab?.title, platform);
    if (!jobTitle && parsedTitle.jobTitle) {
      jobTitle = parsedTitle.jobTitle;
    }
    if (!company && parsedTitle.company) {
      company = parsedTitle.company;
    }
  }

  // Layer 3 (generic tab.title fallback) if jobTitle is still empty
  if (!jobTitle) {
    jobTitle = cleanGenericTitle(tab?.title);
  }

  return { company, jobTitle, platform, jobUrl };
}

function setIfNonEmpty(input, value) {
  if (!input || !value) return;
  if (!input.value.trim()) {
    input.value = value;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('job-form');
  const companyInput = document.getElementById('company');
  const jobTitleInput = document.getElementById('jobTitle');
  const platformSelect = document.getElementById('platform');
  const jobUrlInput = document.getElementById('jobUrl');
  const saveBtn = document.getElementById('save-btn');

  // Pre-fill popup fields using the unified extraction pipeline
  if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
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
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearStatus();

    const company = companyInput.value.trim();
    const jobTitle = jobTitleInput.value.trim();
    const platform = platformSelect.value;
    const rawJobUrl = jobUrlInput.value.trim();
    const jobUrl = rawJobUrl ? cleanJobUrl(rawJobUrl) : '';

    if (!company) {
      setStatus('error', 'Company name is required.');
      companyInput.focus();
      return;
    }

    if (!jobTitle) {
      setStatus('error', 'Job title is required.');
      jobTitleInput.focus();
      return;
    }

    if (jobUrl && !isHttpUrl(jobUrl)) {
      setStatus('error', 'Job URL must start with http:// or https://.');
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
    setStatus('info', 'Saving to JobTrack...');

    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await response.json()
        : null;

      if (!response.ok) {
        const fieldErrors =
          data?.errors && typeof data.errors === 'object'
            ? Object.values(data.errors).join(' ')
            : '';
        const message =
          fieldErrors ||
          data?.message ||
          `Failed to save (HTTP ${response.status}).`;
        setStatus('error', message);
        return;
      }

      setStatus('success', `Saved "${jobTitle}" at ${company} (${platform}).`);
      companyInput.value = '';
    } catch {
      setStatus(
        'error',
        'Could not reach JobTrack server at http://localhost:5001. Is the backend running?'
      );
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save to JobTrack';
    }
  });
});

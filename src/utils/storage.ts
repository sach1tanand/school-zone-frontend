interface RecentAnalysis {
  videoId: string;
  filename: string;
  timestamp: number;
  location?: string;
}

const RECENT_ANALYSES_KEY = 'recent_analyses';
const CONFIDENCE_THRESHOLD_KEY = 'confidence_threshold';
const SAMPLE_RATE_KEY = 'sample_rate';
const MAX_RECENT = 5;

export const saveRecentAnalysis = (videoId: string, filename: string, location?: string) => {
  const recent = getRecentAnalyses();
  const newAnalysis: RecentAnalysis = {
    videoId,
    filename,
    timestamp: Date.now(),
    location,
  };

  const filtered = recent.filter(a => a.videoId !== videoId);
  const updated = [newAnalysis, ...filtered].slice(0, MAX_RECENT);

  localStorage.setItem(RECENT_ANALYSES_KEY, JSON.stringify(updated));
};

export const getRecentAnalyses = (): RecentAnalysis[] => {
  try {
    const stored = localStorage.getItem(RECENT_ANALYSES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
};

export const saveConfidenceThreshold = (threshold: number) => {
  localStorage.setItem(CONFIDENCE_THRESHOLD_KEY, threshold.toString());
};

export const getConfidenceThreshold = (): number => {
  const stored = localStorage.getItem(CONFIDENCE_THRESHOLD_KEY);
  return stored ? parseFloat(stored) : 0.25;
};

export const saveSampleRate = (rate: number) => {
  localStorage.setItem(SAMPLE_RATE_KEY, rate.toString());
};

export const getSampleRate = (): number => {
  const stored = localStorage.getItem(SAMPLE_RATE_KEY);
  return stored ? parseInt(stored, 10) : 5;
};
